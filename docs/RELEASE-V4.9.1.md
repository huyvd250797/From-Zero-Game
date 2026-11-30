# V4.9.1 — Tourism Operations & Economy Integration

**PARTIAL — source update, not production acceptance.** Baseline V4.9.0 supplied by the user. Node 22.16.0 / npm 10.9.2. Three.js remains pinned 0.180.0.

## Deployment stability

The supplied `failed loading displays error and retry, a retry does not delete data` is a test name; the generic Vercel exit-1 wrapper does not identify the failed test. Reproduced an export account assertion that ignored V4.9.0 hotel capital/stock transactions and a river geometry hash mismatch. Replaced the export assertion with exact transaction and balance reconciliation, retained total-money invariant. River compares 4096 fractional/clamped samples against independent reference with 1e-9 tolerance. No failed production test removed or disabled.

Extracted the actual startup/retry code into `src/startup-recovery.js` and wired `boot.js`. The preflight injects a failing import and localStorage mock, checks error display, retry reload and zero write/remove/clear calls. A passing test is prefixed `[PASS]`; runner retains nonzero exit and prints `[FAILED TEST]` for failure. Build now runs mandatory startup/release preflight in both modes. GitHub release QA and Vercel `npm ci` / `npm run build` remain strict. See RELEASE-GATE.md.

## Operations

- Three hotels, 28 rooms; existing save/account IDs retained. New tourist admission is triggered by an existing passenger aircraft reaching terminal or ferry arriving at mainland, not a fixed clock. Guests link to vehicle/trip, pay inbound/outbound fares, use a taxi road itinerary with fare and wait for actual departure; aircraft offworld or ferry arrival island closes the journey. Inbound IDs are assigned at terminal arrival (no pre-landing manifest); taxi uses a scheduled route rather than dispatcher/driver with full traffic physics. Bus/metro and physical boarding animation not implemented. Existing V4.9.0 local guests keep their original exit path.
- Up to one reception and one housekeeping staff per property, sourced from existing adult regional residents (prefer unemployed, then eligible workers without accrued minutes); no new residents. Staff are scheduled to the hotel, NPC check-in requires receptionist present, cleaning requires staff on duty, 60 accumulated work minutes and a finite cleaning item. Existing player self-check-in retained. Attendance payroll uses the unified resident economy; shortages can create arrears. Room interiors/physical cleaning animation not implemented.
- Three validated off-road loading bays and regional access routes; automatic replenishment below four units, maximum 12 open orders for tourism to submit; standard leased freight, existing fuel/stock/payment controls. Large legacy port truck excluded for hotel deliveries. Actual test for Ocean Hotel consumed existing 24 wipes then ordered 12, delivered all via leased truck; stock 12, ledger/stock issues empty. Remaining hotels have validated bays but not individually stress-tested for delivery.
- Existing underground parking portal geometry used at all three hotels; actual guest/worker parking allocation and descent/retrieval integration remain unfinished. Cap 12 tourists concurrently and 3 admissions/day; 800 resident baseline preserved. Taxi vehicle presentation uses existing budget (not an extra tourist vehicle budget). No new schema migration SQL; save validators exercised on targeted tests, not every historical save.

## QA and limits

- Startup/release preflight final rerun 13/13 PASS; earlier expanded selection 15/15 was a different selection.
- Tourism + river 8/8 PASS; new operations 3/3 PASS; economy recovery 6/6 PASS. 30 distinct selected tests across these groups, with no failures on final targeted reruns.
- Native Preview build PASS; 283 SHA-256 assets; no production Three.js files by design.
- `npm ci` failed EAI_AGAIN DNS for registry.npmjs.org; `npm run build` actually executed and passed branding/syntax/preflight/vehicle assets, then failed at Three.js inventory. Production runtime integration and deployed Vercel build not confirmed. No fallback or skipped production gate.
- Full regression status in `docs/qa/v491/full-regression-status.txt`; logs before final edits are historical, not certification. Full regression may fail without installed Three.js. No physical device FPS or 30/90/365-day tourism stress acceptance.
- Existing airport fuel/logistics continuity can delay flights. Targeted 5-day tourist test seeds finite fuel as QA fixture, not a gameplay source of free fuel. Real long-term fuel and payroll solvency remain to be verified.

Do not advance to stable production or claim all P0 complete until dependency, full regression, runtime, Vercel and long-term acceptance pass. Continue roadmap at V4.10.0 — Shopping, Food & Lifestyle after resolving remaining P0.
