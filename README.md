# EntityLens

A single-page CIN and LLPIN analyzer built with React, Express, MongoDB and JavaScript. Paste IDs or import CSV and XLSX files. Search the results, expand an entity, or export all or filtered rows.

Live link- https://entitylens.onrender.com/

## Run locally

Use Node.js 24, npm and a running MongoDB server. From the repository root run these commands in order.

```sh
npm ci
npm run seed
npm run dev
```

Open [the development page](http://127.0.0.1:5173/) and try **Mixed batch**. On the supplied dataset it returns two matches, one valid ID without a match and one invalid ID.

The defaults are port 4000 and `mongodb://127.0.0.1:27017/entitylens`. To override them, copy `server/.env.example` to `server/.env` and edit the copy. Restart both services after changing the port. Keep credentials out of source control.

The seed command upserts the supplied records into `public_entity_snapshots` by identifier and reads them back to check the import. It replaces the included fields for matching IDs and leaves other IDs untouched. If the example picker lists records but the analysis cannot find them, check that seed and server use the same database.

## Check and run the production build

```sh
npm test
npm run build
npm run smoke
npm start
```

- `npm test` runs validation, reference, API, upload and export tests without a database.
- `npm run build` bundles the client into `client/dist`.
- `npm run smoke` needs a built client and seeded database. It starts a temporary local server, reads assets and the PDF, checks every sample against MongoDB, measures 20 warm requests of 500 unique IDs and checks that 501 IDs are rejected. It does not seed or write records.
- `npm start` serves the built client and API together on [port 4000](http://127.0.0.1:4000/) by default. Stop the development API first or choose another PORT. Both modes bind to loopback. No public deployment is configured.

For public hosting, use a private database connection, TLS at the hosting layer, appropriate request limits and monitoring. Keep request bodies out of logs. The app has no accounts or saved analysis history.

## Interpreting a result

| Result | Meaning |
| --- | --- |
| Valid | The ID passes the project rules. A CIN requires five industry digits. Missing and approximate descriptions add notes. |
| Invalid | At least one rule failed. An incomplete reference list can reject a genuine ID. |
| Matched | The ID matches a stored public snapshot. |
| Not Found | The format passed, but no local record matched. |
| Skipped | The ID failed validation and was not looked up. |

The starter dataset contains 15 companies and 5 LLPs. There is no live MCA lookup. Registry status and monetary amounts can change. Use the [MCA portal](https://www.mca.gov.in/) for current records. NIC descriptions reflect classification editions and can differ from a company's reported activity. An LLPIN alone does not encode a state, year or listing status.

## Input and downloads

- Type one ID per row or paste a list separated by newlines, commas or tabs. Normalization trims whitespace, uppercases letters and standardizes LLPIN hyphens. The first original spelling is retained for export.
- Upload a single ID column or label the columns CIN and LLPIN. A combined CIN / LLPIN header also works. Named CIN and LLPIN columns take priority over generic ID columns. Only the first Excel worksheet is read. Try the [CSV](client/test/fixtures/ids.csv) or [Excel](client/test/fixtures/ids.xlsx) sample.
- Files are parsed in the browser. Only ID strings go to the analysis endpoint. Imports append without exceeding 500 unique IDs. A batch over the limit is rejected as a whole.
- Summary counts cover the entire deduplicated batch. Search and the selected filter determine the filtered export. Both export scopes include decoded details, error messages and available sources. Use Excel to preserve leading zeros in numeric-looking codes. CSV prefixes formula-like values with an apostrophe.

## HTTP API

The development client proxies `/api` to Express. The built client uses the same paths.

| Endpoint | Purpose |
| --- | --- |
| POST /api/analyze | Analyze a JSON object with an ids string or array of strings, up to 64 KiB. |
| GET /api/reference | Return reference codes, limits, industry coverage and sample identifiers. |
| GET /api/dataset | Download the testing reference PDF. |
| GET /api/health | Ping MongoDB. |

Example request body

```json
{"ids":["AAB8737","AAA1234","bad"]}
```

The response has provider, duplicates, summary and results in first-seen order. Entity counts include invalid candidates routed by length. Individual errors return within a successful batch. Empty, malformed or over-limit requests return 400. The server returns 413 for excess payload size, 415 for unsupported media and 503 for unavailable lookups.

## Updating records

- [Reference sources](shared/SOURCES.md) documents industry imports, alternative state codes and limitations. Shared rules and validation are in `shared/reference.js` and `shared/validate.js`.
- [Public snapshots](server/src/data/entities.json) includes source URLs, retrieval dates, activity sources and INR amounts. After editing snapshots, run `npm run seed`. When reference data or examples change, regenerate the PDF with `npm run reference`, rebuild and rerun the checks above.
- [Verification service](server/src/services/verification.js) accepts a provider with a name and an asynchronous findMany method for normalized identifiers. Keep lookup failures distinct from a missing record.
- The animated background adapts React Bits DotGrid. See the [included license](client/public/react-bits-license.txt).


## Render

Deploy this repository as a Blueprint with render.yaml. Render binds to its assigned PORT on all interfaces. Without MONGODB_URI the hosted service uses the bundled public snapshots in memory. Local development still requires MongoDB. To use a hosted MongoDB database, seed it separately and set MONGODB_URI as a secret on the service. Never commit the URI.
