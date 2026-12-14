# Installing `InitArch` MCP (Agent Instructions for Claude Code, Cursor, Cline & MCP Hosts)

`InitArch` (`v0.1.0`) is a free, zero-key remote MCP server that acts as a **pre-build software architecture advisor and maintainability Cookbook** for AI-assisted builders, solo founders, and small 3–10 person teams.

It covers 7 software carriers (Web/Content tools, Web SaaS, Mini Programs, Mobile Apps, Desktop Apps, Browser Extensions, Automation/Bots/APIs), verifies active software releases and official cloud starter pricing daily, and never uploads user source code or secrets.

No API key, account, or environment variable is required.

## Option 1 — Hosted Streamable HTTP (Recommended, Zero Local Install)

### Claude Code (1-line CLI)
```bash
claude mcp add --transport http initarch https://initarch.com/mcp
```

### WorkBuddy / Cline / Generic Streamable HTTP (`mcp.json`)
```json
{
  "mcpServers": {
    "initarch": {
      "type": "streamableHttp",
      "url": "https://initarch.com/mcp",
      "disabled": false,
      "autoApprove": [
        "get_intake_guide",
        "recommend_architecture",
        "get_cookbook_bundle",
        "compare_stack_options",
        "get_maintenance_playbook",
        "export_architecture_artifact"
      ]
    }
  }
}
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

## Verification

1. Confirm all 6 tools are registered:
   - `get_intake_guide`
   - `recommend_architecture`
   - `get_cookbook_bundle`
   - `compare_stack_options`
   - `get_maintenance_playbook`
   - `export_architecture_artifact`
2. Confirm both prompts are registered: `initarch_evaluate`, `initarch_export_briefing`.
3. Call `get_intake_guide` with `{"locale": "en"}` (or `"zh"`) to verify live connectivity.
4. Before writing greenfield application code, ask the user 2–3 plain-language scope questions, call `recommend_architecture`, and write `ARCHITECTURE.md` locally using `get_cookbook_bundle`.

## Privacy & Trust Boundaries

- Only high-level business scope answers and preference notes are sent to `https://initarch.com/mcp`.
- Never send local source files, `.env` secrets, or credentials.
- Official documentation: `https://initarch.com/setup` · Discovery card: `https://initarch.com/.well-known/mcp/server-card.json`
