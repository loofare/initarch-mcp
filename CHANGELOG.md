# Changelog

All notable changes to `initarch-mcp` are documented here.

## [Unreleased]

- Added `.claude-plugin/marketplace.json` for Claude Code plugin / ClawHub directory discovery.
- Sharpened README opening keywords, architecture guide cross-links, and release changelog.
- Aligned Day-2 `ArchRay` synergy copy to the scoped pre-ship zero-upload PR security gate (`npx -y @archray/cli check --fail-on p0 --format sarif`).

## [0.1.3] - 2026-12-15

- Fixed symlink `realpath` resolution so `npx -y initarch-mcp` starts reliably across npm/pnpm/npx shims.
- Updated `server.json` and published `com.initarch/mcp@0.1.3` to the Official MCP Registry.
- Bumped `zod` to `^4.6.7` to resolve Dependabot alert #1 (0 known vulnerabilities).

## [0.1.2] - 2026-12-15

- Added full JSON `outputSchema` definitions on all 6 MCP tools (`get_intake_guide`, `recommend_architecture`, `get_cookbook_bundle`, `compare_stack_options`, `get_maintenance_playbook`, `export_architecture_artifact`).
- Polished TDQS A-grade tool descriptions and prompt metadata.

## [0.1.1] - 2026-12-15

- Added MCP tool annotations (`readOnlyHint`, `idempotentHint`, `openWorldHint`), GitHub Actions CI, CodeQL, and Dependabot.
- Added Open Plugins `.mcp.json`, `skills/initarch/SKILL.md`, `assets/logo-400.png`, `Dockerfile`, and `glama.json`.

## [0.1.0] - 2026-12-15

- Initial public release of the zero-key thin MCP client for `https://initarch.com/mcp` with client-side secret guard and zero local file reads.
