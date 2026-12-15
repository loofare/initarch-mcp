import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { assertNoSecretsInPayload, assertSafeApiBaseUrl } from "../dist/index.js";

// 1. Verify empty-string INITARCH_API_BASE fallback and HTTPS enforcement
assert.equal(assertSafeApiBaseUrl(""), "https://initarch.com");
assert.equal(assertSafeApiBaseUrl("   "), "https://initarch.com");
assert.equal(assertSafeApiBaseUrl("https://initarch.com/"), "https://initarch.com");
assert.equal(assertSafeApiBaseUrl("http://localhost:8787/"), "http://localhost:8787");
assert.throws(() => assertSafeApiBaseUrl("http://example.com"), /HTTPS is required/);

// 2. Verify client-side secret guard
assertNoSecretsInPayload({ raw_prompt: "Build a global SaaS app with Next.js and Postgres" });
assert.throws(
  () => assertNoSecretsInPayload({ raw_prompt: "key=sk-live-1234567890abcdefghij1234" }),
  /Refused to send request/,
);
assert.throws(
  () => assertNoSecretsInPayload({ raw_prompt: "-----BEGIN PRIVATE KEY-----\nabc" }),
  /Refused to send request/,
);

// 3. Verify stdio MCP initialize + tools/list annotations & descriptions
const child = spawn(process.execPath, ["dist/index.js"], {
  stdio: ["pipe", "pipe", "pipe"],
  env: { ...process.env, INITARCH_API_BASE: "" },
});

let stdout = "";
let stderr = "";
child.stdout.on("data", (d) => {
  stdout += d.toString();
});
child.stderr.on("data", (d) => {
  stderr += d.toString();
});

const send = (msg) => child.stdin.write(`${JSON.stringify(msg)}\n`);
send({
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: { name: "selftest", version: "1.0.0" },
  },
});

setTimeout(() => send({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }), 150);
setTimeout(() => send({ jsonrpc: "2.0", id: 3, method: "prompts/list", params: {} }), 300);

setTimeout(() => {
  child.kill();
  const messages = stdout
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
  assert.equal(messages.length, 3, `Expected 3 JSON-RPC responses, got ${messages.length}. stderr=${stderr}`);
  const tools = messages[1].result.tools;
  assert.equal(tools.length, 6, "Expected exactly 6 MCP tools");
  for (const t of tools) {
    assert.ok(t.description && t.description.length > 100, `Tool ${t.name} description too short`);
    assert.ok(t.annotations && typeof t.annotations.readOnlyHint === "boolean", `Tool ${t.name} missing annotations`);
    const props = t.inputSchema?.properties ?? {};
    for (const [k, v] of Object.entries(props)) {
      assert.ok(v.description && v.description.length >= 15, `Tool ${t.name}.${k} missing description`);
    }
  }
  const prompts = messages[2].result.prompts;
  assert.equal(prompts.length, 2, "Expected 2 MCP prompts");
  console.log(`selftest PASS: ${tools.length} tools (all annotated + described), ${prompts.length} prompts, secret guard ok`);
}, 700);
