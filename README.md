# OpenKodur
Independent civic records for Kodur, Malappuram. [Browse the site](https://anasvakyathodi.github.io/openkodur/). For data sources and caveats see [sources](docs/sources.txt).

Run the public read-only MCP server with Node 20+ by downloading docs/openkodur.mjs and docs/engine.mjs together. Configure your client's command as node and args as ["/absolute/path/to/openkodur.mjs"]. No credentials. Downloaded code uses HTTPS to read the published JSON files. Set OPENKODUR_LOCAL=1 with the full repository for offline use. Eight tools include ask, benefits, projects, wards, evidence, programmes, places and status.

Serve docs with a static HTTP server for local testing. Question matching runs in the browser using rules and source records. Submit corrections via GitHub issues with public sources only. Do not post personal data.

### MCP configuration
For clients that support stdio and have Node.js 20+ and git, use the following configuration. Review code before running. Pin a reviewed commit for deterministic installs.

```json
{"mcpServers":{"openkodur":{"command":"npx","args":["-y","github:anasvakyathodi/openkodur"]}}}
```

A separate optional Cloudflare transport is provided in worker.mjs. GitHub Pages serves the data and website only.

### Updates
GitHub Actions checks official sources at 01:17 UTC (06:47 India) daily and on manual workflow dispatch. Check the latest workflow run and the website source status. The published timestamp is the last check, not the date of the underlying record. Unavailable feeds keep prior records. Annual plan amounts are updated only if the 2025–26 ledger still matches the row keys, page references, title fingerprints and published totals. A new financial year requires manual review. Election totals require matching SEC codes, counts within guardrails, and 23 rows. Malappuram notices use the listing's start and end dates. New PDF links are indexed, never treated as automatic eligibility decisions. Editorial summaries, translations, map extracts, benefit rules and named officials require review. Scheduled workflows on inactive public GitHub repositories may be paused by GitHub.
