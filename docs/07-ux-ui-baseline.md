# 07 — UX/UI Baseline Spec (Living Contract)

> **Purpose:** Single source of truth for route flows, viewport/breakpoint contracts, interaction invariants, and per-component visual verification status. Schema, referee, and API contracts remain owned by [02-architecture-and-spec.md](./02-architecture-and-spec.md); multi-file/deferred bugs are tracked in [06-issue-log.md](./06-issue-log.md); run-by-run browser check results live in [08-visual-audit-log.md](./08-visual-audit-log.md).

---

## 1. Route & Role Flow Map

```mermaid
flowchart TD
    Req["Any App Route (except /unlock, /api/auth/unlock, /content/*)"] --> Gate{"HOUSEHOLD_PASSCODE enabled & unauthorized?"}
    Gate -- Yes (API) --> Api401["401 HOUSEHOLD_LOCKED"]
    Gate -- Yes (Page) --> Unlock["/unlock (Enter Family Passcode)"]
    Unlock -- Valid Passcode --> Lobby
    Gate -- No / Authorized --> Lobby["/ (Household Lobby: Who's Learning Today?)"]

    Lobby -- Select Child Profile --> Home["/home (Kid Home Dashboard)"]
    TracksRedir["/tracks (Legacy Alias)"] --> Home
    Home -- Start / Continue Module --> Studio["/studio (Active Learning Studio)"]
    Studio -- Back Link / Completion --> Home

    Lobby -- Parent Console PIN --> PinGate["AdminPinDialog (4-digit PIN)"]
    Home -- Gear Menu / Admin Action --> PinGate
    PinGate -- Verified --> Admin["/admin/* (learners, tracks, modules, sessions, guide)"]
    Admin -- Launch Draft --> Playtest["/studio?module=id&playtest=1 (Read-only Sandbox)"]
    Playtest -- Back to Modules --> Admin
    Admin -- Open as Child (Clears PIN & Admin Mode) --> Home
```

---

## 2. Viewport & Breakpoint Contracts

Target audit viewports:
- **Desktop:** `1440×900`
- **iPad Landscape:** `1024×768` *(also target `1180×820`)*
- **iPad Portrait:** `768×1024` *(also target `820×1180`)*

Observed layout contracts:
1. **`lg:` (`1024px`) Studio Split vs. Stack:**
   - At `>= 1024px` (`1440×900` and `1024×768`), `/studio` renders a 2-column split (`~70%` primary stage canvas + `~30%` right-rail `TutorDock`).
   - Below `1024px` (`768×1024`), `TutorDock` stacks cleanly below the stage canvas with zero horizontal page overflow (`scrollWidth === innerWidth`).
2. **Adaptive Slim Studio Header:**
   - At `1440×900` and `1024×768`, the header stays single-row (collapsing `Sound On` to icon-only at `1024px`).
   - At `768×1024`, header controls wrap cleanly onto two rows without clipping or overlap.
3. **Stage 0 Focus Mode Above-the-Fold Fit (`MediaTheaterScene`):**
   - At `1440×900` and `1024×768`, the slim header, Stage 0 banner (`STAGE 0 · CONCEPT THEATER`), segmented beat progress bar, speed/replay bar, 16:9 `<video>` player, active beat caption, and bottom transport bar (`Prev`, `10s`, `Play/Pause`, `Next Beat`, `Start Practice →`) must fit within the viewport height without vertical clipping.
4. **Physical iPad Safari Verification Caveat:**
   - App shells (`/`, `/home`, `/studio`, `/unlock`, `/admin/layout`) currently use `min-h-screen` (`100vh`). Chrome DevTools emulation validates breakpoint math and overflow, while physical iPad Safari testing is still required before closing `ISSUE-004` to validate dynamic Safari address-bar height (`100vh` vs `100dvh`), iOS gesture audio/video unlock, and real touch/Apple Pencil events.

---

## 3. Interactive & State Invariants

1. **Silent-on-Mount:**
   - Zero `/api/voice` or `/api/tutor` network requests may fire on initial mount of `/unlock`, `/`, `/home`, or `/studio` prior to an explicit user gesture.
2. **HTTP `206 Partial Content` on `/content/*`:**
   - Static catalog JSON, printable PDFs, and Stage 0 `.mp4` bundles under `/content/` are excluded from household passcode middleware (`src/middleware.ts`) and must serve `206 Partial Content` with `Accept-Ranges: bytes` when requested with `Range` headers.
3. **Touch-First Ergonomics:**
   - All primary interactive buttons, pills, inputs, and manipulative targets must be at least `44×44px` (`min-h-[44px]` / `44px` hit box) with `touch-manipulation`, and all board activities must work via tap-to-select / tap-to-place without requiring HTML5 drag-and-drop. *(Open violation: `AUD-003`)*
4. **Dock Modes & Overlay Stability:**
   - Transitions in `TutorDock` (`OPEN_SOCRATIC`, `MULTIPLE_CHOICE`, `SHORT_INPUT`, `Voice Silenced` Read-Along / `Ask Coach` inline input) must stay contained inside the right-rail card width without right-edge overflow or abrupt layout jumps. *(Open violation: `AUD-002` at `1024×768`)*
   - Floating `VideoPeekPip` must not obscure `Check My Work` or active board drop/tap zones.
5. **Playtest & Child Isolation:**
   - Launching `?playtest=1` from `/admin/modules` must not mutate `profileStore` or `sessionLogStore`; `"Open as [Child]"` from `/admin/learners` must re-lock the Admin PIN and disable Admin Mode before routing to `/home`.

---

## 4. Component Visual Status Matrix

> Status legend: `Verified` (inspected in browser across target viewports with no blocking issues), `Needs Polish` (inspected with open `AUD-xxx` defects), `Blocked` (could not inspect due to missing published fixture/content), `Unverified` (not yet inspected in browser; scheduled for Slice 3 / Slice 4).

| Surface / Component | Desktop (`1440×900`) | iPad Landscape (`1024×768`) | iPad Portrait (`768×1024`) | Status | Notes / Linked Findings |
|---|---|---|---|---|---|
| `/unlock` (Household Gate) | Inspected | — | Inspected | **Needs Polish** | Centered (`448×479` card, 0 overflow); `Show passcode` is `36×36px` (`AUD-003`), DOM/autofill polish (`AUD-006`). |
| `/` (Household Lobby) | Inspected | Inspected | Inspected | **Verified** | Clean 2-card grid, zero overflow, silent on mount (`AUD-005` global favicon 404 only). |
| `/home` (Kid Home Dashboard) | Inspected | Inspected | Inspected | **Needs Polish** | Clean hero + track cards + PDF links; minor hydration empty-state flash & trophy spacing (`AUD-007`). |
| `/studio` Shell & Header | Inspected | Inspected | Inspected | **Needs Polish** | Silent on mount; Step popover Escape/dismiss & truncation (`AUD-004`), header back-link ellipsis (`AUD-008`). |
| `MediaTheaterScene` (`THEATER_BUNDLE`) | Inspected | Inspected | Inspected | **Verified** *(Chrome)* | Tested on `nb-00`; fits above fold on `1440×900` & `1024×768`, `206` media & Pause & Predict pass; pending real iPad Safari sign-off (`ISSUE-004`). |
| `ConceptStoryboardScene` (`AI_STORYBOARD`) | Blocked | Blocked | Blocked | **Blocked** | `oranges` (and all published fraction modules) have no Stage 0 `introLesson` (`AUD-001`); needs fixture/draft test. |
| `HumanVideoScene` (`HUMAN_VIDEO`) | Unverified | Unverified | Unverified | **Unverified** | Scheduled for Slice 3. |
| `PaperCheckpointScene` (`PAPER_CHECKPOINT`) | Unverified | Unverified | Unverified | **Unverified** | Scheduled for Slice 3. |
| `RADIAL_SORTING_TABLE` (`FractionSortingPlate`) | Inspected | Inspected | Inspected | **Needs Polish** | Observed incidentally on `oranges` Stage 1; fits Desktop, scrolls slightly on `1024×768`, stacks below fold on `768×1024`; copy typo (`AUD-008`). |
| `FRACTION_BAR_SLICER` (`JiuJitsuScene` / `WaterBowlScene`) | Unverified | Unverified | Unverified | **Unverified** | Scheduled for Slice 3. |
| `BOSS_ERROR_WHITEBOARD` (`MathBotScene`) | Unverified | Unverified | Unverified | **Unverified** | Scheduled for Slice 3. |
| `BUCKET_CLASSIFIER` (`BucketClassifierScene`) | Unverified | Unverified | Unverified | **Unverified** | Scheduled for Slice 3. |
| `SEQUENCE_TRACK` (`SequenceTrackScene`) | Unverified | Unverified | Unverified | **Unverified** | Scheduled for Slice 3. |
| `NODE_TREE_BUILDER` (`NodeTreeBuilderScene`) | Unverified | Unverified | Unverified | **Unverified** | Scheduled for Slice 3. |
| `HOTSPOT_CANVAS` (`HotspotCanvasScene`) | Unverified | Unverified | Unverified | **Unverified** | Scheduled for Slice 3. |
| `TutorDock` | Inspected (Stage 0/1) | Inspected (Stage 0/1) | Inspected (Stage 0/1) | **Needs Polish** | `AUD-002` (`P1`): Read-Along / `Ask Coach` row overflows right border at `1024×768`; `MULTIPLE_CHOICE`/`SHORT_INPUT`/`fluencyReps` scheduled for Slice 3. |
| `VideoPeekPip` | Unverified | Unverified | Unverified | **Unverified** | Scheduled for Slice 3. |
| `AdminPinDialog` & `/admin/*` | Unverified | Unverified | Unverified | **Unverified** | Scheduled for Slice 4 (`/admin/learners`, `tracks`, `modules`, `sessions`, `guide`, `?playtest=1`). |
