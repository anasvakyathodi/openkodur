# OpenKodur
Independent civic records for Kodur, Malappuram. [Browse the site](https://anasvakyathodi.github.io/openkodur/). For data sources and caveats see [sources](docs/sources.txt).

Run the public read-only MCP server with Node 20+ by downloading docs/openkodur.mjs and docs/engine.mjs together. Configure your client's command as node and args as ["/absolute/path/to/openkodur.mjs"]. No credentials. Downloaded code uses HTTPS to read the published JSON files. Set OPENKODUR_LOCAL=1 with the full repository for offline use. Eight tools include ask, benefits, projects, wards, evidence, programmes, places and status.

Serve docs with a static HTTP server for local testing. Question matching runs in the browser using rules and source records. Submit corrections via GitHub issues with public sources only. Do not post personal data.
