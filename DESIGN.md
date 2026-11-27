# Rebalance Advisor Design System

Layout: The holdings table owns horizontal scrolling within the panel. Previous/next column controls and keyboard focus expose all columns at 100% zoom; the rightmost management column stays sticky with opaque row-matched backgrounds. The main content remains the vertical scroll owner.

Holdings column freezing pins the leading columns through the selected boundary in both header and body. Measured column widths determine sticky offsets; keep at least 160px of scrolling content plus the management column available, reducing the applied frozen count with a visible notice on narrow panels. Navigation buttons advance by the unfrozen viewport width.

The analysis split defaults to 24% allocation / 76% targets, with allocation adjustable down to 20% (220px minimum). Allocation chart and legend wrap within their panel. The target table keeps its management column sticky at the right edge and owns horizontal scrolling independently.

## 0. Research Log
- Embedded refs: user screenshots of Google Sheets portfolio workflow -> picked `taste-skill` + `layout-skill` because this is an operational finance dashboard with dense tables, editable inputs, and fixed summaries.
- Lazyweb: skipped because the user's spreadsheet screenshots provide the product reference and workflow.
- Imagen drafts: skipped because the request is to convert an existing spreadsheet workflow into an application, not create a marketing-style visual concept.
- Skipped lanes: react dev tooling bootstrap deferred until package scaffold exists.

## 1. Atmosphere & Identity
Rebalance Advisor feels like a quiet investment workbench: spreadsheet precision, clearer hierarchy, and fewer places to make a manual calculation mistake. The signature is an orange rule-and-header system carried from the original sheet, balanced by calm neutral surfaces and explicit pink/blue trading guidance.

## 2. Color

### Palette

| Role | Token | Light | Usage |
|------|-------|-------|-------|
| Surface/app | --surface-app | #F6F4EF | Page background |
| Surface/panel | --surface-panel | #FFFFFF | Primary panels |
| Surface/subtle | --surface-subtle | #ECEAE4 | Inputs, grouped rows |
| Surface/warm | --surface-warm | #FFF3DF | Active account and hints |
| Text/primary | --text-primary | #242424 | Headings and key values |
| Text/secondary | --text-secondary | #66645E | Labels and helper text |
| Text-muted | --text-muted | #9A978F | De-emphasized values |
| Border/default | --border-default | #D9D5CB | Panel and table dividers |
| Border/strong | --border-strong | #BDB7AA | High-density table borders |
| Accent/orange | --accent-orange | #FF9416 | Section bars, selected state |
| Accent/orange-dark | --accent-orange-dark | #B95E00 | Hover and strong text |
| Signal/buy | --signal-buy | #F85EAA | Buy guidance and gains |
| Signal/sell | --signal-sell | #2296C7 | Sell guidance and losses |
| Signal/good | --signal-good | #29835A | Balanced status |
| Signal/warn | --signal-warn | #A05D00 | Drift warnings |
| Focus/ring | --focus-ring | #1E6BFF | Keyboard focus |

### Rules
- Orange appears only on table headers, selected navigation, and account separators.
- Pink and blue are reserved for trading intent and return polarity.
- Cash uses neutral text unless it creates portfolio drift.

## 3. Typography

### Scale

| Level | Size | Weight | Line Height | Tracking | Usage |
|-------|------|--------|-------------|----------|-------|
| Display | 32px | 750 | 1.15 | 0 | Dashboard title and total asset value |
| H1 | 26px | 700 | 1.2 | 0 | Page title |
| H2 | 20px | 700 | 1.3 | 0 | Panel title |
| H3 | 16px | 700 | 1.4 | 0 | Table section title |
| Body | 15px | 500 | 1.55 | 0 | Default interface text |
| Body/sm | 13px | 500 | 1.45 | 0 | Dense table cells |
| Caption | 12px | 650 | 1.35 | 0 | Labels, badges, metadata |
| Numeric | 14px | 650 | 1.35 | 0 | Financial values |

### Font Stack
- Primary: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif
- Mono: "SFMono-Regular", "Cascadia Code", "Menlo", monospace

### Rules
- Korean text may wrap naturally; table identifiers and tickers use `overflow-wrap: anywhere`.
- Numbers use tabular figures.
- No text below 12px.

## 4. Spacing & Layout

### Base Unit
All spacing derives from 4px.

| Token | Value | Usage |
|-------|-------|-------|
| --space-1 | 4px | Tight numeric groups |
| --space-2 | 8px | Inline controls |
| --space-3 | 12px | Table cell padding |
| --space-4 | 16px | Compact panel padding |
| --space-5 | 20px | Panel header spacing |
| --space-6 | 24px | Main gutters |
| --space-8 | 32px | Section separation |
| --space-10 | 40px | Page rhythm |

### Grid
- Max content width: 1680px.
- App shell: fixed left navigation at wide widths, scrolling main content.
- Product grid: two-column analysis area above a full-width table; the allocation and target panels use a visible width slider so users can adapt the split to their display, and collapse to one column on compact mobile widths.
- Breakpoints: compact 640px, wide 1024px, full 1280px.

### Rules
- Main content owns vertical scroll.
- Tables may scroll horizontally inside their own region; the page itself must not horizontally overflow.
- Repeated account groups use orange separators, not floating section cards.

## 5. Components

### App Shell
- **Structure**: sidebar navigation, top summary rail, scrollable main.
- **Variants**: desktop fixed sidebar, desktop collapsed icon rail, mobile top navigation.
- **Spacing**: --space-4 to --space-6.
- **States**: active, hover, focus, collapsed.
- **Accessibility**: `nav`, `main`, visible focus, icon-only collapsed buttons keep explicit accessible names.
- **Motion**: 120ms button feedback only; sidebar width state changes immediately.
- **Layout**: fixed-sidenav-shell; main is the scroll owner, and the collapsed sidebar preserves account navigation while giving more horizontal room to portfolio panels.

### Metric Tile
- **Structure**: label, numeric value, optional trend.
- **Variants**: neutral, gain, loss, warning.
- **Spacing**: --space-3 and --space-4.
- **States**: static.
- **Accessibility**: trend is text, not color-only.
- **Motion**: none.
- **Layout**: intrinsic grid.

### Allocation Donut
- **Structure**: asset allocation donut, allocation legend, and a risk distribution bar beneath the donut area.
- **Variants**: asset-class summary, risk summary, empty risk summary.
- **Spacing**: --space-3 to --space-6.
- **States**: static, no-holding empty state.
- **Accessibility**: the risk distribution has a labeled region and text legend so risk is not color-only.
- **Motion**: none.
- **Layout**: risk distribution sits below the portfolio pie chart and uses the same bounded panel width.

### Dense Data Table
- **Structure**: caption, sticky header, grouped body, numeric alignment.
- **Variants**: strategy targets, holdings, asset classes, sortable weight and valuation columns.
- **Spacing**: --space-2 and --space-3.
- **States**: editable, read-only, row focus, empty, sorted ascending, sorted descending.
- **Accessibility**: semantic table, `scope`, labeled inputs.
- **Motion**: focus ring only.
- **Layout**: horizontal reel inside bounded panel.

### Target Allocation Manager
- **Structure**: strategy table with an explicit add command; account-bound modal editor, searchable instrument-code and instrument-name dropdowns, read-only asset class, instrument risk badge, suitability select, percent input with `%` suffix, running account total, target table actions.
- **Variants**: all-portfolio read/edit view, account-specific add modal, edit modal, duplicate symbol blocked state, unregistered symbol blocked state.
- **Spacing**: --space-3 and --space-5.
- **States**: default, focus, disabled, read-only, editing, validation feedback.
- **Accessibility**: visible Korean labels for 계좌, 자산군, 위험도, 종목코드, 종목명, 적합성, 목표비율; risk is displayed as text, not color alone, and running total uses live text.
- **Motion**: 120ms control feedback only.
- **Layout**: the strategy panel is primarily a table; editing appears only in a centered modal so occasional edits do not consume the everyday dashboard view. On compact viewports, target allocation dialogs use a two-column form so the save action remains visible even when the target table is empty.

### Resizable Analysis Grid
- **Structure**: compact width control above the allocation and target panels; two bounded panels sharing one row.
- **Variants**: desktop adjustable split, compact stacked layout.
- **Spacing**: --space-3 above the grid and --space-6 between panels.
- **States**: range focus, hover, active drag.
- **Accessibility**: range input has an explicit Korean label for the allocation panel width.
- **Motion**: native range control only.
- **Layout**: target allocation receives the larger default width while the allocation panel remains readable; tables keep their own horizontal scroll.

### Editable Field
- **Structure**: visible label or table header, input/select, helper/error slot where needed.
- **Variants**: text, number, percent, select.
- **Spacing**: --space-2.
- **States**: default, hover, focus, disabled, invalid.
- **Accessibility**: no placeholder-as-label; label text remains available.
- **Motion**: 120ms border/background.
- **Layout**: cluster for inline controls.

### Rebalance Action
- **Structure**: ticker, amount, share count, action verb, account suitability.
- **Variants**: buy, sell, hold.
- **Spacing**: --space-3.
- **States**: hover, focus.
- **Accessibility**: action text includes buy/sell, not color alone.
- **Motion**: 120ms press feedback.
- **Layout**: cluster with wrapping.

### Holding Manager
- **Structure**: current holdings table with price refresh, FX refresh, add/edit/delete commands, cash-position editor, analysis-opinion column; account-bound modal editor, target-allocation-backed symbol and name search, read-only KRW/USD currency, current price, quantity, and average price inputs.
- **Variants**: all-portfolio read/edit view, account-specific add modal, edit modal, KRW/USD cash inputs, refreshing prices, refreshing FX rates, duplicate holding blocked state, target-missing blocked state.
- **Spacing**: --space-3 and --space-5.
- **States**: default, focus, disabled, editing, validation feedback.
- **Accessibility**: account, KRW cash, USD cash, symbol, name, currency, current price, quantity, average price, and analysis opinion use visible Korean labels; buy/sell/hold guidance remains text-based.
- **Motion**: 120ms control feedback only.
- **Layout**: adding holdings is account-specific; all-portfolio view can edit existing rows and account cash balances but adds new rows only after the user chooses an account view; current price and FX refresh actions are panel-scoped and keep status text below the panel heading.

### Market Detail Dialog
- **Structure**: centered modal opened from a clickable instrument name, period segmented control, price chart, risk/weight/return metric strip, analysis notes, and Naver/Google news search actions.
- **Variants**: loading chart, loaded chart, failed chart/news, holding-backed metrics, target-only metrics.
- **Spacing**: --space-3 to --space-6.
- **States**: default, hover, active, focus, selected period, close.
- **Accessibility**: dialog has modal semantics, close button has an accessible name, chart has a text label, news links are real anchors.
- **Motion**: 120ms control feedback; modal remains stable during async data loading.
- **Layout**: bounded scroll dialog with the chart and analysis visible above the news area; at compact widths the metric strip collapses into intrinsic columns.

### Account Manager
- **Structure**: separate metadata screen header, account rows, add command, icon-only edit/delete commands, modal account editor.
- **Variants**: add dialog, edit dialog, empty account.
- **Spacing**: --space-3 and --space-4.
- **States**: default, hover, active, focus, disabled, editing.
- **Accessibility**: every input has a visible label in the dialog; icon-only edit/delete buttons use explicit accessible names.
- **Motion**: 120ms press feedback.
- **Layout**: standalone metadata view; table-like account list with occasional editing handled in a centered modal. It is never embedded in the portfolio analysis/dashboard panel.

### Instrument Manager
- **Structure**: separate metadata screen header, instrument rows, add command, country/currency/category/risk badges, icon-only edit/delete commands, modal instrument editor.
- **Variants**: add dialog, edit dialog, duplicate-code blocked state, risk loading state, unavailable market-history state.
- **Spacing**: --space-3 and --space-4.
- **States**: default, hover, active, focus, disabled, editing, validation feedback.
- **Accessibility**: 종목명, 종목코드, 거래통화, 국가, 종류 all use visible labels in the dialog; risk is displayed as text, not color alone; icon-only edit/delete buttons use explicit accessible names.
- **Motion**: 120ms press feedback.
- **Layout**: standalone metadata view alongside account metadata; frequent scanning stays in the list and occasional editing opens in a centered viewport-level modal that is independent of the metadata list scroll length.

### Data Manager
- **Structure**: separate metadata screen with export, import, and reset actions plus a live status line.
- **Variants**: export completed to selected path, export fallback to browser downloads, export canceled, import completed, import failed, reset confirmed.
- **Spacing**: --space-3 to --space-5.
- **States**: default, hover, active, focus, hidden file input.
- **Accessibility**: import uses a labeled file input behind a visible button; reset asks for browser confirmation before replacing data.
- **Motion**: 120ms button feedback only.
- **Layout**: standalone metadata panel; actions use an intrinsic grid and never appear inside the portfolio dashboard panels.

### Authentication Gateway
- **Structure**: centered product identity, login/sign-up segmented control, email and password fields, primary submit command, live error status.
- **Variants**: loading, login, sign-up, submitting, validation error, server error.
- **Spacing**: --space-3 to --space-8.
- **States**: default, hover, focus, active, disabled, error.
- **Accessibility**: semantic form, visible labels, browser autocomplete, live status, and a heading that names the current mode.
- **Motion**: 120ms control feedback only.
- **Layout**: one bounded authentication panel on the app surface; compact widths keep a 16px viewport gutter.

### User Session Control
- **Structure**: signed-in email, database save status, logout icon and label.
- **Variants**: saved, saving, save failed, expanded sidebar, collapsed sidebar, mobile navigation.
- **Spacing**: --space-2 to --space-4.
- **States**: default, hover, focus, active, save error.
- **Accessibility**: email remains available as text or title, save state uses text, and logout keeps an explicit accessible name.
- **Motion**: 120ms command feedback only.
- **Layout**: anchored at the bottom of the desktop sidebar and rendered as a compact row on mobile.

## 6. Motion & Interaction

### Timing

| Type | Duration | Easing | Usage |
|------|----------|--------|-------|
| Micro | 120ms | ease-out | Button, row, field feedback |
| Standard | 220ms | ease-in-out | Tab or account selection |
| Emphasis | 360ms | cubic-bezier(0.16, 1, 0.3, 1) | Initial panel entrance |

### Rules
- Animate only transform and opacity.
- Respect `prefers-reduced-motion`.
- Every button and input has hover, active, and focus treatment.

## 7. Depth & Surface

### Strategy
Mixed: panels use subtle shadows plus crisp borders; dense tables use borders and tonal row fills.

| Level | Value | Usage |
|-------|-------|-------|
| Subtle | 0 1px 2px rgba(89, 74, 45, 0.06) | Toolbar and metric tiles |
| Default | 0 12px 32px rgba(89, 74, 45, 0.10) | Major panels |

## 8. Accessibility Constraints & Accepted Debt

### Constraints
- WCAG 2.2 AA target: 4.5:1 body contrast, 3:1 large text and non-text indicators.
- Full keyboard reachability for navigation, table fields, and actions.
- Korean labels must not clip at compact widths.
- Buy/sell state must be represented by visible words as well as color.
- Authentication errors and portfolio save failures must be announced with text, never color alone.

### Accepted Debt

| Item | Location | Why accepted | Owner / Exit |
|------|----------|--------------|--------------|
| Live market prices are seeded sample data | App data model | External brokerage/market API integration requires user-selected providers and credentials | Replace sample price adapter with authenticated provider integration |

## 9. UI versions (2026-11-27)

The approved contract is `ui_improve/handoff.html`; `index.html` is visual inspiration only.
v1 remains the default. Shared React instances, portfolio state, calculations, APIs and all
16 holding columns remain intact. No prototype calculation or cash-target policy is adopted.

Layout: retain the existing sidenav / metrics / adjustable analysis split / holdings sequence.
v2 uses neutral panels, a joined metric strip, restrained orange selection and local table
scrolling. Mobile navigation wraps and scrolls within its own region; all commands remain reachable.

Primary settings action: Apply. Priorities: selected version, scope of persistence, apply/cancel.
Required: v1/v2 radios, Apply, Cancel, close, Escape, focus restoration, persistence failure feedback.
Left out: prototype tabs, sample values, decorative labels, duplicated calculation/state layers.
Component source: existing AppShellNav, panels, commands, forms and tables; settings uses native dialog.

v2 tokens override existing roles only beneath `[data-ui-version="v2"]`:
app #F6F7F9, panel #FFFFFF, subtle #F2F4F7, warm selection #FFF2E7,
primary #242424, secondary/muted #5F6875, border #D9DEE5, control border #7B8592,
orange #FF9416, dark orange #994700, strong orange #783700,
buy/gain #A91D63, sell/loss #17658C, good #216A49, warning #875000.
Body/input 16px, table 14px, caption 12px, heading 28px, metric 28–32px;
8px radii, existing 4px spacing scale, panels without shadows. Touch targets 44px.
Only the existing light theme is supported. Native modal backdrop uses rgba(36,36,36,.42).

Persistence: browser-local `rebalance-advisor.uiVersion` (`v1`/`v2`), shared across logins,
no cross-tab sync, no portfolio API write. Invalid/missing/unreadable values fall back to v1.
Failure to persist keeps the in-memory choice and displays a warning. Login remains v1-styled.

Verification ledger:
- G1: settings absent → native dialog, persistence and keyboard regression checks.
- G2: v2 absent → scoped tokens and responsive screenshots.
- G3: switching must preserve state → table identity, values, sorting, frozen columns and save-count checks.

Verification outcome: G1/G2/G3 passed the browser scenarios in
`.qa/ui-versions/results.json`; before/after and settings screenshots are in that folder.
`pnpm test` passes 71 cases and `pnpm build` succeeds. The independent review's
storage-denied startup finding was fixed in optional cache access, with malformed
legacy JSON validation retained. Accessibility verification scope and limitations are
recorded in `.qa/ui-versions/REPORT.md`; no full WCAG certification is claimed.

## 10. Reference-led v2 revision (2026-11-27)

User explicitly superseded the handoff's same-layout constraint: v2 should now resemble
`ui_improve/index.html`. v1 remains unchanged. The screenshot at
`.qa/v2-reference/reference-1440.png` is the geometry reference; figures are real app data.

Layout: 232px sidenav, 64px utility rail, 40px content gutters; four joined metrics;
three tabs; overview main table + 288px allocation/check rail with a 24px gap.
At <=1100px the rail moves below the table; <=760px navigation is expandable and review
rows become labelled cards. Detailed 16-column holdings remain horizontally scrollable.

Primary action: target allocation editing. Information priorities: total valuation,
adjustment list by drift, current versus target allocation. Required content: account
selector, saved state, FX/price status, all existing management actions, all 16 holdings
columns, opinion details, original charts and adjustable analysis panels, edit/search,
refresh, backup and authentication. Existing components stay mounted when tabs/versions
change; presentation wrappers control visibility. No duplicate business state or API.

Visual tokens follow index.html: #F7F8FA app, #FFFFFF panel, #222B36 text, #68717D muted,
#E4E7EB border, #FFF2E7 selection, 12px panel corners; accessible darker orange #A84C0B
for primary actions and #D86614 for accent bars. Existing buy/pink and sell/blue meanings
stay explicit in words. Reference green is used for positive summary results only.
4px spacing scale, 12/14/16/19/28px text; 28–36px metrics, 180ms feedback.

No demo labels, fake prices, ±2pp threshold, rounding changes or residual cash targets.
Target bars are account-value-weighted original target percentages; unset cash target
is explicitly “미설정”. All financial calculations still use the original shared module.

Reference revision verification: 74 unit/server cases pass; the built app on :4173
passes the reference UI and existing version-switch regression scripts. Mobile focus
on navigation open and v1→v2 application was corrected following independent review.
See `.qa/v2-reference/REPORT.md` and current screenshot sets for the visual comparison
and accessibility scope. v1 styles and financial calculation modules remain unchanged.

### v2 target-setting return flow

Layout: tabs are siblings of the header and panels inside app-content, so their sticky
container spans the entire portfolio page rather than ending at the header boundary.
The opaque navigation bar stays at the scroll owner's top (desktop main-content,
mobile document), below existing modal layers. On mobile the return action occupies a
second row. v1 has neither the visible bar nor the return action.

The most recent non-target tab is remembered. All target-entry actions share navigation;
repeated target entry and account changes do not overwrite the return destination.
Return keeps the currently selected account and existing mounted table/editor state,
scrolls to the navigation's natural anchor and focuses the selected tab. Explicit tabs
remain available regardless of the remembered destination.

Regression: scripts/v2-navigation-qa.mjs covers holdings → targets → other account →
return, review → targets → repeated entry → return, frozen state/component preservation,
sticky tab/return visibility at the bottom of the page, and focus at 1440/390/320px.

### v2 target editor

Layout: preserve adjustable analysis split and chart; the strategy panel uses a
responsive asset list (name/account/code and metadata, target percentage, edit/delete).
The existing main/document scroll owner and sticky return navigation remain unchanged.
Primary action: add a target in the selected account; each row offers edit and delete.
Priorities: account target totals, individual target weights, asset metadata.
Required: all v1 columns, sort, add/search/edit/delete, detail links and validation.
V1 retains its table. Both presentations use the same state, callbacks and dialog.
V2 dialog emphasizes the percentage input and live total. No auto cash allocation or
new allocation constraint is introduced. Unassigned/overallocated values are informational.
Verification: 74 tests and build pass; reference regression covers 13 widths; dedicated
v2-targets browser check saves 17.5% and verifies v1 sees it at 1440/390/320 using mocked
APIs. Screenshots in .qa/v2-targets. This is not a full accessibility certification.
