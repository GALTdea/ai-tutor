# 08 — Visual Audit Log & Findings Ledger

> Browser-verified UX/UI audit runs, pass/fail matrices, and prioritized findings (`AUD-xxx`). Multi-file or deferred pedagogical/architectural issues are promoted to [06-issue-log.md](./06-issue-log.md).

---

## Run 1: Slice 1 & Slice 2 — Student Flow + Stage 0 Theater

### Run Metadata
- **Date:** `2026-12-10`
- **Commit:** `8d3f373`
- **Server Mode:** Production build (`npm run build && npx next start -p 3100`) with `HOUSEHOLD_PASSCODE` enabled
- **Browser Context:** Isolated Chrome DevTools context (`audit-localhost-3100`, unauthenticated cookies/storage)
- **Viewports Tested:** Desktop (`1440×900`), iPad Landscape (`1024×768`), iPad Portrait (`768×1024`)
- **Routes & Modules Covered:** `/unlock`, `/`, `/home`, `/studio?track=number-sense&module=nb-00-number-sense-superpower` (Stage 0 `THEATER_BUNDLE`), `/studio?track=fraction-foundations-sprint&module=oranges` (intended Stage 0 `AI_STORYBOARD`, observed Stage 1 `RADIAL_SORTING_TABLE`)
- **Evidence:** Browser session recording (`recording.mp4` in conversation artifacts) + direct HTTP `Range` check against `localhost:3100` *(Note: `docs/audit-screenshots/` is gitignored; no PNG files were persisted on disk during this run).*

### Pass/Fail Verification Matrix

Legend: `[x] Pass` · `[!] Minor` · `[ ] Fail / Blocked` · `[—] Deferred (Slice 3/4)`

| Audit Area | Desktop (`1440×900`) | iPad Landscape (`1024×768`) | iPad Portrait (`768×1024`) | Notes |
|---|---|---|---|---|
| **Slice 1:** `/unlock` → `/` → `/home` → `/studio` → `/home` | `[!] Minor` | `[!] Minor` | `[!] Minor` | Core auth redirect, unlock (`auditpass2026`), lobby, dashboard, studio launch, and return flow all pass; minor `<44px` icon targets (`AUD-003`), `/favicon.ico` 404 (`AUD-005`), and hydration/spacing polish (`AUD-006`, `AUD-007`). |
| **Slice 2A:** Stage 0 `MediaTheaterScene` (`nb-00-number-sense-superpower`) | `[x] Pass` | `[ ] Fail` | `[x] Pass` | Above-the-fold fit, 70/30 vs. stacked breakpoints, Pause & Predict checkpoint, and Read-Along captions pass; `1024×768` fails due to `TutorDock` Read-Along input right-edge overflow (`AUD-002`). |
| **Slice 2B:** Stage 0 `ConceptStoryboardScene` (`oranges`) | `[ ] Blocked` | `[ ] Blocked` | `[ ] Blocked` | `oranges.tutor.json` (and all published fraction modules) defines Stages 1–3 only (`AUD-001`). Bonus check of `oranges` Stage 1 (`RADIAL_SORTING_TABLE`) fits on `1440×900`, scrolls slightly on `1024×768`, and stacks below fold on `768×1024`. |
| **Slice 3:** Remaining 6 Primitives, Key 2 Modes & `VideoPeekPip` | `[—] Deferred` | `[—] Deferred` | `[—] Deferred` | Planned for Slice 3 audit. |
| **Slice 4:** `AdminPinDialog`, `/admin/*` & `?playtest=1` | `[—] Deferred` | `[—] Deferred` | `[—] Deferred` | Planned for Slice 4 audit. |
| **Cross-Cutting:** Silent-on-Mount & HTTP `206` Range (`lesson.mp4`) | `[x] Pass` | `[x] Pass` | `[x] Pass` | `0` `/api/tutor` or `/api/voice` calls on mount across all routes; `curl -sI -r 0-1023 .../lesson.mp4` returned `HTTP/1.1 206 Partial Content` (`Content-Range: bytes 0-1023/4800215`, `Accept-Ranges: bytes`), and browser Network log recorded `206` on initial load. |

---

### Prioritized Findings Ledger

| ID | Severity | Viewport & Route | Symptom & Observed Evidence | Fix Status |
|---|---|---|---|---|
| **AUD-001** | **P0** *(Audit Scope Gap)* | All · `/studio?track=fraction-foundations-sprint&module=oranges` | `oranges.tutor.json` (and all published modules in `public/content/modules/` except `nb-00-number-sense-superpower`) has no `introLesson` (`AI_STORYBOARD`). Navigating with or without `&stage=0` opens Stage 1 (`1 Sorting \| 2 \| 3`), blocking Slice 2B verification of `ConceptStoryboardScene`. | **Open** — Test Slice 2B via a temporary `AI_STORYBOARD` fixture in `?playtest=1` (or verify whether `AI_STORYBOARD` modules should be added to catalog). |
| **AUD-002** | **P1** | `1024×768` · `/studio` Stage 0 (`nb-00`, Read-Along / `Ask Coach` active) | In the 30% right-rail `TutorDock`, toggling `Voice Silenced` / `Ask Coach` renders `[input] [Send] [Dictate Mic]` (`src/components/TutorDock.tsx#L372-L417`). Because `<input>` has `flex-1` without `min-w-0` and `Send` is visible at `sm:`, the row overflows the right edge of the `TutorDock` card and pushes the `44×44px` Mic button to the viewport edge. | **Open** — Needs `min-w-0` on `<input>` (and responsive `Send` compaction at `lg:`). |
| **AUD-003** | **P2** | All · `/unlock`, `/home`, `/studio` | Measured `Show passcode` toggle on `/unlock` (`1440×900`) at **`36×36px`** (`h-9 w-9` in `src/app/unlock/page.tsx#L131`), below the `44×44px` touch target floor. Compact header gear and `Skip` / small pills on `/home` & `/studio` also fall under `44px` on touch viewports. | **Open** |
| **AUD-004** | **P2** | All · `/studio` `Step (1/N)` header popover | Pressing `Escape` does not close the open Step popover, and its backdrop overlay blocks re-clicking the trigger button to toggle it closed (clicking a step item closes it). Long module title truncates inside popover (`"Friendly Tens: Mental Math Superpo..."`). | **Open** |
| **AUD-005** | **P2** | All · Global (`/favicon.ico`) | `GET /favicon.ico` returns `404 (Not Found)`, logging a console error (`Failed to load resource: the server responded with a status of 404`) on initial load. | **Open** |
| **AUD-006** | **P2** | All · `/unlock` | Console logs `[DOM] Password forms should have (optionally hidden) username fields for accessibility`. In a fresh browser context prior to reload, Chrome autofill populated 4 dots and displayed `"Incorrect household passcode."` before user input. Also, clicking `Unlock Studio` immediately after programmatic `fill` on touch emulation did not submit whereas pressing `Enter` did. | **Open** |
| **AUD-007** | **P2** | `1024×768`, All · `/home` | Brief flash of `"No Learning Tracks assigned to Gianna yet."` during hydration/emulation reload before profile/catalog hydration settles. In Trophies summary pills, emoji sits flush against digits (`🏆0 Tracks`, `✅0 Modules`, `⭐0 Stages`). | **Open** |
| **AUD-008** | **P2** | `1440×900`, All · `/studio` & `oranges` Stage 1 | Top-left Track back link truncates with ellipsis at `1440px` (`Number Sense Superpo...`, `Fraction Foundations Sp...`). In `oranges` Stage 1, instruction copy has a minor typo: `"Tap a orange slice"` (should be `"an"`). | **Open** |
