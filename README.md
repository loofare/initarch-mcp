# initarch-mcp

Zero-key MCP server and thin client for [**InitArch**](https://initarch.com) — the pre-build software architecture advisor and maintainability Cookbook (`ARCHITECTURE.md`) for AI-assisted builders using Claude Code, Cursor, WorkBuddy, Codex, Windsurf, Trae, and Antigravity.

[![InitArch on Glama](https://glama.ai/mcp/servers/loofare/initarch-mcp/badges/score.svg)](https://glama.ai/mcp/servers/loofare/initarch-mcp)
[![InitArch Remote Connector on Glama](https://glama.ai/mcp/connectors/com.initarch/mcp/badges/score.svg)](https://glama.ai/mcp/connectors/com.initarch/mcp)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-loofare-initarch-mcp-9d090d0f/badge.svg)](https://www.tensorblock.co/mcp/servers/github-loofare-initarch-mcp-9d090d0f)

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
- **Guides**: [Claude Code MCP Setup](https://initarch.com/guides/claude-code-mcp-architecture) · [MVP Architecture Blueprint](https://initarch.com/guides/mvp-architecture-blueprint) · [SaaS Tech Stack Comparison](https://initarch.com/guides/saas-tech-stack-comparison)
- **Discovery Manifests**: [`/.well-known/mcp/server-card.json`](https://initarch.com/.well-known/mcp/server-card.json) · [`/llms-install.md`](https://initarch.com/llms-install.md) · [`/llms.txt`](https://initarch.com/llms.txt)
- **Operated by [David Yin](https://davidyin.dev)**: Day 0 [InitArch](https://initarch.com) → Day 1 [LLMWorth](https://llmworth.com) (optional live AI model pricing) → Day 2 [ArchRay](https://archray.dev) (local zero-upload architecture & secret scan).

## License

MIT
