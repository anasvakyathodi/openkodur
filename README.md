# OpenKodur
Independent civic records for Kodur, Malappuram. [Browse the site](https://anasvakyathodi.github.io/openkodur/). For data sources and caveats see [sources](docs/sources.txt).

Run the public read-only MCP server with Node 20+ by downloading docs/openkodur.mjs and docs/engine.mjs together. Configure your client's command as node and args as ["/absolute/path/to/openkodur.mjs"]. No credentials. Downloaded code uses HTTPS to read the published JSON files. Set OPENKODUR_LOCAL=1 with the full repository for offline use. Eleven tools include ask, benefits, projects, wards, evidence, programmes, places, status, followup, priorities and sulekha.

Serve docs with a static HTTP server for local testing. Question matching runs in the browser using rules and source records. Submit corrections via GitHub issues with public sources only. Do not post personal data.

### MCP configuration
For clients that support stdio and have Node.js 20+ and git, use the following configuration. Review code before running. Pin a reviewed commit for deterministic installs.

```json
{"mcpServers":{"openkodur":{"command":"npx","args":["-y","github:anasvakyathodi/openkodur"]}}}
```

A separate optional Cloudflare transport is provided in worker.mjs. GitHub Pages serves the data and website only.

### Updates
GitHub Actions checks official sources at 01:17 UTC (06:47 India) daily and on manual workflow dispatch. Check the latest workflow run and the website source status. The published timestamp is the last check, not the date of the underlying record. Unavailable feeds keep prior records. Annual plan amounts are updated only if the 2025–26 ledger still matches the row keys, page references, title fingerprints and published totals. A new financial year requires manual review. Election totals require matching SEC codes, counts within guardrails, and 23 rows. Malappuram notices use the listing's start and end dates. New PDF links are indexed, never treated as automatic eligibility decisions. Editorial summaries, translations, map extracts, benefit rules and named officials require review. Scheduled workflows on inactive public GitHub repositories may be paused by GitHub.

The chat panel uses a rules-based agent and an in-memory MCP client. It initializes the same read-only handler as the Node server, discovers tools, and paginates results. Public questions stay on the device. Reload the page to get published data. The stdio client caches data for five minutes. Existing downloads need both updated modules to gain new tools.

scripts/sulekha.py checks the 2026–27 approved list daily. The 2025–26 comparison is fixed. The scraper validates the selected year, district, GP, page count, unique IDs, prior titles and aggregate outlay. It updates amounts and pages for reviewed pairings. Added rows are searchable in sulekha and trigger review of the comparison. Changes to old identities fail closed. New financial years and cross-year links require review.

### Optional AI
Run `node local.mjs` with NVIDIA_API_KEY supplied through the environment. Open http://127.0.0.1:8345 and enable NVIDIA in the chat panel. This local preview reads the checked-out files. Pull updates to refresh them. It also provides http://127.0.0.1:8345/mcp. Only the current AI question and selected public evidence are sent for inference. Local search remains the default. Keep personal data out of questions. Number and reference checks cannot guarantee accuracy.

Public remote MCP is available at https://openkodur-mcp.openkodur.workers.dev/mcp. The static site offers optional external inference via /ask using the NVIDIA_API_KEY Worker secret. Malayalam dictation uses browser speech recognition where available and may send audio to the browser vendor. Draft complaint PDFs render within the browser. Never put a secret in docs. The Worker limits AI requests per IP and falls back to local results on failure. The Cloudflare deployment is optional.
