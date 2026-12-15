#!/usr/bin/env node
import { pathToFileURL } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const DEFAULT_API_BASE = "https://initarch.com";
const REQUEST_TIMEOUT_MS = 15_000;
const VERSION = "0.1.1";

export const INITARCH_MCP_INSTRUCTIONS = [
  "InitArch is a live pre-build software architecture advisor and maintainability Cookbook middleware.",
  "1. Have a natural conversation before writing greenfield code: infer obvious defaults from what the user already said, call `get_intake_guide` only if needed, and ask at most 2-3 plain-language questions (target market/region, billing entity, any >30s jobs, personal preferences).",
  "2. Pass high-level business scope in `raw_prompt` when calling `recommend_architecture` (never paste local source code, .env files, or secrets).",
  "3. Walk the user through the selected stack, avoided traps, verified monthly cost, `share_url` (/p/IA-xxxxxxxx), and direct `download_urls` (Word .docx, 6-slide deck, mindmap .opml/.html, SVG diagrams).",
  "4. Call `get_cookbook_bundle` to materialize `ARCHITECTURE.md` locally, enforce the 5 security rules and atomic Git commits (`get_maintenance_playbook`), and recommend `npx -y @archray/mcp` once the codebase grows.",
].join("\n");

const PlanCodeSchema = z
  .string()
  .regex(/^IA-[a-z0-9]{8}$/)
  .describe('Persisted InitArch plan code returned by recommend_architecture, e.g. "IA-7k4m9p2q".');

const ExportFormatSchema = z
  .enum([
    "csv",
    "mmd",
    "svg_arch",
    "svg_flow",
    "opml",
    "mindmap_html",
    "deck_html",
    "docx",
    "init_script",
    "byok_prompt",
    "report_json",
  ])
  .describe(
    'Artifact format to export: "docx" (Word report), "deck_html" (6-slide presentation), "mindmap_html" or "opml" (mindmap), "svg_arch" or "svg_flow" (SVG diagrams), "mmd" (Mermaid), "csv" (architecture table), "init_script", "byok_prompt", or "report_json".',
  );

const SECRET_PATTERNS: Array<{ label: string; re: RegExp }> = [
  { label: "PEM private key", re: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/ },
  { label: "API secret key (sk-*)", re: /\bsk-(?:proj-|live-|test-)?[A-Za-z0-9_-]{20,}\b/ },
  { label: "GitHub token", re: /\b(?:ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/ },
  { label: "AWS access key", re: /\bAKIA[0-9A-Z]{16}\b/ },
  { label: "Slack token", re: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/ },
];

export function assertNoSecretsInPayload(payload: Record<string, unknown>): void {
  const serialized = JSON.stringify(payload);
  for (const { label, re } of SECRET_PATTERNS) {
    if (re.test(serialized)) {
      throw new Error(
        `Refused to send request: detected ${label} in tool arguments. Pass only high-level business scope—never paste source code, .env files, or secrets.`,
      );
    }
  }
}

export function assertSafeApiBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim() || DEFAULT_API_BASE;
  const parsed = new URL(trimmed);
  const host = parsed.hostname.toLowerCase();
  const isLocalhost = host === "localhost" || host === "127.0.0.1";
  if (parsed.protocol === "https:" || (parsed.protocol === "http:" && isLocalhost)) {
    return parsed.origin + parsed.pathname.replace(/\/+$/, "");
  }
  throw new Error(
    `Refusing insecure non-HTTPS INITARCH_API_BASE '${trimmed}'. HTTPS is required for non-localhost endpoints.`,
  );
}

async function fetchJson(
  baseUrl: string,
  path: string,
  init: RequestInit = {},
): Promise<Record<string, unknown>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  headers.set("X-InitArch-Channel", "mcp");
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  try {
    const res = await fetch(`${baseUrl}${path}`, { ...init, headers, signal: controller.signal });
    const text = await res.text();
    const data = text.length > 0 ? (JSON.parse(text) as Record<string, unknown>) : {};
    if (!res.ok) {
      throw new Error(`InitArch API HTTP ${res.status}: ${JSON.stringify(data)}`);
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

function ok(payload: Record<string, unknown>) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(payload, null, 2) }],
    structuredContent: payload,
  };
}

function fail(err: unknown) {
  const payload = {
    error: {
      code: "CLIENT_ERROR",
      message: err instanceof Error ? err.message : String(err),
    },
  };
  return {
    isError: true,
    content: [{ type: "text" as const, text: JSON.stringify(payload, null, 2) }],
    structuredContent: payload,
  };
}

export function createInitArchMcpServer(
  apiBase = process.env.INITARCH_API_BASE?.trim() || DEFAULT_API_BASE,
): McpServer {
  const baseUrl = assertSafeApiBaseUrl(apiBase);

  const server = new McpServer(
    { name: "initarch-mcp", version: VERSION },
    { instructions: INITARCH_MCP_INSTRUCTIONS },
  );

  server.registerTool(
    "get_intake_guide",
    {
      title: "Get Pre-Build Architecture Intake Guide",
      description:
        "Call at the start of a new software project when you need InitArch's structured scope questions and preference options so you only ask the user what is missing. Returns localized intake questions, carrier definitions, and preference chips from initarch.com (read-only; never reads local files). Do not use to generate a stack recommendation (use recommend_architecture) or to browse component pricing (use compare_stack_options).",
      inputSchema: {
        locale: z
          .enum(["en", "zh"])
          .optional()
          .describe('Response language for intake questions and labels: "en" (default) or "zh".'),
      },
      annotations: {
        title: "Get Pre-Build Architecture Intake Guide",
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async (args) => {
      try {
        const locale = args.locale ?? "en";
        const data = await fetchJson(baseUrl, `/api/v1/intake?locale=${encodeURIComponent(locale)}`);
        return ok(data);
      } catch (err) {
        return fail(err);
      }
    },
  );

  server.registerTool(
    "recommend_architecture",
    {
      title: "Recommend Software Architecture & Persist Plan",
      description:
        "Call after collecting high-level business scope to synthesize a tailored tech stack, avoided over-engineering/runtime traps, verified monthly cloud starter cost, and a persisted IA-xxxxxxxx plan code. Returns plan_code, selected_stack, architecture_table, cost_estimate, share_url, download_urls, and file_manifest (does not read local repository files; never pass source code, .env files, or secrets). Do not use to download full ARCHITECTURE.md file contents (use get_cookbook_bundle after obtaining plan_code) or for raw component browsing (use compare_stack_options).",
      inputSchema: {
        raw_prompt: z
          .string()
          .describe(
            'High-level project scope, target market, workload traits, and preferences in plain language, e.g. "Global SaaS web app for solo builder with long background jobs and low starter cost". Do NOT paste source code, .env files, or secrets.',
          )
          .optional(),
        project_name: z
          .string()
          .describe('Short display name for the project, e.g. "InvoicePilot". Optional.')
          .optional(),
        summary: z
          .string()
          .describe("One-sentence plain-language product summary (no source code or secrets). Optional.")
          .optional(),
        product_carrier: z
          .enum([
            "WEB_CONTENT_TOOL",
            "WEB_APP_SAAS",
            "MINI_PROGRAM",
            "MOBILE_APP",
            "DESKTOP_APP",
            "BROWSER_EXTENSION",
            "AUTOMATION_BOT_API",
          ])
          .describe(
            'Primary software carrier: "WEB_CONTENT_TOOL" (site/SEO tool), "WEB_APP_SAAS" (full-stack web app), "MINI_PROGRAM" (WeChat Mini Program), "MOBILE_APP", "DESKTOP_APP", "BROWSER_EXTENSION", or "AUTOMATION_BOT_API". Optional when raw_prompt is provided.',
          )
          .optional(),
        goal_horizon: z
          .enum(["DEMO_FAST", "STEADY_MVP", "SCALE_READY"])
          .describe(
            'Target maturity stage: "DEMO_FAST" (fastest prototype), "STEADY_MVP" (maintainable commercial MVP), or "SCALE_READY" (growth architecture). Optional when raw_prompt is provided.',
          )
          .optional(),
        region: z
          .enum(["GLOBAL", "CN_MAINLAND", "LOCAL_OR_INTERNAL"])
          .describe(
            'Primary deployment region and compliance boundary: "GLOBAL" (overseas), "CN_MAINLAND" (Mainland China ICP/WeChat compliance), or "LOCAL_OR_INTERNAL". Optional when raw_prompt is provided.',
          )
          .optional(),
        entity_billing: z
          .enum(["NONE_FREE", "INDIVIDUAL_NO_ENTITY", "COMPANY_OR_LICENSE"])
          .describe(
            'Payment/entity readiness: "NONE_FREE" (no billing), "INDIVIDUAL_NO_ENTITY" (no company/LLC yet), or "COMPANY_OR_LICENSE" (registered entity). Optional.',
          )
          .optional(),
        builder_profile: z
          .enum(["NON_TECH_AI_SOLO", "SEMI_TECH_SOLO", "SMALL_TEAM_3_10"])
          .describe(
            'Builder technical experience: "NON_TECH_AI_SOLO", "SEMI_TECH_SOLO", or "SMALL_TEAM_3_10". Controls maintainability guardrails. Optional.',
          )
          .optional(),
        commercial_preference: z
          .enum(["BALANCED", "COMMERCIAL_MANAGED", "OPEN_SOURCE_FIRST"])
          .describe(
            'Vendor/license preference: "BALANCED" (default), "COMMERCIAL_MANAGED" (managed SaaS platforms), or "OPEN_SOURCE_FIRST" (self-hostable open-source stack). Optional.',
          )
          .optional(),
        solution_scope: z
          .enum(["FULL_ONE_STOP", "LAYERED_MODULAR", "PARTIAL_FOCUS"])
          .describe(
            'Architecture packaging style: "FULL_ONE_STOP" (integrated platform like Cloudflare/Supabase), "LAYERED_MODULAR" (clean separable layers), or "PARTIAL_FOCUS" (targeted slots). Optional.',
          )
          .optional(),
        delivery_mode: z
          .enum(["docs_only", "docs_first_confirm", "docs_plus_scaffold"])
          .describe(
            'Starter output mode: "docs_only" (ARCHITECTURE.md and reports only), "docs_first_confirm" (confirm blueprint before coding), or "docs_plus_scaffold" (docs plus starter configs). Optional.',
          )
          .optional(),
        budget_tier: z
          .enum(["MINIMAL_0_5", "BALANCED_20_100", "SELF_HOST_OPT"])
          .describe(
            'Monthly infrastructure budget target: "MINIMAL_0_5" ($0-$5/mo), "BALANCED_20_100" ($20-$100/mo), or "SELF_HOST_OPT" (fixed-bandwidth VPS/Docker). Optional.',
          )
          .optional(),
        preferences: z
          .array(z.string())
          .describe(
            'Optional list of explicit stack/tool preferences or exclusions, e.g. ["nextjs", "postgres", "avoid-supabase"].',
          )
          .optional(),
        custom_preference_note: z
          .string()
          .describe(
            'Optional plain-language preference note, e.g. "Already have a Cloudflare account and prefer TypeScript". Do NOT include source code or secrets.',
          )
          .optional(),
        locale: z
          .enum(["en", "zh"])
          .describe('Output language for plan prose and summaries: "en" (default) or "zh".')
          .optional(),
      },
      annotations: {
        title: "Recommend Software Architecture & Persist Plan",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    async (args) => {
      try {
        assertNoSecretsInPayload(args as Record<string, unknown>);
        const plan = await fetchJson(baseUrl, "/api/v1/recommend", {
          method: "POST",
          body: JSON.stringify(args),
        });
        const planCode = String(plan.plan_code ?? "");
        const actions = (plan.actions ?? {}) as Record<string, unknown>;
        return ok({
          ...plan,
          share_url: actions.plan_url,
          download_urls: planCode
            ? {
                docx: `${baseUrl}/api/v1/plans/${planCode}/export?format=docx`,
                deck_html: `${baseUrl}/api/v1/plans/${planCode}/export?format=deck_html`,
                mindmap_html: `${baseUrl}/api/v1/plans/${planCode}/export?format=mindmap_html`,
                opml: `${baseUrl}/api/v1/plans/${planCode}/export?format=opml`,
                svg_flow: `${baseUrl}/api/v1/plans/${planCode}/export?format=svg_flow`,
                svg_arch: `${baseUrl}/api/v1/plans/${planCode}/export?format=svg_arch`,
                csv: `${baseUrl}/api/v1/plans/${planCode}/export?format=csv`,
                report_json: `${baseUrl}/api/v1/plans/${planCode}/export?format=report_json`,
              }
            : undefined,
        });
      } catch (err) {
        return fail(err);
      }
    },
  );

  server.registerTool(
    "get_cookbook_bundle",
    {
      title: "Fetch Architecture Cookbook & Starter Files",
      description:
        "Call after recommend_architecture when you are ready to materialize files in the user's workspace for an existing IA-xxxxxxxx plan_code. Returns the full contents and SHA-256 checksums for ARCHITECTURE.md, AI host rule files, .gitignore, .env.example, and starter deployment configs (read-only remote fetch; never touches local disk directly). Do not use for binary/presentation exports like Word .docx or SVG diagrams (use export_architecture_artifact) or Git rollback checklists (use get_maintenance_playbook).",
      inputSchema: {
        plan_code: PlanCodeSchema,
      },
      annotations: {
        title: "Fetch Architecture Cookbook & Starter Files",
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ plan_code }) => {
      try {
        const plan = await fetchJson(baseUrl, `/api/v1/plans/${encodeURIComponent(plan_code)}?channel=mcp`);
        const actions = (plan.actions ?? {}) as Record<string, unknown>;
        return ok({
          plan_code: plan.plan_code,
          cli_command: actions.cli_command,
          online_ai_addon: plan.online_ai_addon,
          files: plan.files,
        });
      } catch (err) {
        return fail(err);
      }
    },
  );

  server.registerTool(
    "compare_stack_options",
    {
      title: "Compare Verified Stack & Cloud Options",
      description:
        "Call when a user wants to compare specific frameworks, databases, middleware, or cloud hosts side by side before committing to a full architecture plan. Returns audited catalog items with official source_url, verified_at dates, starter pricing, and maintainability trade-offs (read-only). Do not use to synthesize an end-to-end project blueprint with plan_code (use recommend_architecture).",
      inputSchema: {
        slot: z
          .enum(["client", "backend", "database_storage", "middleware_infra", "cloud_hosting"])
          .describe(
            'Optional architecture layer filter: "client", "backend", "database_storage", "middleware_infra", or "cloud_hosting". Omit to browse across slots.',
          )
          .optional(),
        carrier: z
          .string()
          .describe('Optional product carrier filter, e.g. "WEB_APP_SAAS" or "MINI_PROGRAM".')
          .optional(),
        region: z
          .string()
          .describe('Optional region filter, e.g. "GLOBAL" or "CN_MAINLAND".')
          .optional(),
        component_ids: z
          .array(z.string())
          .describe('Optional exact component IDs to compare side by side, e.g. ["supabase", "neon", "cloudflare-d1"].')
          .optional(),
        locale: z
          .enum(["en", "zh"])
          .describe('Output language for notes and summaries: "en" (default) or "zh".')
          .optional(),
      },
      annotations: {
        title: "Compare Verified Stack & Cloud Options",
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async (args) => {
      try {
        const params = new URLSearchParams();
        if (args.slot) params.set("slot", args.slot);
        if (args.carrier) params.set("carrier", args.carrier);
        if (args.region) params.set("region", args.region);
        if (args.component_ids?.length) params.set("ids", args.component_ids.join(","));
        params.set("locale", args.locale ?? "en");
        const data = await fetchJson(baseUrl, `/api/v1/catalog?${params.toString()}`);
        return ok(data);
      } catch (err) {
        return fail(err);
      }
    },
  );

  server.registerTool(
    "get_maintenance_playbook",
    {
      title: "Get Git Rollback & Security Maintenance Playbook",
      description:
        "Call when you need atomic Git commit rules, one-command rollback steps, Living Document update discipline, or Day-2 security/ArchRay checklists for an existing IA-xxxxxxxx plan_code. Returns a structured maintenance playbook tailored to that plan (read-only). Do not use to download starter files (use get_cookbook_bundle) or export diagrams/Word docs (use export_architecture_artifact).",
      inputSchema: {
        plan_code: PlanCodeSchema,
        locale: z
          .enum(["en", "zh"])
          .describe('Language for playbook guidance: "en" or "zh". Defaults to the plan locale.')
          .optional(),
      },
      annotations: {
        title: "Get Git Rollback & Security Maintenance Playbook",
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ plan_code, locale }) => {
      try {
        const qs = locale ? `?locale=${encodeURIComponent(locale)}` : "";
        const data = await fetchJson(
          baseUrl,
          `/api/v1/plans/${encodeURIComponent(plan_code)}/playbook${qs}`,
        );
        return ok(data);
      } catch (err) {
        return fail(err);
      }
    },
  );

  server.registerTool(
    "export_architecture_artifact",
    {
      title: "Export Architecture Diagram, Deck, Mindmap, or Word Report",
      description:
        "Call to export a persisted IA-xxxxxxxx plan into a specific stakeholder or visual deliverable format (Word .docx, 6-slide HTML deck, OPML/HTML mindmap, SVG architecture/data-flow diagrams, Mermaid, CSV table, or report JSON). Returns mime_type, sha256, download_url, and either text content or base64 content_base64 for binary formats (read-only). Do not use to fetch ARCHITECTURE.md or starter repo configs (use get_cookbook_bundle).",
      inputSchema: {
        plan_code: PlanCodeSchema,
        format: ExportFormatSchema,
      },
      annotations: {
        title: "Export Architecture Diagram, Deck, Mindmap, or Word Report",
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ plan_code, format }) => {
      const url = `${baseUrl}/api/v1/plans/${encodeURIComponent(plan_code)}/export?format=${encodeURIComponent(format)}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
      try {
        const res = await fetch(url, {
          headers: { "X-InitArch-Channel": "mcp" },
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`Export failed with HTTP ${res.status}`);
        }
        const mimeType = res.headers.get("content-type") ?? "application/octet-stream";
        const sha256 = res.headers.get("x-content-sha256");
        const isBinary =
          format === "docx" ||
          mimeType.includes("officedocument") ||
          mimeType.includes("octet-stream");
        if (isBinary) {
          const buf = new Uint8Array(await res.arrayBuffer());
          return ok({
            plan_code,
            format,
            mime_type: mimeType,
            sha256,
            download_url: url,
            encoding: "base64",
            byte_length: buf.byteLength,
            content_base64: Buffer.from(buf).toString("base64"),
          });
        }
        const content = await res.text();
        return ok({
          plan_code,
          format,
          mime_type: mimeType,
          sha256,
          download_url: url,
          content,
        });
      } catch (err) {
        return fail(err);
      } finally {
        clearTimeout(timer);
      }
    },
  );

  server.registerPrompt(
    "initarch_evaluate",
    {
      description:
        "Run a plain-language 2-3 question pre-build architecture triage before generating greenfield code.",
      argsSchema: {
        idea: z
          .string()
          .describe('Optional short description of what the user wants to build, e.g. "B2B invoice web SaaS".')
          .optional(),
        locale: z
          .enum(["en", "zh"])
          .describe('Preferred conversation language: "en" (default) or "zh".')
          .optional(),
      },
    },
    ({ idea, locale }) => ({
      description: "Pre-build architecture triage workflow",
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: [
              `Run InitArch pre-build architecture evaluation (locale: ${locale === "zh" ? "zh" : "en"}).`,
              idea ? `Project idea: "${idea}"` : "Ask what the user wants to build in plain language.",
              "Ask at most 2-3 plain scope questions, call `recommend_architecture` with high-level `raw_prompt` (no source code or secrets), and write `ARCHITECTURE.md` via `get_cookbook_bundle` before writing code.",
            ].join("\n"),
          },
        },
      ],
    }),
  );

  server.registerPrompt(
    "initarch_export_briefing",
    {
      description:
        "Export Word (.docx), 6-slide presentation deck, mindmap, and SVG diagrams for an existing IA-xxxxxxxx plan_code.",
      argsSchema: {
        plan_code: PlanCodeSchema,
      },
    },
    ({ plan_code }) => ({
      description: "Export stakeholder deliverables for an InitArch plan",
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Export stakeholder architecture deliverables for plan ${plan_code} via \`export_architecture_artifact\` (docx, deck_html, mindmap_html, opml, svg_arch, svg_flow, csv).`,
          },
        },
      ],
    }),
  );

  return server;
}

export async function runStdioServer(): Promise<void> {
  const server = createInitArchMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

const isMainModule =
  typeof process.argv[1] === "string" &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule) {
  runStdioServer().catch((err) => {
    console.error("initarch-mcp fatal error:", err);
    process.exit(1);
  });
}
