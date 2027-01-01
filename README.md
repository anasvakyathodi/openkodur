# OpenKodur
Independent civic records for Kodur, Malappuram. [Browse the site](https://anasvakyathodi.github.io/openkodur/). For data sources and caveats see [sources](docs/sources.txt).

Run the public read-only MCP server with Node 20+ by downloading docs/openkodur.mjs and docs/engine.mjs together. Configure your client's command as node and args as ["/absolute/path/to/openkodur.mjs"]. No credentials. Downloaded code uses HTTPS to read the published JSON files. Set OPENKODUR_LOCAL=1 with the full repository for offline use. The 18 tools are ask, benefits, projects, wards, evidence, programmes, places, status, followup, priorities, sulekha, workrecords, project_context, project_mappings, capabilities, elections, polling_stations and civic.

Serve docs with a static HTTP server for local testing. Question matching runs in the browser using rules and source records. Submit corrections via GitHub issues with public sources only. Do not post personal data.

### MCP configuration
For clients that support stdio and have Node.js 20+ and git, use the following configuration. Review code before running. Pin a reviewed commit for deterministic installs.

```json
{"mcpServers":{"openkodur":{"command":"npx","args":["-y","github:anasvakyathodi/openkodur"]}}}
```

A separate optional Cloudflare transport is provided in worker.mjs. GitHub Pages serves the data and website only.

### Updates
The Benefits and Programmes pages and the MCP `status` result share the same date filter. Read `rows[0].opportunities` for Malappuram recruitment and announcements. Listings include the source page and an inclusive date range in Indian time. A feed drops out of current results on a failed check or after 36 hours without success. Its official link stays visible. The dates describe the listing window. Confirm eligibility, application deadlines and extensions in the notice itself. This monitor covers the two configured district category pages. Adding another portal requires a source parser and tests.

GitHub Actions checks official sources at 01:17 UTC (06:47 India) daily and on manual workflow dispatch. Check the latest workflow run and the website source status. The published timestamp is the last check, not the date of the underlying record. Unavailable feeds keep prior records. Annual plan amounts are updated only if the 2025–26 ledger still matches the row keys, page references, title fingerprints and published totals. A new financial year requires manual review. Election totals require matching SEC codes, counts within guardrails, and 23 rows. Malappuram notices use the listing's start and end dates. New PDF links are indexed, never treated as automatic eligibility decisions. Editorial summaries, translations, map extracts, benefit rules and named officials require review. Scheduled workflows on inactive public GitHub repositories may be paused by GitHub.

The chat panel shows local results immediately. By default it also uses the hosted agent. Turn AI off to keep text searches on the device. The agent and browser use the same read-only MCP handler as the Node server. Reload the page to get published data. The stdio client caches data for five minutes. Existing downloads need both updated modules to gain new tools.

scripts/sulekha.py checks the 2026–27 approved list daily. The 2025–26 comparison is fixed. The scraper validates the selected year, district, GP, page count, unique IDs, prior titles and aggregate outlay. It updates amounts and pages for reviewed pairings. Added rows are searchable in sulekha and trigger review of the comparison. Changes to old identities fail closed. New financial years and cross-year links require review.

### Conversational search

Open the [chat](https://anasvakyathodi.github.io/openkodur/#ask) and type in English, Malayalam or Manglish. Try “valiyad enthokke project vannu” followed by “athil ethokke zero aanu?”. The chat keeps up to eight recent turns as short in-memory context. The browser sends the question, recent questions, short answer excerpts, selected tool calls, draft excerpts and any selected evidence ID to the Worker. Groq processes questions, chat context and selected public evidence. If Groq rate-limits a request, NVIDIA can receive that same context. Leave out personal details. New chat, reload and changing AI mode reset AI context. Only the mode and language preferences persist. Browser dictation may send audio to the browser vendor. AI draft text is generated remotely. Edits in the PDF form stay on the device. No filing or messaging is performed.

The model selects read-only MCP calls from tools/list on every AI turn. The Worker validates calls and allows up to four model steps. It reads up to three pages per lookup. Summary totals require a complete selection. The chat also offers two internal operations, calculate (numeric fields on freshly read results) and prepare_document (editable complaint, application or records request). These do not add public MCP endpoints. Source URLs and contact buttons come from indexed records. Numeric and citation checks reduce mistakes but cannot guarantee correctness. Chat memory is untrusted context and is never a source. There is no server conversation database. Local record search remains separate for AI-off mode, privacy and outages.

To preview the agent, run `node local.mjs` with GROQ_API_KEY and NVIDIA_API_KEY in the environment and open http://127.0.0.1:8345. The same local server provides /mcp. Public inference uses the Cloudflare Worker secret. Never put credentials in docs. Run `npm test` for deterministic tests with mocked model responses and the real MCP handler. Run `node scripts/chat-test.mjs URL` with Chrome and playwright-core to exercise the chat interface and offline fallback.

## Work records, 1 January 2027

The bilingual Projects page, CSV and MCP tool `workrecords` use a manually reviewed snapshot. Daily financial refreshes do not certify execution. Use the financial year and project number together. The 535 distinct plan entries combine the GP report and both Sulekha years. Another 24 tender-only IDs have no matching plan row in this snapshot. Never add them to financial totals.

The [Kerala LSGD archive](https://tender.lsgkerala.gov.in/pages/displayTender.php?a=0) lists Kodur under Malappuram, Grama Panchayat, body 949. We reviewed engineering notices by printed work title, number and year, including abbreviated years. Each notice links to the PDF page and serial. Multiple notices can be repeat calls. References to two years can share a single item. CSV notice fields follow the same order separated by pipes. PAC excludes GST and lump sums. A discrepancy against plan outlay requires checking the funding components and revisions. Blank dates remain unknown. The archive bid closing date is separate from dates printed on the notice.

Some titles conflict with project numbers. For example G261646 item 3 names Chakirimill but cites 161, which Sulekha assigns to Urdunagar. This item is excluded. G259026 item 2 agrees with Urdunagar. G286133 item 9 prints an incomplete second year, corroborated by the linked bill listing and both plan titles. Tenderkart, TenderDetail and SmartBidder are secondary sources. A reported award is the listing date or month, which can differ from resolution and signing dates. SmartBidder rotates recent results. A BOQ filename or sample describes bidding scope only.

No signed work order, sanctioned detailed estimate or certified completion date was verified in this review. Null or blank fields do not establish non-execution. Some welfare or administrative projects do not require construction documents. Public Sulekha detail requests returned missing files or access errors in spot checks. K-SMART redirected to the services page. PRICE and the local SAKARMA dashboard were unavailable from the research session. No access controls were bypassed. The per-project request draft is saved locally and never submitted automatically.

## Project context and mappings

Start with `project_context` for one question, or [download the mapping index](https://anasvakyathodi.github.io/openkodur/data/project-mappings.json) to explore the relationships. The server builds the same index from the current loaded data. The publication job regenerates the download with `node scripts/mappings.mjs`. Refreshing the index does not verify new tenders.

| MCP tool | Example arguments | Result |
| --- | --- | --- |
| project_context | `{"year":"2025-2026","project":145}` | Plan figures, notices, review, evidence and related projects |
| project_context | `{"query":"G265307#1"}` | Exact archive window and item |
| project_mappings | `{"query":"Valiyad"}` | Project keys, source pages, evidence IDs and cross-year links |
| project_mappings | `{"query":"BOQ_1503411.xls"}` | Bill reference to project key |
| ask | `{"query":"2025-26 #145 ടെൻഡർ","language":"ml"}` | Malayalam answer and linked records |

Follow `next_offset` until null. Each ID combines the full financial year and local number. A number reused in another year is listed separately. An omitted year on the two context tools returns all matching years. Older ledger searches default to 2025–26. Existing project, Sulekha, work record, follow-up and evidence results now include supplementary `project_context`. The primary record stays at the top level. Evidence can refer to several projects.

| Link basis | Meaning |
| --- | --- |
| shared_tender_item | Both project IDs appear against the same window and serial. Count each item once. |
| same_title | A unique matching Malayalam title or a reviewed title match. Recurring services can have identical names. |
| related | A reviewed lead with similar scope. |

Check the linked source and request the administrative decision before asserting carryover. A project can have several links to the same counterpart. The locality field describes title mentions and does not allocate spending to wards.

## Discover public information

Call `capabilities` with `{}` or ask “What information can you give me?” or “എന്തൊക്കെ വിവരങ്ങൾ ലഭിക്കും?”. The response includes bilingual examples, tools, references and limits. Every result page has a `references` array with one-based result numbers and source URLs. Object rows also have `source` and `references`. Programme rows retain the original positional format with the link at index 5. Links within related project records refer to those individual records. Cite the PDF page or official record supporting each claim.

| Tool | Arguments | Coverage |
| --- | --- | --- |
| wards | `{"ward":13}` | Current roll totals by category, public representative and map context |
| polling_stations | `{"ward":13}` | Current station codes and names. Combine ward code and station code for identity. |
| elections | `{"year":2020,"ward":10}` | Historical candidate count, sum of candidate votes, top two counts and difference |
| elections | `{"year":2025,"ward":13}` | Elected member as listed by the SEC |
| civic | `{"query":"engineer"}` | Office contacts, local profile and official service links |

The daily job checks polling stations and current roll totals. Election summaries and civic links were reviewed on 1 January 2027. The historical ward number is valid only in that election. Voter search and personal station assignment remain on the SEC website. OpenKodur does not host individual voter records.

### Chat and Browse

Use [Chat](https://anasvakyathodi.github.io/openkodur/#ask) for sourced questions or [Browse](https://anasvakyathodi.github.io/openkodur/#browse) for a searchable topic directory. Keep personal details out of questions. The 22 MCP tools include these reviewed datasets.

* `budget` returns the 2026–27 summary and 233 comparative estimates. Search by head or account code. Opening balance is separate from annual receipts. The numbered expenditure heads total ₹122,842,500. The summary reports ₹128,987,500 non-plan and ₹156,984,800 plan. The ₹6,145,000 difference from the non-plan amount needs clarification from the GP. Avoid treating the detailed lines as a complete expenditure breakdown.
* `accounts` covers 53 schedule entries from the 2024–25 income and expenditure statement and balance sheet. The period printed on the statement takes precedence over the filename. Cash and bank balances may be restricted.
* `services` includes selected public offices, four KITE school profiles and the KWA JJM parent and three packages. Use each row's checked and reported dates. Aggregate progress and commissioning cannot be inferred from package percentages.

Daily and manual refreshes check the financial statement index and validate the four schools and three package progress reports by identifier. Failed checks retain prior rows. New PDFs need review. To reproduce the finance extract, save the three source files named in scripts/finance.py under their short keys in a directory and run `python scripts/finance.py DIRECTORY` with PyMuPDF installed. The parser rejects changed PDFs. Pushes republish without scraping. The Worker loads published JSON on demand with a five-minute memory cache. Client installs need an updated server for new tool definitions.

### How retrieval improves

Each published snapshot automatically builds a fresh index from sourced names, Malayalam and English titles, account and school codes, UDISE codes and water package IDs. Ask “Find record 18458”, “Find record Property Tax (General)” or “രേഖ തിരയുക 18458”. Every indexed label becomes a regression case before publication. Collisions keep the competing records. Unmatched text within one edit of a label can produce a suggestion requiring user selection. IDs are never spell-corrected.

Call the 22nd tool, `quality`, or ask “What data is missing?” to see coverage, conflicting labels, source failures, review flags and unverified project fields. Counts describe the published snapshot. No resident query history, user feedback or generated answers enter the index. This improves retrieval as records change. It does not retrain the hosted model or approve new facts.

### MCP transport and updates

Connect to [OpenKodur MCP](https://openkodur-mcp.openkodur.workers.dev/mcp) with Streamable HTTP. The public server supports [2026-07-28 discovery](https://modelcontextprotocol.io/specification/2026-07-28/server/discover) and older initialization through 2025-11-25. Compatible clients can use either HTTP or stdio. The website uses the in-memory handler.

* Tool calls return structured rows and JSON text. Use each row's references and follow next_offset. Modern calls can include links to published resources.
* Discover 17 public JSON datasets or read an individual resource such as `kodur://records/ward/13`, `kodur://records/project/2025-2026/145` or `kodur://records/school/18458`.
* Prompts cover ward briefs, project checks, benefits, Grama Sabha questions and source review. Completion supplies valid parameter choices. For an ambiguous project number, a modern client advertising form elicitation can select the year. Declining leaves both years visible.
* The modern server supplies public catalog freshness hints of one minute. Agent hosts control when they rediscover tools. Reconnect if needed. Existing stdio processes must restart with updated code for new tools. Data reads use a five-minute snapshot cache.
* Modern subscriptions watch listed dataset URIs and compare snapshots every five minutes while connected. Clients should inspect the acknowledged filter, read the current snapshot and reconnect after disconnects or deployments. There is no replay or push notification for tool releases. Progress tokens and request-scoped info logs are optional. No subscription is needed for ordinary calls.
* Only read-only civic operations are exposed. No local file access, client roots, client model sampling, login, background task extension or complaint submission is required. The website AI route is separate.

Run `npm test` for local civic and protocol checks. For a loopback server, run `node local.mjs` and use http://127.0.0.1:8345/mcp.

### Live conversation review

Run `NODE_PATH=/path/to/node_modules node scripts/conversations.cjs` with Chrome and playwright-core installed. Optional arguments are case names, for example `projects benefits`. Each case sends two real Manglish questions through the chat UI. These requests use provider quota. The script spaces submissions, uses separate contexts, and prints one JSON line per response. The target is a test label, never part of the prompt. Compare the actual tool, returned record type, source URLs, numbers, scope and wording. An empty result has no visible tool trace. The full suite is separate from `npm test`.

The default route uses Groq (openai/gpt-oss-120b). When Groq returns HTTP 429, the Worker retries that model step on NVIDIA and finishes the turn there. During Retry-After, requests in the same warm Worker environment can start on NVIDIA. Different instances can observe the limit independently. Provider switching never bypasses the Worker’s per-IP limit. If neither can answer, local results stay available. To restrict a chat to one provider use `?provider=groq#ask` or `?provider=nvidia#ask`. For single-provider tests set PROVIDER to groq or nvidia. Configure both credentials as encrypted Worker secrets. Set CHAT_URL to use the loopback server for tests. For local preview supply provider credentials in the server environment only.

The chat agent uses a mix of register lookups and model-selected tools. The Worker resolves unambiguous IDs and some domain-specific questions before model planning. A follow-up can reuse a recent read-only lookup, which is validated again against the MCP schema and rerun on current data. Exact ledger replies and some missing-document explanations are generated from the evidence directly and labelled OpenKodur in the API.

### Ward scope

The browser, Worker and MCP use the same current ward directory. A simple ward project list can be answered on the device. Longer questions may use model planning, register lookups and source-backed summaries. Follow-ups can retain a ward, fiscal year and topic across recent turns. New chat clears them. Current ward numbers differ from historical election boundaries. An unqualified project search defaults to the 2025–26 expenditure report. Specify 2026–27 for Sulekha.

Use the ward name or "ward N" in the query field of projects, sulekha, workrecords, project_context or project_mappings. The title_wards array in the crosswalk identifies current ward names found in titles. Multiple wards may share a record. Never add overlapping searches to compute a budget. A missing match can reflect spelling or unnamed works. Distances in the existing map dataset are measured from the Valiyad pin.

### Opportunity alerts

Open `#notices` and save a ward and interests. The browser keeps preferences and read IDs locally. A count appears on Browse on a subsequent visit. Residents may separately opt in to background Web Push on supported browsers. Ward matching uses notice titles. Unscoped notices remain visible. Interests describe the publishing section, so a department may also post material outside its topic.

The daily workflow runs `scripts/watch.py` after the district refresh. It monitors up to 24 items per selected HTML section on nine additional pages, including Kodur's Malayalam home page. Initial results form a baseline. A new title or link creates a change with its first observation date. A change can be an old publication. Only the configured district listings are treated as dated windows. The monitor does not infer eligibility or read linked PDF contents. Gram Sabha notices, beneficiary lists and camps can only be detected if published in monitored sections. Regional and national coverage is partial.

For MCP use `status` and inspect `rows[0].opportunities`. The `monitored` array reports individual source health and links. The `changes` array contains changes seen in the last 30 days still present on fresh pages. Feeds with errors or checks older than 36 hours do not generate current results. See `scripts/notice_test.py` for layout and deadline checks.

### Optional Web Push

Open Opportunities & alerts, save the ward and interests, then select Enable notifications. On iOS 16.4+ install the site with Share → Add to Home Screen first. Send test checks that the push provider accepts a message. OS permissions, connectivity and focus settings affect delivery. The language in use when saving is the language used for notifications.

The dedicated openkodur-alerts Worker checks an indexed D1 queue every minute and handles up to five devices per invocation. Devices are scheduled at six-hour intervals starting around 07:10 IST, after the 06:47 daily refresh. With this batch size 1,800 subscriptions can be processed per six-hour window before retries. Delivery can lag with higher demand or free-plan resource limits. The first save treats all existing items as seen. A notification only contains the number of new matches. Opening it loads the current listing. Delivery is best effort and an observed change does not prove an application is open.

With permission, D1 stores a subscription endpoint and keys, filters, language, delivery state and recent notice IDs. These do not go to GitHub Pages data, the AI agent or MCP. Turn off push or reset alerts in the same browser to remove the remote subscription. Revoking permission in system settings alone can leave a row until the provider rejects a delivery with 404/410. No bulk send or subscriber listing endpoint is exposed.

Run the backend separately from the MCP Worker. From push/ use Node 22+, npm ci --ignore-scripts and node test.mjs. For a new installation configure the deployment origin, D1 binding and public endpoint, run wrangler d1 execute openkodur-alerts --remote --file schema.sql, then provision a new key pair once with node keys.mjs | wrangler secret put VAPID_PRIVATE_KEY --name openkodur-alerts. The script refuses to overwrite the existing public key. Preserve the original Worker secret across releases. Deploy with wrangler deploy --keep-vars. Never log subscription payloads or private keys.

The optional tests mobile.cjs and fallback.cjs use Playwright Core and locally installed Chrome with isolated profiles. Run them against the public site with those dependencies available. They exercise a real browser subscription and the browser UI in mobile emulation. They do not test physical handsets.
