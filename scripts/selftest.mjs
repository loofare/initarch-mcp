import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import {
  assertNoSecretsInPayload,
  assertSafeApiBaseUrl,
  parseFilenameFromDisposition,
} from "../dist/index.js";

// 1. Verify empty-string INITARCH_API_BASE fallback and HTTPS enforcement
assert.equal(assertSafeApiBaseUrl(""), "https://initarch.com");
assert.equal(assertSafeApiBaseUrl("   "), "https://initarch.com");
assert.equal(assertSafeApiBaseUrl("https://initarch.com/"), "https://initarch.com");
assert.equal(assertSafeApiBaseUrl("http://localhost:8787/"), "http://localhost:8787");
assert.throws(() => assertSafeApiBaseUrl("http://example.com"), /HTTPS is required/);

// 2. Verify Content-Disposition filename parser & client-side secret guard
assert.equal(
  parseFilenameFromDisposition('attachment; filename="architecture-report.docx"'),
  "architecture-report.docx",
);
assert.equal(parseFilenameFromDisposition(null), undefined);

assertNoSecretsInPayload({ raw_prompt: "Build a global SaaS app with Next.js and Postgres" });
assert.throws(
  () => assertNoSecretsInPayload({ raw_prompt: "key=sk-live-1234567890abcdefghij1234" }),
  /Refused to send request/,
);
assert.throws(
  () => assertNoSecretsInPayload({ raw_prompt: "-----BEGIN PRIVATE KEY-----\nabc" }),
  /Refused to send request/,
);

// 3. Spin up deterministic local mock HTTP API matching live initarch.com response contracts
const mockPlanCode = "IA-ab12cd34";
const mockFiles = [
  {
    path: "ARCHITECTURE.md",
    category: "cookbook",
    language: "markdown",
    content: "# Architecture Cookbook\n",
    sha256: "abc123",
  },
];

const mockServer = http.createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://127.0.0.1");
  if (url.pathname === "/api/v1/intake") {
    const locale = url.searchParams.get("locale") === "zh" ? "zh" : "en";
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        locale,
        questions: { product_carrier: [{ value: "WEB_APP_SAAS", label: "Web App / SaaS" }] },
        preference_chips: [{ id: "supabase-postgres", label: "Supabase" }],
      }),
    );
    return;
  }

  if (url.pathname === "/api/v1/recommend" && req.method === "POST") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        plan_code: mockPlanCode,
        engine_version: "0.2.0",
        created_at: "2026-12-15T00:00:00.000Z",
        locale: "en",
        delivery_mode: "docs_first_confirm",
        solution_scope: "FULL_ONE_STOP",
        commercial_preference: "BALANCED",
        intelligence_snapshot: { verified_at: "2026-12-15" },
        translation_meta: { mode: "deterministic_fallback" },
        profile_summary: {
          title: "InvoicePilot",
          one_line_verdict: "Use Astro + Cloudflare Workers + D1.",
          carrier: "WEB_APP_SAAS",
          goal_horizon: "STEADY_MVP",
          region: "GLOBAL",
        },
        selected_stack: { client: { id: "nextjs", name: "Next.js" } },
        architecture_table: [{ slot: "client", chosen_name: "Next.js" }],
        feasibility_assessment: { feasibility_score_100: 94 },
        filtered_out: [{ id: "kubernetes", reason: "Over-engineered for solo MVP" }],
        preference_resolutions: [],
        cost_estimate: { summary_display: "$0-$5/mo" },
        online_ai_addon: { enabled: false, recommend_llmworth_install: false },
        actions: {
          plan_url: `https://initarch.com/p/${mockPlanCode}`,
          cli_command: `npx initarch init --plan=${mockPlanCode}`,
        },
        files: mockFiles,
      }),
    );
    return;
  }

  if (url.pathname === `/api/v1/plans/${mockPlanCode}`) {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        plan_code: mockPlanCode,
        online_ai_addon: { enabled: false, recommend_llmworth_install: false },
        actions: { cli_command: `npx initarch init --plan=${mockPlanCode}` },
        files: mockFiles,
      }),
    );
    return;
  }

  if (url.pathname === "/api/v1/catalog") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        locale: "en",
        verified_at: "2026-12-15",
        items: [{ id: "cloudflare-d1-r2", name: "Cloudflare D1 + R2", slot: "database_storage" }],
      }),
    );
    return;
  }

  if (url.pathname === `/api/v1/plans/${mockPlanCode}/playbook`) {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        plan_code: mockPlanCode,
        locale: "en",
        git_playbook: "1. Commit small verified steps.",
        living_doc_rule: "Update ARCHITECTURE.md in the same commit.",
        archray_command: "npx -y @archray/mcp",
        security_checklist: ["Keep secrets server-side", "Enable RLS on every table"],
      }),
    );
    return;
  }

  if (url.pathname === `/api/v1/plans/${mockPlanCode}/export`) {
    const fmt = url.searchParams.get("format");
    if (fmt === "docx") {
      res.writeHead(200, {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": 'attachment; filename="architecture-report.docx"',
        "X-Content-Sha256": "deadbeef",
      });
      res.end(Buffer.from("PK\x03\x04mock-docx-bytes"));
      return;
    }
    res.writeHead(200, {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Content-Disposition": 'attachment; filename="architecture-diagram.svg"',
      "X-Content-Sha256": "cafebabe",
    });
    res.end("<svg xmlns='http://www.w3.org/2000/svg'></svg>");
    return;
  }

  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error: { code: "NOT_FOUND" } }));
});

await new Promise((resolve) => mockServer.listen(0, "127.0.0.1", resolve));
const port = mockServer.address().port;

// 4. Verify stdio MCP initialize, tools/list (annotations + inputSchema + outputSchema), prompts/list, AND all 6 tools/call via a symlinked bin path (matching npx execution)
const symlinkDir = fs.mkdtempSync(path.join(os.tmpdir(), "initarch-mcp-bin-"));
const symlinkBin = path.join(symlinkDir, "initarch-mcp");
fs.symlinkSync(path.resolve("dist/index.js"), symlinkBin);

const child = spawn(process.execPath, [symlinkBin], {
  stdio: ["pipe", "pipe", "pipe"],
  env: { ...process.env, INITARCH_API_BASE: `http://127.0.0.1:${port}` },
});

const responses = new Map();
let buffer = "";
let stderr = "";

child.stderr.on("data", (d) => {
  stderr += d.toString();
});

const waitForId = (id) =>
  new Promise((resolve, reject) => {
    const deadline = setTimeout(
      () => reject(new Error(`Timeout waiting for JSON-RPC id=${id}. stderr=${stderr}`)),
      5000,
    );
    const check = () => {
      if (responses.has(id)) {
        clearTimeout(deadline);
        resolve(responses.get(id));
      } else {
        setTimeout(check, 20);
      }
    };
    check();
  });

child.stdout.on("data", (d) => {
  buffer += d.toString();
  const lines = buffer.split("\n");
  buffer = lines.pop() ?? "";
  for (const line of lines) {
    if (!line.trim()) continue;
    const msg = JSON.parse(line);
    if (msg.id !== undefined) responses.set(msg.id, msg);
  }
});

const rpc = async (id, method, params = {}) => {
  child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
  return waitForId(id);
};

try {
  const initRes = await rpc(1, "initialize", {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: { name: "selftest", version: "1.0.0" },
  });
  assert.equal(initRes.result.serverInfo.version, "0.1.3");

  const listRes = await rpc(2, "tools/list");
  const tools = listRes.result.tools;
  assert.equal(tools.length, 6, "Expected exactly 6 MCP tools");
  for (const t of tools) {
    assert.ok(t.description && t.description.length > 140, `Tool ${t.name} description too short`);
    assert.ok(
      t.annotations &&
        typeof t.annotations.readOnlyHint === "boolean" &&
        typeof t.annotations.destructiveHint === "boolean" &&
        typeof t.annotations.idempotentHint === "boolean" &&
        typeof t.annotations.openWorldHint === "boolean",
      `Tool ${t.name} missing complete annotations`,
    );
    const inProps = t.inputSchema?.properties ?? {};
    for (const [k, v] of Object.entries(inProps)) {
      assert.ok(v.description && v.description.length >= 20, `Tool ${t.name}.input.${k} missing description`);
    }
    assert.ok(
      t.outputSchema && t.outputSchema.type === "object",
      `Tool ${t.name} missing outputSchema`,
    );
    const outProps = t.outputSchema.properties ?? {};
    assert.ok(Object.keys(outProps).length >= 3, `Tool ${t.name} outputSchema has too few properties`);
    for (const [k, v] of Object.entries(outProps)) {
      assert.ok(v.description && v.description.length >= 15, `Tool ${t.name}.output.${k} missing description`);
    }
  }

  const promptsRes = await rpc(3, "prompts/list");
  assert.equal(promptsRes.result.prompts.length, 2, "Expected 2 MCP prompts");

  // Exercise every single tool through SDK outputSchema validation
  const intakeCall = await rpc(10, "tools/call", { name: "get_intake_guide", arguments: { locale: "en" } });
  assert.equal(intakeCall.error, undefined, `get_intake_guide error: ${JSON.stringify(intakeCall.error)}`);
  assert.equal(intakeCall.result.isError, undefined);
  assert.equal(intakeCall.result.structuredContent.locale, "en");

  const recCall = await rpc(11, "tools/call", {
    name: "recommend_architecture",
    arguments: { raw_prompt: "Global solo SaaS web app with minimal starter cost" },
  });
  assert.equal(recCall.error, undefined, `recommend_architecture error: ${JSON.stringify(recCall.error)}`);
  assert.equal(recCall.result.isError, undefined);
  assert.equal(recCall.result.structuredContent.plan_code, mockPlanCode);
  assert.equal(recCall.result.structuredContent.file_manifest.length, 1);

  const bundleCall = await rpc(12, "tools/call", {
    name: "get_cookbook_bundle",
    arguments: { plan_code: mockPlanCode },
  });
  assert.equal(bundleCall.error, undefined, `get_cookbook_bundle error: ${JSON.stringify(bundleCall.error)}`);
  assert.equal(bundleCall.result.isError, undefined);
  assert.equal(bundleCall.result.structuredContent.files[0].path, "ARCHITECTURE.md");

  const emptyCompare = await rpc(13, "tools/call", { name: "compare_stack_options", arguments: {} });
  assert.equal(emptyCompare.result.isError, true, "Expected FILTER_REQUIRED error on empty compare_stack_options");

  const compareCall = await rpc(14, "tools/call", {
    name: "compare_stack_options",
    arguments: { slot: "database_storage" },
  });
  assert.equal(compareCall.error, undefined, `compare_stack_options error: ${JSON.stringify(compareCall.error)}`);
  assert.equal(compareCall.result.isError, undefined);
  assert.equal(compareCall.result.structuredContent.count, 1);

  const playbookCall = await rpc(15, "tools/call", {
    name: "get_maintenance_playbook",
    arguments: { plan_code: mockPlanCode, locale: "en" },
  });
  assert.equal(playbookCall.error, undefined, `get_maintenance_playbook error: ${JSON.stringify(playbookCall.error)}`);
  assert.equal(playbookCall.result.isError, undefined);
  assert.equal(playbookCall.result.structuredContent.archray_command, "npx -y @archray/mcp");

  const exportSvg = await rpc(16, "tools/call", {
    name: "export_architecture_artifact",
    arguments: { plan_code: mockPlanCode, format: "svg_arch" },
  });
  assert.equal(exportSvg.error, undefined, `export_architecture_artifact(svg_arch) error: ${JSON.stringify(exportSvg.error)}`);
  assert.equal(exportSvg.result.structuredContent.filename, "architecture-diagram.svg");
  assert.ok(exportSvg.result.structuredContent.content.includes("<svg"));

  const exportDocx = await rpc(17, "tools/call", {
    name: "export_architecture_artifact",
    arguments: { plan_code: mockPlanCode, format: "docx" },
  });
  assert.equal(exportDocx.error, undefined, `export_architecture_artifact(docx) error: ${JSON.stringify(exportDocx.error)}`);
  assert.equal(exportDocx.result.structuredContent.encoding, "base64");
  assert.equal(exportDocx.result.structuredContent.filename, "architecture-report.docx");
  assert.ok(exportDocx.result.structuredContent.byte_length > 10);

  console.log(
    `selftest PASS: v0.1.3 (symlinked bin ok), ${tools.length} tools (annotations + inputSchema + outputSchema + live SDK output validation), ${promptsRes.result.prompts.length} prompts, secret guard ok`,
  );
} finally {
  child.kill();
  mockServer.close();
  fs.rmSync(symlinkDir, { recursive: true, force: true });
}
