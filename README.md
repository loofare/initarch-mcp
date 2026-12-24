# initarch-mcp

**Zero-key software architecture advisor MCP server and living `ARCHITECTURE.md` Cookbook thin client for AI coding agents (Claude Code, Cursor, Codex, Windsurf, Trae, Antigravity).**

Built for [**InitArch**](https://initarch.com), `initarch-mcp` helps solo founders, indie developers, and small engineering teams choose a maintainable tech stack—backed by daily verified framework versions, official starter cloud/database pricing (Cloudflare, Vercel, Railway, Supabase, Neon), mandatory all-table Supabase RLS locks, and atomic Git rollback guardrails—before writing line one of code. **Zero API keys required and zero local repository file reads.**

[![InitArch on Glama](https://glama.ai/mcp/servers/loofare/initarch-mcp/badges/score.svg)](https://glama.ai/mcp/servers/loofare/initarch-mcp)
[![InitArch Remote Connector on Glama](https://glama.ai/mcp/connectors/com.initarch/mcp/badges/score.svg)](https://glama.ai/mcp/connectors/com.initarch/mcp)

## Connect in 10 Seconds (Zero Install, No API Key)

### Claude Code (1-line CLI)

```bash
claude mcp add --transport http initarch https://initarch.com/mcp
```

### Cursor / Trae (`.cursor/mcp.json`)

```json
{
  "mcpServers": {
    "initarch": {
      "url": "https://initarch.com/mcp"
    }
  }
}
```

### WorkBuddy / Cline (`mcp.json`)

```json
{
  "mcpServers": {
    "initarch": {
      "type": "streamableHttp",
      "url": "https://initarch.com/mcp"
    }
  }
}
```

### Windsurf / Antigravity (`mcp_config.json`)

```json
{
  "mcpServers": {
    "initarch": {
      "serverUrl": "https://initarch.com/mcp"
    }
  }
}
```

> Prefer letting your AI wire it automatically? Paste into your AI chat:
> `"Read https://initarch.com/install.md to connect InitArch, then ask me 2–3 plain questions to lock our software architecture and ARCHITECTURE.md before writing code."`

## What InitArch Does Before Line One

1. **Covers 7 software carriers**: Web/Content tools, Web SaaS, Mini Programs, Mobile Apps, Desktop Apps, Browser Extensions, and Automation Bots/APIs.
2. **Daily verified releases & official starter pricing**: Prevents AI models from guessing outdated frameworks, 30s Serverless timeout traps, or unverified cloud prices.
3. **4 stakeholder & developer deliverables**:
   - Living `ARCHITECTURE.md` Cookbook + AI coding rules + `.gitignore` + `.env.example`
   - Deterministic SVG system & data-flow diagrams
   - Interactive OPML/HTML mindmaps
   - 6-slide architecture briefing deck + Word (`.docx`) feasibility report
4. **Does not read local repository files**: The client never imports `fs` or reads files from disk, and blocks obvious credentials/private keys before sending requests. Pass only high-level business scope answers—do not paste local source code, `.env` files, or secrets into tool arguments.

## Available MCP Tools & Prompts

| Tool | Purpose | Key Inputs |
| --- | --- | --- |
| `get_intake_guide` | Fetch plain-language scope questions so your AI asks only what is missing | `locale` (`en` \| `zh`) |
| `recommend_architecture` | Synthesize a tailored stack, avoided traps, verified starter monthly cost, and `IA-xxxxxxxx` plan | `raw_prompt`, `product_carrier`, `goal_horizon`, `region`, `preferences` |
| `get_cookbook_bundle` | Retrieve full `ARCHITECTURE.md`, host rules, `.gitignore`, `.env.example`, and deploy files with SHA-256 checksums | `plan_code` |
| `compare_stack_options` | Compare verified frameworks, databases, middleware, and clouds with official source URLs and verification dates | `slot`, `carrier`, `region`, `component_ids` |
| `get_maintenance_playbook` | Return atomic Git commit, safe rollback, and Day-2 security guardrails | `plan_code`, `locale` |
| `export_architecture_artifact` | Export `docx`, `deck_html`, `mindmap_html`, `opml`, `svg_arch`, `svg_flow`, `csv`, `mmd`, or `report_json` | `plan_code`, `format` |

Prompts: `initarch_evaluate`, `initarch_export_briefing`.

## Run Local Stdio Client from Source

```bash
git clone https://github.com/loofare/initarch-mcp.git
cd initarch-mcp
npm install
npm run build
node dist/index.js
```

Point any stdio MCP client to `node /path/to/initarch-mcp/dist/index.js`. Set `INITARCH_API_BASE` only if testing a custom HTTPS endpoint (defaults to `https://initarch.com`).

## Try Online & Inspect on Glama

You can inspect all 6 InitArch tools, view the live quality score, and test the server online using [MCP Inspector](https://glama.ai/mcp/inspector) via our Glama listings:

- **Glama Remote Connector**: [glama.ai/mcp/connectors/com.initarch/mcp](https://glama.ai/mcp/connectors/com.initarch/mcp)
- **Glama Server Listing**: [glama.ai/mcp/servers/loofare/initarch-mcp](https://glama.ai/mcp/servers/loofare/initarch-mcp)

## Ecosystem & Documentation

- **Website & Quickstart**: [https://initarch.com/setup](https://initarch.com/setup)
- **Guides**: [Claude Code MCP Setup](https://initarch.com/guides/claude-code-mcp-architecture) · [Supabase vs Neon](https://initarch.com/guides/supabase-vs-neon) · [Vercel vs Railway](https://initarch.com/guides/vercel-vs-railway) · [Clerk vs Better Auth](https://initarch.com/guides/clerk-vs-better-auth)
- **Discovery Manifests**: [`/.well-known/mcp/server-card.json`](https://initarch.com/.well-known/mcp/server-card.json) · [`/.well-known/agent-skills/index.json`](https://initarch.com/.well-known/agent-skills/index.json) · [`/llms-install.md`](https://initarch.com/llms-install.md) · [`/llms.txt`](https://initarch.com/llms.txt)
- **Operated by [David Yin](https://davidyin.dev)**: Day 0 [InitArch](https://initarch.com) → Day 1 [LLMWorth](https://llmworth.com) (optional live AI model pricing) → Day 2 [ArchRay](https://archray.dev) (Day-2 pre-ship zero-source-upload PR security gate blocking exposed Supabase RLS, leaked secrets, poisoned MCP/Skills, and reachable CVEs: `npx -y @archray/cli check --fail-on p0 --format sarif`).

## Changelog

See [CHANGELOG.md](./CHANGELOG.md) for full release history.

- **v0.1.3 (2026-12-15)**: Resolved symlink `realpath` for `npx initarch-mcp` bin execution; synced Official MCP Registry (`com.initarch/mcp@0.1.3`) and npm `initarch-mcp@0.1.3`; bumped `zod` to `^4.6.7` (0 vulnerabilities).
- **v0.1.2 (2026-12-15)**: Added full `outputSchema` on all 6 tools and TDQS A-grade descriptions.
- **v0.1.1 (2026-12-15)**: Added MCP tool annotations, Open Plugins `.mcp.json`, `skills/initarch/SKILL.md`, Glama metadata, CI, CodeQL, and Dependabot.
- **v0.1.0 (2026-12-15)**: Initial public zero-key thin MCP client with client-side secret guard.

## License

MIT
