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
| **Slice 1:** `/unlock` → `/` → `/home` → `/studio` → `/home` | `[x] Pass` | `[x] Pass` | `[x] Pass` | Initial run flagged `AUD-003`, `AUD-005`–`AUD-007`; all verified resolved on `2026-12-10` production re-check. |
| **Slice 2A:** Stage 0 `MediaTheaterScene` (`nb-00-number-sense-superpower`) | `[x] Pass` | `[x] Pass` | `[x] Pass` | Initial `1024×768` fail (`AUD-002`) fixed & verified on `2026-12-10` (Read-Along / `Ask Coach` stays inside `TutorDock`, above-the-fold fit intact with `44px` header buttons). |
| **Slice 2B:** Stage 0 `ConceptStoryboardScene` (`oranges`) | `[ ] Blocked` | `[ ] Blocked` | `[ ] Blocked` | `oranges.tutor.json` (and all published fraction modules) defines Stages 1–3 only (`AUD-001`). Bonus check of `oranges` Stage 1 (`RADIAL_SORTING_TABLE`) fits on `1440×900`, scrolls slightly on `1024×768`, and stacks below fold on `768×1024`. |
| **Slice 3:** Remaining 6 Primitives, Key 2 Modes & `VideoPeekPip` | `[x] Pass` | `[x] Pass` | `[x] Pass` | `AUD-009` (`768×1024`), `AUD-012` (`1024×768`), `AUD-015` (`1024×768`), and P2s (`AUD-013`, `AUD-014`, `AUD-016`, `AUD-017`) resolved & verified in **Run 3** (`2026-12-15`). |
| **Slice 4:** `AdminPinDialog`, `/admin/*` & `?playtest=1` | `[x] Pass` | `[x] Pass` | `[x] Pass` | Covered in **Run 2** (`2026-12-10`) & **Run 3** (`2026-12-15`, `AUD-017` resolved). |
| **Cross-Cutting:** Silent-on-Mount & HTTP `206` Range (`lesson.mp4`) | `[x] Pass` | `[x] Pass` | `[x] Pass` | `0` `/api/tutor` or `/api/voice` calls on mount across all routes; `curl -sI -r 0-1023 .../lesson.mp4` returned `HTTP/1.1 206 Partial Content` (`Content-Range: bytes 0-1023/4800215`, `Accept-Ranges: bytes`), and browser Network log recorded `206` on initial load. |

---

### Prioritized Findings Ledger

| ID | Severity | Viewport & Route | Symptom & Observed Evidence | Fix Status |
|---|---|---|---|---|
| **AUD-001** | **P0** *(Audit Scope Gap)* | All · `/studio?track=fraction-foundations-sprint&module=oranges` | `oranges.tutor.json` (and all published modules in `public/content/modules/` except `nb-00-number-sense-superpower`) has no `introLesson` (`AI_STORYBOARD`). Navigating with or without `&stage=0` opens Stage 1 (`1 Sorting \| 2 \| 3`), blocking Slice 2B verification of `ConceptStoryboardScene`. | **Closed for Coverage (2026-12-10)** — Verified `ConceptStoryboardScene` (`AI_STORYBOARD`) in Run 2 via `?playtest=1` fixture (published fraction modules intentionally start at Stage 1). |
| **AUD-002** | **P1** | `1024×768` · `/studio` Stage 0 (`nb-00`, Read-Along / `Ask Coach` active) | In the 30% right-rail `TutorDock`, toggling `Voice Silenced` / `Ask Coach` renders `[input] [Send] [Dictate Mic]` (`src/components/TutorDock.tsx#L372-L417`). Because `<input>` has `flex-1` without `min-w-0` and `Send` is visible at `sm:`, the row overflows the right edge of the `TutorDock` card and pushes the `44×44px` Mic button to the viewport edge. | **Resolved (2026-12-10)** — Added `min-w-0` to `<form>` & `<input>` and `hidden xl:inline` on `"Send"` label; verified clean containment at `1024×768` & `1440×900` in Chrome. |
| **AUD-003** | **P2** | All · `/unlock`, `/home`, `/studio` | Measured `Show passcode` toggle on `/unlock` (`1440×900`) at **`36×36px`** (`h-9 w-9` in `src/app/unlock/page.tsx#L131`), below the `44×44px` touch target floor. Compact header gear and `Skip` / small pills on `/home` & `/studio` also fall under `44px` on touch viewports. | **Resolved (2026-12-10)** — Bumped `Show passcode`, `AdminMenuPopover` gear, `/home` & `/studio` header buttons, and `TutorDock` action controls to `44px` (`h-11`/`min-h-[44px]`); verified in Chrome without breaking `1024×768` above-the-fold fit. |
| **AUD-004** | **P2** | All · `/studio` `Step (1/N)` header popover | Pressing `Escape` does not close the open Step popover, and its backdrop overlay blocks re-clicking the trigger button to toggle it closed (clicking a step item closes it). Long module title truncates inside popover (`"Friendly Tens: Mental Math Superpo..."`). | **Resolved (2026-12-10)** — Added `Escape` key handler, raised active trigger button (`z-40`) above backdrop, and enabled `line-clamp-2` wrapping; verified in Chrome. |
| **AUD-005** | **P2** | All · Global (`/favicon.ico`) | `GET /favicon.ico` returns `404 (Not Found)`, logging a console error (`Failed to load resource: the server responded with a status of 404`) on initial load. | **Resolved (2026-12-10)** — Added `src/app/icon.svg`; verified zero 404 console errors on fresh `/unlock` load. |
| **AUD-006** | **P2** | All · `/unlock` | Console logs `[DOM] Password forms should have (optionally hidden) username fields for accessibility`. In a fresh browser context prior to reload, Chrome autofill populated 4 dots and displayed `"Incorrect household passcode."` before user input. Also, clicking `Unlock Studio` immediately after programmatic `fill` on touch emulation did not submit whereas pressing `Enter` did. | **Resolved (2026-12-10)** — Added `sr-only` read-only username field and `autoComplete="off"`; verified zero DOM warnings on `/unlock`. |
| **AUD-007** | **P2** | `1024×768`, All · `/home` | Brief flash of `"No Learning Tracks assigned to Gianna yet."` during hydration/emulation reload before profile/catalog hydration settles. In Trophies summary pills, emoji sits flush against digits (`🏆0 Tracks`, `✅0 Modules`, `⭐0 Stages`). | **Resolved (2026-12-10)** — Gated `/home` loading state on `!isHydrated \|\| !catalogIndex` and separated trophy emoji/text spans with `gap-1.5`; verified zero empty-state flash & spaced pills in Chrome. |
| **AUD-008** | **P2** | `1440×900`, All · `/studio` & `oranges` Stage 1 | Top-left Track back link truncates with ellipsis at `1440px` (`Number Sense Superpo...`, `Fraction Foundations Sp...`). In `oranges` Stage 1, instruction copy has a minor typo: `"Tap a orange slice"` (should be `"an"`). | **Resolved (2026-12-10)** — Widened back-link max width (`xl:max-w-[230px]`) and added `a`/`an` vowel check in `FractionSortingPlate.tsx`; verified in Chrome. |

---

## Run 2: Slice 3 & Slice 4 — All Remaining Primitives, Key 2, `VideoPeekPip` & `/admin/*`

### Run Metadata
- **Date:** `2026-12-10`
- **Commit:** `8d3f373` *(plus verified `AUD-002`–`AUD-008` fixes)*
- **Server Mode:** Production build (`npm run build && npx next start -p 3100`) with `HOUSEHOLD_PASSCODE` enabled
- **Viewports Tested:** Desktop (`1440×900`), iPad Landscape (`1024×768`), iPad Portrait (`768×1024`)
- **Routes & Modules Covered:** `/studio` (`nb-00-number-sense-superpower` Stages 1–3, `bars` Stages 1/3/4, temporary `audit-slice3-fixture` via `?playtest=1` covering `AI_STORYBOARD`, `NODE_TREE_BUILDER`, `HOTSPOT_CANVAS`), `AdminPinDialog`, `/admin/{learners,tracks,modules,sessions,guide}`, and `"Open as Gianna"` re-lock flow
- **Console & Network Health:** `0` console errors; `0` failed network requests across `99` requests (`200`, `206`, `304`, `307`).
- **Evidence:** Browser session recording (`recording.mp4` in conversation artifacts).

### Pass/Fail Verification Matrix (Run 2)

| Surface / Flow | Desktop (`1440×900`) | iPad Landscape (`1024×768`) | iPad Portrait (`768×1024`) | Notes |
|---|---|---|---|---|
| `BUCKET_CLASSIFIER` (`nb-00` Stage 1) | `[x] Pass` | `[x] Pass` | `[x] Pass` | Tap-to-select & tap-to-bucket sorting works cleanly; `AUD-016` placeholder truncation only. |
| `VideoPeekPip` (`▶ Peek at 0:29`) | `[x] Pass` | `[x] Pass` | `[!] Deferred` | Clear at `1440×900` & `1024×768`; `768×1024` overlap (`AUD-009`) deferred to Post-MVP iPad UX/UI Polish. |
| Key 2 `SHORT_INPUT` + `fluencyReps` | `[x] Pass` | `[—]` | `[—]` | `3` (`47 + ? = 50`) → `2` (`38 + ? = 40`) → Stage 2 transition works smoothly (`AUD-016` deferred). |
| `SEQUENCE_TRACK` (`nb-00` Stage 2 `NUMBER_LINE`) | `[x] Pass` | `[—]` | `[—]` | `AUD-010` resolved & verified at `1440×900` (both left tick `30` and right tick `90` stay inside card bounds). |
| `BOSS_ERROR_WHITEBOARD` (`nb-00` Stg 3 & `bars` Stg 4) | `[x] Pass` | `[!] Deferred` | `[x] Pass` | `AUD-011` resolved & verified at `1440×900` (`ERROR` & `FIXED ✓` stamps clear of `= 65` & `2/9`). `AUD-012` (`1024×768` `MULTIPLE_CHOICE`) deferred to Post-MVP. |
| `FRACTION_BAR_SLICER` (`bars` Stg 1 & Stg 3) | `[x] Pass` | `[x] Pass` | `[x] Pass` | Both `JiuJitsuScene` & `WaterBowlScene` pass cleanly across all 3 viewports. |
| `ConceptStoryboardScene` (`AI_STORYBOARD` playtest) | `[x] Pass` | `[x] Pass` | `[x] Pass` | Above-the-fold fit, beat scrubbing, `COMPARE_CARDS` & `FRACTION_SLICE_DEMO` pass (`AUD-014` minor `NUMBER_LINE_DEMO` hop arc). |
| `NODE_TREE_BUILDER` (`Factor 24` playtest) | `[!] Minor` | `[!] Minor` | `[!] Minor` | Tree splitting works smoothly; asymmetric horizontal connector line stops short of `6` (`AUD-013`). |
| `HOTSPOT_CANVAS` (`plant-cell` playtest) | `[x] Pass` | `[!] Minor` | `[x] Pass` | Diagram scales & pins align cleanly; label chips sit just below `768px` fold at `1024×768` (`AUD-015`). |
| `AdminPinDialog` + `/admin/*` (5 routes) + `"Open as [Child]"` | `[x] Pass` | `[x] Pass` | `[x] Pass` | Wrong PIN `0000` error, valid PIN `1234`, all 5 routes, draft import/delete, `?playtest=1`, and PIN re-lock all pass (`AUD-017`). |

### Run 2 Findings Ledger (`AUD-009`–`AUD-017`)

| ID | Severity | Viewport & Route | Symptom & Observed Evidence | Fix Status |
|---|---|---|---|---|
| **AUD-009** | **P1** | `768×1024` · `/studio` (`nb-00` Stage 1 + `VideoPeekPip`) | Opening `▶ Peek at 0:29` mounts fixed bottom-right `VideoPeekPip` directly over the stacked `TutorDock`, obscuring the right side of Coach Mia's hint text, covering `Send` and `Mic`, and partially covering `Skip`. | **Resolved (2026-12-15, Run 3)** — Anchored `VideoPeekPip` at `top-20 right-4` below `lg:` (`lg:top-auto lg:bottom-28`) in `VideoPeekPip.tsx`; verified zero overlap at `768×1024` in Chrome. |
| **AUD-010** | **P1** | All (`1440×900`, `1024×768`, `768×1024`) · `/studio` (`nb-00` Stage 2 `SEQUENCE_TRACK`) | Initial chips (`⭐ 49 + 1`, `🦘 38 + 27`, `⚡ 68 + 12`) centered over leftmost tick `30` protrude outside the left card border at `1440×900` and clip off the left viewport edge at `1024×768` & `768×1024`. | **Resolved (2026-12-10)** — Edge-clamped pin container (`left-1/2` for `pct <= 18`, `right-1/2` for `pct >= 82`) in `SequenceTrackScene.tsx`; verified at `1440×900` on both tick `30` and tick `90`. |
| **AUD-011** | **P1** | All (`1440×900`, `1024×768`, `768×1024`) · `BOSS_ERROR_WHITEBOARD` (`nb-00` Stg 3 & `bars` Stg 4) | The tilted red `"ERROR"` stamp overlaps `= 65` on `38 + 25 = 40 + 25 = 65` and overlaps numerator `2` of `2/9` on `1/3 + 1/6 = 2/9`, obscuring the buggy number students need to inspect. | **Resolved (2026-12-10)** — Moved `ERROR` / `FIXED ✓` stamps to outer whiteboard card top-right corner with `pt-9 md:pt-10` clearance in `MathBotScene.tsx`; verified at `1440×900` on `nb-00` Stage 3 & `bars` Stage 4. |
| **AUD-012** | **P2** | `1440×900`, `1024×768` · `/studio` (`nb-00` Stage 3 `TutorDock`) | `MULTIPLE_CHOICE` A/B/C pills use a 2-column grid inside the ~340px right-rail `TutorDock`, wrapping text into 6–9 lines per option and pushing the text input + `Check My Work` / `Help / Hint` below the `768px` fold at `1024×768`. | **Resolved (2026-12-15, Run 3)** — Switched grid to `grid-cols-1 sm:grid-cols-2 lg:grid-cols-1` in `TutorDock.tsx`; verified above-the-fold fit at `1024×768` & `1440×900` and 2-col layout at `768×1024`. |
| **AUD-013** | **P2** | All · `NODE_TREE_BUILDER` (`Factor 24` after `24 → 4 × 6`, `4 → 2 × 2`) | Asymmetric subtree widths cause the horizontal green connector bar under `24` to stop short of the vertical tick above `6`. | **Resolved (2026-12-15, Run 3)** — Replaced `left-1/4 right-1/4` bar with child-anchored half-bars (`left-1/2 right-0` / `left-0 right-1/2`) in `NodeTreeBuilderScene.tsx`; verified aligned connector in Chrome. |
| **AUD-014** | **P2** | All · `ConceptStoryboardScene` (`NUMBER_LINE_DEMO`) | Empty vertical space appears above the number line without the `+1/2` hop arc/pill rendered, and `markers` (`0`, `1/2`, `1`) duplicate the tick labels directly underneath. | **Resolved (2026-12-15, Run 3)** — Added faint pre-play hop guide arc + pill and suppressed duplicate tick text below matching markers in `ConceptStoryboardScene.tsx`; verified in Chrome. |
| **AUD-015** | **P2** | `1024×768` · `HOTSPOT_CANVAS` (`plant-cell`) | Diagram height pushes `LABEL CHIPS (2 REMAINING)` slightly below the `768px` fold, requiring vertical scroll. | **Resolved (2026-12-15, Run 3)** — Constrained diagram width at `lg:` (`lg:max-w-[440px] xl:max-w-[560px]`) in `HotspotCanvasScene.tsx`; verified both diagram and chip tray fit above `768px` fold at `1024×768`. |
| **AUD-016** | **P2** | `1440×900`, `1024×768` · `TutorDock` | Input placeholder `"Type your answer or ask “why?”"` clips to `"Type your answe"` / `"Type your answer or as"`. In `fluencyReps`, the Quick Check question renders twice (main speech bubble + `QUICK CHECK 1 OF 1` sub-card). | **Resolved (2026-12-15, Run 3)** — Shortened fallback placeholders (`"Ask or answer…"`) and suppressed duplicate `fluencyProgress.prompt` when matching `speech` in `TutorDock.tsx` (also fixed `<motion.ellipse>` `ry={2}` initial SVG attribute); verified zero clipping & `0` console errors. |
| **AUD-017** | **P2** | All · `/studio?...&playtest=1` | `"← Back to Modules"` appears twice (in the yellow `Draft Playtest Mode` banner and in the top studio nav bar). | **Resolved (2026-12-15, Run 3)** — Removed duplicate link from the `Draft Playtest Mode` banner in `src/app/studio/page.tsx`; verified single `"Back to Modules"` link in Chrome. |

---

## Run 3: iPad Layout Polish & `100dvh` Verification (`AUD-009`, `AUD-012`–`AUD-017`)

- **Date:** `2026-12-15`
- **Server Mode:** Production build (`npm run build && npx next start -p 3100`)
- **Viewports Tested:** Desktop (`1440×900`), iPad Landscape (`1024×768`), iPad Portrait (`768×1024`)
- **Result:** All 7 remaining findings (`AUD-009`, `AUD-012`–`AUD-017`) + `0` horizontal overflow + `0` `/api/*` calls on Stage 0 mount + `0` console errors (including fixing `TutorAvatar` `<motion.ellipse>` missing initial `ry`) verified passing in Chrome. Physical iPad Safari sign-off (`ISSUE-004`) remains the final hardware check after Vercel deploy.
