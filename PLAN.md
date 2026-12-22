# Auto OTD & Finance Calculator: Build Plan

Goal: a fast, beautiful, information-dense calculator that answers three questions.
1. What is the real out-the-door (OTD) price?
2. What does financing it cost in total, and how much of that is interest?
3. What APR is the dealer actually giving me, based on payment, term and price?

It has an optional new vs. used comparison. It is deployed as a static site on GitHub Pages and is portable to anywhere else.

## 1. Decisions (locked from your answers)

| Area | Choice | Why |
|---|---|---|
| Frontend | Vite + React 19 + TypeScript (strict) | Pure static build, so GitHub Pages works and so does any static host. Biggest ecosystem for animation and charts. |
| Tax data | Bundled state + county/city table, ZIP lookup | No backend, no API keys, works offline. Data is built by a Python pipeline you can own. |
| Scope | Forward calc and reverse (implied APR) solver | Reverse is the "what is the dealer really charging me" killer feature. |
| Rates | Credit-tier presets for new/used, all user-overridable | Useful defaults without pretending to be a rate quote. Labeled "estimate, updated <date>". |
| Package manager | pnpm (already installed, v11) | Strict, fast, supports supply-chain hardening settings. |

## 2. Architecture

A pnpm monorepo with the math separated from the UI. The separation is what makes your later MCP server cheap to build.

```
auto-otd-finance/
├─ packages/
│  ├─ engine/        # Pure TS, zero runtime deps. All finance + tax math. Fully unit-tested.
│  └─ data/          # Generated JSON: state rules, ZIP→jurisdiction rates, APR presets (+ schema, version, as-of date)
├─ apps/
│  └─ web/           # Vite + React UI. Imports engine + data only.
├─ pipelines/        # Python (uv): builds packages/data from public sources, validates, emits JSON
├─ .github/workflows # CI (lint, typecheck, test, build) + Pages deploy
└─ PLAN.md
```

- **engine** has no DOM and no React, and it is deterministic. The future MCP server (Node) does `import { computeOTD, solveAPR } from '@otd/engine'` and gets the same answers as the UI. It exposes JSON-schema'd inputs and outputs (via Zod), which map directly to MCP tool schemas.
- **data** is versioned and has a schema. The UI shows "Tax data as of 2026-MM" so users can judge trust.
- **State lives in the URL** (query string, compressed). Every scenario is a shareable link and works on GitHub Pages with no server routing. It also doubles as the "save scenario" feature and as the MCP deep-link target.

### Portability (GitHub Pages now, anywhere later)
- Vite `base` comes from an env var (`/auto-otd-finance/` on Pages, `/` elsewhere), so there is no hard-coded path.
- The site has a single page with no client-side route paths, so no SPA 404 hack is needed.
- A `Dockerfile` (nginx static) and a Cloudflare Pages / Vercel / Netlify config are added in the same PR as the Pages workflow. They cost almost nothing and prove the portability claim.
- If you scale up later, add `apps/api` (Hono on Node or Workers) that wraps `engine`. The web app does not change.

## 3. The math (engine)

**OTD** = vehicle price − discounts/rebates − trade-in equity adjustments + taxable fees + sales tax + non-taxable fees (title, registration, plate) + doc fee + add-ons.

Rules the engine must model per state, as data and not as code branches:
- Trade-in tax credit: full, none, or capped.
- Whether manufacturer rebates and dealer discounts reduce the taxable base.
- Whether doc fee, service contracts and GAP are taxable.
- Doc-fee caps, title and registration formulas (flat, weight-based or value-based), and local add-on rates.
- Special cases to flag with a warning and not silently guess: states with a title-tax-instead-of-sales-tax model, and rate differences based on the buyer's address and not the dealer's.

**Finance**
- Monthly rate = APR/12. Payment = `P·r / (1 − (1+r)^−n)`. Handle `r = 0` explicitly.
- Amortization schedule, total interest, total paid, and the "cost of financing over OTD" delta.
- Optional: down payment, trade-in payoff (negative equity rolled in), and extra monthly payments (payoff date and interest saved).
- **Reverse solver**: given price/OTD, down payment, monthly payment and term, solve for APR. Use a bracketed bisection with a Newton polish, which is robust and has no divergence. Return "no solution" with an explanation when the payment is below the zero-interest payment. Include a "dealer markup" view: your implied APR against the preset APR for your credit tier.
- Use integer cents everywhere and round exactly as lenders do. Floats are never exposed to the UI as money.

**New vs. used**: two scenarios side by side with shared fields (state, credit tier, down payment) and differing price, APR, term and fees. Outputs are OTD, payment, total interest, total cost, and a break-even view ("used saves $X up front but costs $Y more in interest, so net $Z").

**Testing** (this is where your MLE background pays off)
- Vitest unit tests with golden fixtures checked against two or three independent reference calculators and the `numpy-financial` `pmt` function.
- Property tests (fast-check): the amortization balance ends at 0, the solver round-trips (`solveAPR(pmt(apr)) ≈ apr`), and cost is monotonic in rate and term.
- A data validation suite for the tax table: every ZIP resolves, rates fall in a sane range, and there are no orphan jurisdictions.

## 4. Design: "information is king, but it feels alive"

Reference feel: Apple product pages and anthropic.com. Calm, large type, generous space, motion that explains and never decorates.

**Layout**
- Left (desktop): a short guided form with progressive disclosure. Essentials come first (price, ZIP/state, down payment, APR/term or payment). "Advanced" holds fees, trade-in, add-ons and rebates.
- Right (sticky): a live **receipt panel** with a big OTD figure, total financed, monthly payment, and total interest. Numbers tween smoothly as you type.
- Below: scroll-driven sections for the **OTD waterfall**, the **amortization area chart** (principal vs. interest over time with a scrub cursor), and the **New vs. Used** comparison.
- Mobile: the receipt collapses into a bottom sheet with a pull-up.

**The signature views**
1. **OTD waterfall**: price → tax → fees → OTD, with each bar explained on hover or tap ("Why is this $X?" cites the rule applied for that state or county).
2. **"What financing really cost"**: a single hero stat of the extra dollars paid over cash, plus the interest share of every payment over time.
3. **Dealer APR decoder** (reverse mode): enter the payment they quoted and see the implied APR against the preset range, with a gauge.
4. **Sensitivity**: sliders for APR and term that show live deltas, plus a small term/APR heatmap of payment and total cost.
5. **New vs. Used** toggle with a morphing side-by-side layout. Rates are shown as editable chips.

**Tech**
- Tailwind CSS v4 + shadcn/ui (Radix primitives) for accessible inputs, tabs, sheets and tooltips.
- **Motion** (the Framer Motion successor) for layout animations, number tweening, scroll-linked effects and shared-element transitions.
- Charts: **visx** or hand-rolled SVG with d3-scale and d3-shape. I choose these over Recharts for full control of the animated, annotated charts. The `dataviz` skill guides the palette and accessibility.
- Typography: one variable font (Inter or Geist) with tabular numerals for money. Dark and light themes via CSS variables.
- Accessibility: keyboard-navigable, ARIA-live for result updates, `prefers-reduced-motion` respected, and WCAG AA contrast.
- Performance budget: under 150 kB JS gzipped for first load. Code-split the charts and lazy-load the ZIP data (see below).

**ZIP data size**: about 40k ZIPs would be roughly 1 MB raw. Shard by the first 3 digits (~900 small JSON files) and fetch on demand, so first paint is unaffected.

## 5. Data pipeline (Python, `pipelines/`)

- Managed with `uv` in an isolated venv. Outputs deterministic JSON into `packages/data` and records source and as-of date in each file.
- Sources to evaluate (licensing and freshness must be verified before I commit to any of them): state Department of Revenue rate tables, a free ZIP→county/city crosswalk (HUD/Census), and a published sales-tax-rate dataset for local rates. State motor-vehicle rules (trade-in credit, fees, doc-fee caps) are a **hand-curated YAML** per state with a source URL for each rule, so it is auditable.
- APR presets come from published average-rate reports, hand-entered into one YAML file with citation and date. We do not scrape.
- A scheduled GitHub Action reminds you quarterly to refresh the data. It opens an issue and does not auto-update.
- **Honesty guard**: the UI labels the result an "estimate". Sales tax by ZIP is imperfect, since ZIP boundaries don't match tax jurisdictions, so we show a confidence note and let the user override the rate with one click.

## 6. Safe environment and supply chain

- Node 24 is already installed. Pin it via `.nvmrc` and `engines`, and use pnpm with the workspace catalog.
- Hardening in `pnpm-workspace.yaml` / `.npmrc`: `minimumReleaseAge` (ignore versions younger than a few days), `ignore-scripts` with an explicit allowlist for build scripts, and a committed lockfile with `--frozen-lockfile` in CI.
- Exact-pinned dependencies, with Dependabot or Renovate grouped weekly. `pnpm audit` in CI.
- No secrets, no backend, no analytics and no cookies in v1. All calculation is client-side, so the user's ZIP and prices never leave the browser. This is also the privacy story.
- A strict CSP meta tag (no inline scripts, same-origin only), self-hosted fonts, and no third-party runtime scripts.
- Python side uses `uv` with a lockfile in its own venv, so it never touches your global Python.
- GitHub Actions use least-privilege `permissions`, and third-party actions are pinned to a commit SHA.
- Repo is initialised with git. Pre-commit runs Biome (lint + format) and typecheck.

## 7. Milestones

1. **Scaffold**: git init, pnpm monorepo, TS strict, Biome, Vitest, CI, Pages deploy of a "hello" page. This proves the deploy pipeline on day one.
2. **Engine v1**: payment, amortization, OTD with a handful of states, and the APR solver, all with tests.
3. **Data v1**: state rules for all 50 states + DC, ZIP→jurisdiction shards, and APR presets. Validation suite.
4. **UI v1**: form, receipt panel and URL state. Functional and ugly-but-correct.
5. **Design pass**: motion, waterfall, amortization chart, dealer APR decoder, and new vs. used.
6. **Polish and trust**: a11y audit, Lighthouse, mobile sheet, an "assumptions & sources" drawer, and Playwright e2e on the critical flows.
7. **Portability**: Dockerfile and a second host config, plus a doc on "how to move this off GitHub Pages".
8. **(Future)** `apps/mcp` exposing `engine` as MCP tools (`calculate_otd`, `solve_apr`, `compare_new_used`).

## 8. Open questions for you

1. **Repo name and visibility**: GitHub Pages on a free account needs a public repo. Is that OK, and what GitHub username and repo name should I use for the `base` path?
2. **Visual identity**: warm and editorial like Anthropic (cream, serif accents), or crisp and dark like Apple product pages? I would default to a light, warm theme with a dark mode.
3. **Scope of "fees"**: should add-ons (GAP, extended warranty, paint protection) be first-class inputs? They are the biggest dealer markup source. I lean yes, as a toggled advanced section.
4. **Leases**: out of scope for v1 (money factor, residual, different tax rules). Confirm?
5. **Trade-ins and negative equity**: include in v1? I lean yes, because negative equity rolled into the loan is a major hidden cost.
6. **Name**: do you have a product name, or should I use a working title?
