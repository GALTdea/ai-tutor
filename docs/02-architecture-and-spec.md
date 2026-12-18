# 02 — Systems Architecture & Cartridge Specification

## 1. High-Level Systems Architecture

The platform separates **what happens on the board**, **how the teacher teaches**, and **who the child is** into three clean layers:
1. **Layer 1 — The 0ms Deterministic Referee & Circuit Breakers (Host Console):** Owns the mathematical truth of the board, progression locks, and deterministic circuit breakers (`3-Strike Scaffold`, `20s Stall Timer`, and `Quiet Manipulation`).
2. **Layer 2 — The Creator's "Director's Playbook" (`.tutor.json` Cartridge):** A 100% pure-JSON package validated by Zod that defines each stage's primitive config, board goal, vibe dials, 4 structured prompt buckets, and plain-English Trap Cards.
3. **Layer 3 — The Child Profile ("Seed + Living Context Card"):** Stores each daughter's seed profile (`name`, `age`, `grade`) and organically learned insights (`strengths`, `activeDeficits`, `trapCardsHit`), distilled into a compact runtime card with strict precedence rules.

```mermaid
flowchart TB
    subgraph Layer2["Layer 2: Pure-JSON Cartridge (.tutor.json)"]
        Manifest["Manifest + Chapter/Skill Tags + Vibe Dials"]
        Playbook["Stage Director's Playbook (4 Buckets + Trap Cards)"]
        StageConfig["Primitive Config + Referee BoardGoal"]
    end

    subgraph Layer3["Layer 3: Child Profile Store"]
        Seed["Simple Seed (Name, Age, Grade)"]
        Living["Living Ledger (Strengths, Deficits, Trap Cards Hit)"]
        ContextCard["Distilled StudentContextCard (~100 tokens)"]
    end

    subgraph Layer1["Layer 1: Host Console & Circuit-Breaker Referee"]
        Primitives["Tier-1 React Primitives"]
        Referee["0ms Deterministic Referee (Board Truth)"]
        CircuitBreakers["Circuit Breakers (Quiet Hands, 3-Strike Rule, 20s Stall Timer)"]
        JITPrompt["Just-in-Time Stage Prompt Builder (Precedence Engine)"]
        TutorAPI["/api/tutor (LLM + Deterministic Fallback)"]
        VoiceDock["TutorDock + Mute/Silence Toggle + /api/voice"]
    end

    StageConfig --> Primitives
    Primitives -->|"Every Move (0ms)"| Referee
    Referee -->|"Instant Visual Badge"| Primitives
    Referee -->|"Board Solved / Error Count"| CircuitBreakers
    Playbook -->|"Active Stage Only"| JITPrompt
    Seed --> ContextCard
    Living --> ContextCard
    ContextCard --> JITPrompt
    CircuitBreakers -->|"Trigger Only on Solved, Check, 3-Strike, or 20s Stall"| JITPrompt
    JITPrompt --> TutorAPI
    TutorAPI --> VoiceDock
```

---

## 2. Core Runtime Subsystems

### 2.1 Student-Initiated Check & Deterministic Circuit Breakers
Children need quiet focus while manipulating objects on screen—without unsolicited interruptions or premature `Board Solved!` spoilers. The Host Console enforces:

1. **Quiet Manipulation Mode (Zero Spoilers Until Checked):**
   - While the student drags slices or taps bars, the Host records actions silently in `pendingActionsRef` without calling `/api/tutor` and without revealing `Board Solved!` / misconception status badges.
   - Tutor coaching runs **only** when the student initiates it:
     - Clicks **"Check My Work"** (evaluates the board in `0ms`, reveals the referee badge, and triggers `BOARD_SOLVED`, `EXPLICIT_CHECK`, or `THREE_STRIKES`),
     - Clicks **"Help / Hint"** (requests a Socratic clue without counting as a wrong strike), or
     - Speaks into the mic / types a message.
2. **The 3-Strike Rule (`consecutiveBoardErrors >= 3`):**
   - If the student clicks **"Check My Work"** 3 times with an incomplete/incorrect board on the same stage, the Host Console automatically activates the stage primitive's visual scaffold (e.g., showing the alignment wire, comparison bar, or knife hint) and stamps `[CIRCUIT BREAKER: 3_STRIKES_REACHED — Visual scaffold revealed; switch explanation strategy]` into the tutor prompt.
3. **The Two-Key Progression Gate (3-Mode Key 2):**
   - The Host Console rejects `"ADVANCE_STAGE"` unless `refereeResult.boardGoalReached === true` (or `requiresBoardGoal: false` for verbal-only stages).
   - Once Key 1 is satisfied, `playbook.masteryCheck` supports three Key 2 assessment modes (plus optional `playbook.fluencyReps[]` of 1–4 deterministic Quick Checks and `playbook.transferPrompt` stretch):
     - `OPEN_SOCRATIC` *(default)*: Live LLM (or scripted fallback) evaluates the student's open explanation against `masteryVibe`.
     - `MULTIPLE_CHOICE`: Renders 2–4 Diagnostic Hinge choice pills in `TutorDock`; wrong options map via `trapId` to `playbook.trapCards[]` at `0ms` / `$0` token cost and increment the stage's strike counter.
     - `SHORT_INPUT`: Renders an inline keyboard input bar graded deterministically against `acceptedValues` and `numericEquivalent` (fraction/decimal normalizer), with optional LLM escalation on genuine questions or 2nd misses.

### 2.2 The Director's Playbook & Just-in-Time Stage Injection (`src/lib/cartridge/promptBuilder.ts`)
Instead of brittle `if-else` speech trees and `subMilestones`, each stage provides a **Director's Playbook** that is injected **just-in-time** (the LLM only sees the active stage's playbook so it never leaks or jumps ahead to future stages):

1. **Vibe Metadata (`vibe`):**
   - `themeAnchor`: The core metaphor of the lesson (e.g., *"Sharing orange snacks fairly with your sister"*). Paired with the Host Console's **Rubber Band Rule**: *Validate any tangential kid question in one warm sentence, then use `themeAnchor` to gently snap focus back to the current stage.*
   - `hintPatience`: `"high"` | `"balanced"` | `"proactive"`
   - `explanationLength`: `"bite_sized"` (max 2 short sentences) | `"standard"`
   - `celebrationStyle`: `"warm_understated"` | `"high_energy"`
2. **The Four Structured Prompt Buckets (`playbook`):**
   - `hookAndAnalogy`: How to introduce the stage's puzzle and metaphor in plain language.
   - `toneAndPacing`: Specific coaching demeanor for this step.
   - `neverDoList`: Hard pedagogical boundaries (e.g., `["Never say 'common denominator' yet", "Never give away the final numerator"]`).
   - `masteryVibe`: What true conceptual understanding sounds like when the child explains *why* her solved board works.
3. **Plain-English Trap Cards (`playbook.trapCards[]`):**
   - Each card has `{ id?, trap: string, teacherMove: string, visualAction?: VisualActionType }`.
   - The LLM monitors both `[CURRENT BOARD STATE]` and the student's spoken/typed words. When it recognizes a mental block matching `trap`, it executes `teacherMove` (and optional `visualAction`).

### 2.3 Precedence Hierarchy & Student Context Card
When combining the Referee, Child Profile, and Creator Playbook, `buildCartridgeSystemPrompt` enforces an explicit tie-breaker:
1. **Priority 1 — Deterministic Referee & Circuit Breakers:** Hard board state and stage gate rules always win.
2. **Priority 2 — Child Profile (`StudentContextCard`):** The student's age, grade, and pacing needs override the cartridge creator's `toneAndPacing` / `hintPatience`. Includes the **Anti-Over-Seasoning Rule** (use personal context naturally, never forced into every turn).
3. **Priority 3 — Creator's Director's Playbook:** Metaphor, 4 buckets, and Trap Cards.

### 2.4 Voice Control, Mute Toggle & Deterministic Offline Fallback
- **Mute / Silence Voice Checkbox:** Located in the header / `TutorDock` and persisted in `localStorage`. Toggling mute immediately stops any active TTS audio (`stopAudioPlayback()`) and keeps the app in quiet **Read-Along Mode** until unmuted.
- **Voice Engine Indicator:** Displays whether audio is powered by `OpenAI Expressive`, `Gemini Native Audio`, `Browser TTS`, or `Muted (Read-Along)`.
- **Lightweight Deterministic Fallback (No API Key Mode):** When no API key is configured, `scriptedFallback.ts` uses the 0ms Referee + the stage's `playbook` fields (`initialSpeech`, `onBoardSolvedSpeech`, `trapCards`, and optional `expectedKeywords`) so built-in and custom cartridges remain playable offline without requiring complex `subMilestones`.

---

## 3. Complete `.tutor.json` Cartridge Schema (`schemaVersion: "2.0"` with `1.0` Backward Compatibility)

```json
{
  "schemaVersion": "2.0",
  "manifest": {
    "id": "oranges",
    "version": "2.0.0",
    "title": "Fraction Chef: Orange Slices",
    "subtitle": "Like Terms, Equivalence & Unlike Denominators",
    "author": "WonderMath Team",
    "gradeLevel": "5th Grade",
    "subject": "Math > Fractions",
    "chapter": "Chapter 1: Fraction Foundations",
    "order": 1,
    "skills": ["like-denominators", "visual-equivalence", "unlike-denominators"],
    "description": "Sort halves and quarters, share snacks fairly, and blend a 3/4 smoothie!",
    "icon": "🍊"
  },
  "tutorPersona": {
    "name": "Coach Mia",
    "voice": "coral",
    "language": "en-US",
    "systemInstructions": "Warm, playful Socratic 1-on-1 math tutor."
  },
  "vibe": {
    "themeAnchor": "Sharing fresh orange slices and making smoothies in the family kitchen",
    "hintPatience": "high",
    "explanationLength": "bite_sized",
    "celebrationStyle": "warm_understated"
  },
  "stages": [
    {
      "id": "oranges-stage-1-sorting",
      "stageNumber": 1,
      "tabLabel": "Sorting",
      "title": "1. Like Terms Sorting",
      "subtitle": "Halves vs. Quarters",
      "primitive": "RADIAL_SORTING_TABLE",
      "theme": {
        "badgeEmoji": "🍊",
        "badgeLabel": "Snack Prep",
        "accentColor": "amber",
        "itemSingular": "orange slice",
        "itemPlural": "orange slices",
        "visualPack": "bakery-kitchen",
        "visualVariant": "citrus"
      },
      "config": { ... },
      "referee": {
        "requiresBoardGoal": true,
        "boardGoal": { ... },
        "strikeScaffoldAction": "NONE"
      },
      "playbook": {
        "initialSpeech": "Let's prep some snacks! Look at the orange slices on the cutting board—can you move all the exact halves onto the Halves plate, and all the exact quarters onto the Quarters plate?",
        "hookAndAnalogy": "Grouping fruit slices that are cut to the exact same size so every plate is uniform.",
        "toneAndPacing": "Warm, observant, and unhurried. Let the physical slice sizes do the work.",
        "neverDoList": [
          "Never use the phrase 'common denominator' in Stage 1.",
          "Never tell her the 1/8 slice is too small—ask her to compare its size to the other slices."
        ],
        "onBoardSolvedSpeech": "Nice sorting! You left that tiny 1/8 piece in the middle. Since it's still an orange slice, why didn't it go on the Halves or Quarters plate?",
        "masteryVibe": "The student explains in her own words that pieces on a plate must be the exact same size, and the 1/8 slice is smaller/different.",
        "masteryCelebrationSpeech": "Spot on! Slices have to be the exact same size to be counted together.",
        "trapCards": [
          {
            "id": "intruder-eighth-on-plate",
            "trap": "The student places the tiny 1/8 slice onto the Halves or Quarters plate because 'it is still an orange'.",
            "teacherMove": "Don't say it's wrong. Ask her to look closely at that tiny 1/8 slice next to the others on the plate—would it be a fair trade if two sisters each grabbed one slice from that plate?",
            "visualAction": "NONE"
          },
          {
            "id": "bigger-denominator-bigger-piece",
            "trap": "The student thinks 1/8 is larger than 1/4 or 1/2 because 8 is a bigger number.",
            "teacherMove": "Ask which slice she would rather have if she were super hungry: 1/2 of a pizza or 1/8 of a pizza.",
            "visualAction": "NONE"
          }
        ]
      }
    }
  ]
}
```
*(Note: `TutorCartridgeSchema` automatically normalizes legacy `schemaVersion: "1.0"` cartridges with `pedagogy` into `playbook` and keeps `theme.visualVariant` 100% backward-compatible.)*

---

## 4. The 7 Universal Cognitive Primitives & Decoupled `visualPack` Registry

### 4.1 Decoupling `layoutMode` from Curated `visualPack` Universes
To give creators visual freedom without risking unreadable hex color contrast or malformed inline SVGs:
- **`theme.visualPack`** selects one of 9 built-in, contrast-verified visual universes:
  `"default" | "space-station" | "alchemist-lab" | "bakery-kitchen" | "ancient-atlas" | "nature-field" | "cyber-circuit" | "dojo-arena" | "ocean-reef"`.
- **Safe Semantic Tokens:** Creators pair `visualPack` with `accentColor` (`"amber" | "indigo" | "emerald" | "rose" | "violet" | "sky"`), `badgeEmoji`, `badgeLabel`, `itemSingular`, `itemPlural`, and per-item `emoji` / `color` tokens.
- **100% Backward Compatibility:** `theme.visualVariant` (`"citrus" | "pizza" | "pie" | "mat" | "liquid_bowl" | "robot"`) remains supported and automatically maps to its matching layout/palette when `visualPack` or explicit `layoutMode` is omitted.

### 4.2 The 7 Universal Cognitive Primitives

| # | Primitive | Layout / Geometry | Referee `boardGoal` Types | Core Use Cases |
| :--- | :--- | :--- | :--- | :--- |
| **1** | `RADIAL_SORTING_TABLE` | Circular part-whole wedges (`2..24`) dragged onto `1..4` containers | `EXACT_CONTAINER_COUNTS`, `EQUAL_CONTAINER_SUMS`, `TARGET_CONTAINER_SUM` | Fraction sorting, fair sharing, recipe/potion sums |
| **2** | `FRACTION_BAR_SLICER` | Horizontal bars (`SINGLE_BAR_MATCH`) or liquid beakers (`DUAL_BAR_ALIGN`) subdivided `1x..8x` | `CONCEPTUAL_CHECK_ONLY`, `BARS_ALIGNED` | Equivalent fractions, LCD alignment, measurement bars |
| **3** | `BOSS_ERROR_WHITEBOARD` | Boss character whiteboard with `flawedEquation` / `fixedEquation` + optional `pieceA`/`pieceB` proof | `ERROR_WHITEBOARD_FIXED` | Debugging math equations, science claims, grammar or history misconceptions |
| **4** | `BUCKET_CLASSIFIER` | `2..4` category buckets + draggable labeled/emoji cards from a deck | `EXACT_BUCKET_ITEMS` | Prime vs. composite, parts of speech, states of matter, polygon/taxonomy sorting |
| **5** | `SEQUENCE_TRACK` | `layoutMode: "TIMELINE_RAIL"` (discrete ordered slots) OR `"NUMBER_LINE"` (`min`, `max`, `step` axis) | `EXACT_SEQUENCE_ORDER`, `TARGET_LINE_POSITIONS` | Number lines (fractions/decimals/negatives), order of operations, historical timelines, cycles |
| **6** | `NODE_TREE_BUILDER` | `FACTOR_TREE` (tappable factor pairs) OR `CONCEPT_TREE` (branching concept chips) | `VALID_PRIME_FACTORIZATION`, `TARGET_LEAF_SET` | Prime factor trees (order-independent), sentence/taxonomy trees |
| **7** | `HOTSPOT_CANVAS` | Curated SVG templates (`coordinate-quadrant`, `us-colonies-regions`, `plant-cell`) with strict `anchorId` allowlists | `ALL_PINS_MATCHED` | Coordinate graphing `(x, y)` vs `(y, x)`, colonial regions, plant cell anatomy |

---

## 5. Stage 0: Concept Theater (`introLesson`, Optional "I Do" Foundation)

Modules may optionally include a top-level `introLesson` discriminated union (`type: "AI_STORYBOARD"` in Phase 7A, `"HUMAN_VIDEO"` in Phase 7B, and `"THEATER_BUNDLE"` in Phase 11C):
- **`AI_STORYBOARD` Pacing & Budget:** `estimatedSeconds` (`30..300`, 1–3 minute sweet spot) across `3..15` beats (`durationSec: 6..30`, TTS-safe `narration` up to 500 chars / ~15–28 words).
- **`HUMAN_VIDEO` (YouTube & Safe Video Clips):** Accepts validated YouTube URLs (normalized via `parseIntroVideoUrl()` to `youtube-nocookie.com/embed/<id>` via `YT.Player` with optional `startSec`/`endSec` clip bounds, `cc_load_policy=1` when `Voice Silenced` is on, and End-Screen Shield) or direct `.mp4`/`.webm` links, plus optional `coachPrompt`, `keyTakeaways[]`, `chapters[]` jump pills, mid-video `"Pause & Predict"` `checkpoints[]` (max 3), and non-blocking `comprehensionCheck`.
- **`THEATER_BUNDLE` (Pre-Baked Offline Motion + Audio Bundles, Phase 11C):** References a static bundle manifest (`manifestUrl`, e.g., `/content/media/<moduleId>/manifest.json`) generated offline via an isolated `tools/theater-pipeline/` Remotion workflow (combining layered transparent/vector art, crisp live math typography, and pre-baked beat-level Coach Mia TTS + SFX into **one continuous chaptered H.264 `.mp4`**).
  - **`manifest.json` Contract (`TheaterManifestSchema`):** Declares `schemaVersion: "1.0"`, `moduleId`, `mediaSrc`, `durationSec`, optional `captionsVttUrl`, ordered `beats[]` (`id`, `startSec`, `endSec`, `headline`, `narration`, and plain-English `visualSummary` so `buildIntroSystemPrompt` keeps Stage 0 Q&A visually grounded), and `checkpoints[]` (`Pause & Predict` timestamps + options).
  - **`MediaTheaterScene.tsx` Runtime:** Uses a single `<video playsInline>` player to eliminate iPad Safari inter-beat black flashes and gesture-unlock loss, keeps playback time local (preventing 60fps `studio/page.tsx` root re-renders), supports `0.75x / 0.95x / 1x` speeds, `Prev/Replay/Next Beat` controls, `Voice Silenced` Read-Along captions/transcript sync, and `useImperativeHandle` (`pause()`, `getIntroTurnContext()`), while letting Stage 1+ `VideoPeekPip` seek directly into the same `.mp4`.
- **Stage 1+ Floating "Video Peek" PiP (`Phase 8A`):** `StagePlaybookSchema` and `TrapCardSchema` accept optional `videoPeekSec`, surfacing a compact **`▶ Peek at M:SS`** button in `TutorDock` on hints/3-strike/traps that opens a floating 25-second `VideoPeekPip` without resetting board state (compatible with both `HUMAN_VIDEO` and `THEATER_BUNDLE`).
- **Stage 0 "Pause & Ask Coach" Q&A (`Phase 7C`):** Students can tap the Mic or `"Ask Coach"` anytime during `AI_STORYBOARD`, `HUMAN_VIDEO`, or `THEATER_BUNDLE` to pause playback and ask a question grounded by `buildIntroSystemPrompt()` (`introContext` + beat `visualSummary` / `serializeIntroBeatVisual()` + `StudentContextCard`), keeping Stage 0 Q&A separate from Stage 1's conversation log.
- **8 Data-Driven Visual Templates (`ConceptStoryboardScene.tsx`):** `CONCEPT_CALLOUT`, `COMPARE_CARDS` (`neutral` | `myth-vs-fact`), `FRACTION_SLICE_DEMO` (`bar` | `circle`), `TREE_SPLIT_DEMO` (`FACTOR_TREE` | `CONCEPT_TREE`), `NUMBER_LINE_DEMO`, `COORDINATE_WALK`, `TIMELINE_STEP_DEMO`, and `DIAGRAM_SPOTLIGHT` (reusing `HOTSPOT_TEMPLATES`).
- **Host View & Audio State Machine (`src/app/studio/page.tsx` & `TutorDock.tsx`):**
  - Uses `activeView: "INTRO" | "STAGE"` toggled via the `0 Intro` stepper pill, preserving `stageNumber`, `primitiveState`, `messages`, circuit-breaker refs, `stageSpeechRef`, and `stageCoachNoteRef` across mid-exercise review.
  - Unlocks a shared `HTMLAudioElement` inside `AppWorkspaceProvider` synchronously on the `/home` launch tap for iPad Safari compatibility, while keeping `/studio` **silent on initial mount** until an explicit user tap (`Play Lesson`, `Check My Work`, or `Mic`). Guards TTS `onEnded` auto-advance with `speechEpochRef` against `speechSynthesis.cancel()` races, catches `NotAllowedError` cleanly into a `▶ Play Lesson` state, pre-fetches Beat `N+1` audio (`audioCacheRef` LRU 50), syncs intra-beat animation reveals to `audioProgress` (or a ~4.2s reveal when `Voice Silenced`), and hides stage Check/Help controls during Stage 0.

---

## 6. Learning Tracks, `public/content/` Catalog & `TrackCatalogRepository` (Phase 9)

To launch shared multi-module learning bundles without a database, auth layer, or `localStorage` quota exhaustion, **Content Assets** (shared across all visitors) are separated from **Per-User Learner State** (stored in `localStorage` for MVP).

### 6.1 Static Asset Layout (`public/content/`) & Lazy Fetching
Published Tracks, shared `.tutor.json` modules, and `.pdf` attachments live under `public/content/`:
- `public/content/catalog.json` — Lightweight index listing all published Tracks (metadata, `moduleIds[]`, `pdfs[]`) and catalog module summaries so the landing/library screen loads quickly without downloading every module JSON upfront.
- `public/content/modules/<moduleId>.tutor.json` — Shared module pool; a single module can be referenced by multiple Tracks without duplicating stage JSON.
- `public/content/tracks/<trackId>/pdfs/*.pdf` — Repo-hosted printable PDFs (Field Guides, scratchpad grids, worksheets, parent keys). Larger PDFs may alternatively point to safe `https://` URLs.
- `public/content/media/<moduleId>/` — Optional Stage 0 `THEATER_BUNDLE` assets (`manifest.json`, single continuous chaptered `.mp4`, optional `.vtt` captions), generated offline in `tools/theater-pipeline/` (kept strictly outside root `package.json` and Next.js runtime builds).

### 6.2 `TrackCatalogRepository` + Local Module & Track Sandboxes
All Track and Module loading goes through a repository abstraction (`src/lib/cartridge/trackRepository.ts`):
- **`listTracks()` / `getTrack(trackId)`:** Merges the published catalog index from `/content/catalog.json` with the `localStorage` **Local Track Sandbox** (`wondermath_admin_tracks_v1` — storing admin-created/edited Tracks plus deleted/hidden published Track IDs) so newly created or edited Tracks appear immediately across the Admin Console, Learner assignment, and Track Cockpit.
- **`getModule(moduleId)`:** Resolves from the **Local Draft Sandbox** (`localStorage` `wondermath_custom_cartridges_v1`) first (allowing the creator/admin to paste-import and playtest `.tutor.json` drafts locally before committing), or lazy-fetches `/content/modules/<moduleId>.tutor.json` and validates it via `parseCartridge()` with an in-memory cache.
- **`listAllModules()` / Sandbox Sync & Export:** Exposes published modules alongside local draft cartridges so the Admin Console (`/admin/tracks` and `/admin/modules`) can attach either published or local draft modules into Tracks and export an updated `catalog.json` (plus Track JSON) ready to commit to `public/content/`.
- **Household Live Deploy (Phase 11) & Cloud Database Seam (Phase 12):**
  - In **Phase 11**, static `public/content/` deploys directly to production (Vercel) with server-side default AI/TTS keys protected by a lightweight server-side **Household Access Passcode** (HTTP-only cookie in middleware/API routes) + API rate limiting, paired with a client-side **4-digit Admin UI PIN** guarding `src/app/admin/layout.tsx` so children can learn safely on iPads at home. Local Session Diagnostic Logs support one-click JSON export until Phase 12 syncs them to the database.
  - In **Phase 12**, swapping `TrackCatalogRepository` and `ProfileRepository` from static `public/content/` + `localStorage` sandboxes to a remote database + auth backend (Postgres + R2/Blob/Supabase Storage + Parent Auth & Admin RBAC) enables multi-family accounts, live Admin `Draft → Published` catalogs, and cross-device progress/log sync with zero changes to the Track player, stage runtime, or referee.

### 6.3 `TrackSpec` Schema (`schemaVersion: "1.0"`)
- `format`: `"skill-sprint"` for MVP (extensible post-MVP to `"big-idea" | "book-companion" | "skill-tree" | "full-course"`).
- `manifest`: `id`, `title`, `subtitle?`, `description`, `icon`, `gradeLevel`, `subject`, `estimatedMinutes?`, `tags[]`, `status` (`"active" | "inactive"`, default `"active"`).
- **Single Source of Truth for Active/Inactive Lifecycle:** `public/content/catalog.json` (plus local Admin overrides in `trackSandbox` / `curriculumOverrides`) is the canonical source of truth for both Track and Module `status` (rather than `.tutor.json` files). Kid-facing views (`/`, `/home`, `/studio`, `ProfileModal`) filter via `filterActiveTracksForLearners()`—excluding `inactive` Tracks, stripping `inactive` module steps, and dropping any Track with `0` active modules remaining (**Empty-Track Guard**)—and automatically remove inactive tracks, modules, checkpoints, and deficits from child profiles (`stripInactiveContentFromProfile`). Viewing or playtesting `inactive` content in `/studio` strictly requires `isAdminMode` (`?playtest=1` alone does not bypass).
- `moduleIds`: Ordered `string[]` referencing modules in the shared pool (`1..N` modules).
- `pdfs`: Array of `{ id, title, description?, url, category? }` where `url` is validated by Zod to allow either repo-relative `/content/...` `.pdf` paths or safe `https://` URLs (rejecting `javascript:`, `data:`, and malformed URLs).
- **Phase 10 MVP Extensions (Backward-Compatible):** Extends `TrackSpec` with optional hybrid `PAPER_CHECKPOINT` steps (linking a printable Field Guide PDF task to a structured Socratic/quick-check debrief) and lightweight Quick-Check fluency warm-ups/transfer checks without breaking existing `moduleIds[]` Tracks. Branching `Skill Tree` prerequisites, `Synthesis Boss` roles, and photo-snap Vision grading remain Post-MVP (Phase 13+).

---

## 7. App Router Workspace & Shared State Architecture

The app separates calm household profile selection, kid-friendly progress & Track navigation, distraction-free learning, and PIN-protected Parent/Admin authoring across dedicated Next.js App Router pages:

### 7.1 Route Tree
- **`/` ([`src/app/page.tsx`](../src/app/page.tsx)) — Household Lobby ("Who's Learning Today?"):** Calm, zero-audio profile picker with large iPad-friendly learner cards (preventing sibling progress/3-strike cross-contamination) plus a subtle `Parent Console 🔒` entry in the corner.
- **`/home` ([`src/app/home/page.tsx`](../src/app/home/page.tsx)) — Kid Home Dashboard (Unified `/tracks` Hub):** Zero auto-playing audio. Displays a hero **"Up Next: Continue [Module]"** resume card, a **Mastered Skills / Trophies** strip, and the child's scoped **Assigned Tracks** shelf (clickable Continue/Redo steps + printable PDF links, folding in `/tracks` which redirects to `/home`). Tapping a launch action synchronously unlocks the shared `HTMLAudioElement` before navigating to `/studio`.
- **`/studio` ([`src/app/studio/page.tsx`](../src/app/studio/page.tsx)) — Active Learning Studio:** Houses the 70/30 lesson canvas, Stage 0 Concept Theater / Video, 7 cognitive primitives, `PaperCheckpointScene`, `TutorDock`, `VideoPeekPip`, and `AdminMenuPopover`. Wrapped in `<Suspense>` to resolve URL launch params with strict precedence (`?module=...&playtest=1`, `?module=...&standalone=1`, `?track=...&checkpoint=...`, `?track=...&module=...`, `?track=...`) over default profile auto-resume, syncing active step coordinates via `router.replace('/studio?...')` without re-triggering boot, keeping initial mount silent until explicit tap (`Play Lesson`, `Check My Work`, or `Mic`), returning cleanly to `/home` on module/Track completion, and flushing stage telemetry + aborting TTS/STT/timers on unmount.
  - **Playtest Isolation (`?playtest=1`):** Launching a draft `.tutor.json` from `/admin/modules` opens `/studio?module=...&playtest=1`, displays a `"Draft Playtest Mode"` banner with `"← Back to Modules"`, and bypasses all `profileStore` and `sessionLogStore` writes.
- **`/tracks` ([`src/app/tracks/page.tsx`](../src/app/tracks/page.tsx)) — Legacy Redirect:** Redirects cleanly to `/home`.
- **`/admin/*` ([`src/app/admin/layout.tsx`](../src/app/admin/layout.tsx)) — Admin & Family Console (4-Digit PIN Guarded in Phase 11):** Shared sticky header (`Back to Studio` `/studio`, `Kid Home` `/home`, `API Keys`), `usePathname()`-highlighted route tabs, and hydration guard (`isHydrated`):
  - `/admin` → server redirect to `/admin/learners`
  - `/admin/learners` → `AdminLearnersTab` (profiles, Track assignment, living profile insights, `"Open as [Learner]"` which clears the unlocked Admin PIN state before routing to `/home`)
  - `/admin/tracks` → `AdminTracksTab` (Track Builder, `PAPER_CHECKPOINT` editor, PDF attachments, `catalog.json` export, `?seedModule=` support)
  - `/admin/modules` → `AdminModulesTab` (consolidated `.tutor.json` Local Draft Sandbox, sample Pizza Party loader, Track membership, chapter/order/skills metadata, `?playtest=1` launch)
  - `/admin/sessions` → `AdminSessionsTab` (Session Diagnostic Logs, filters, transcripts, Share/Download JSON)
  - `/admin/guide` → `CreatorCheatSheet` (3-step authoring guide & AI Builder Prompt copy)

### 7.2 Shared `AppWorkspaceProvider` (`src/providers/AppWorkspaceProvider.tsx`)
Mounted once in `src/app/layout.tsx`, `AppWorkspaceProvider` keeps cross-route workspace state warm across client navigations and syncs across browser tabs via `window.addEventListener("storage")`:
- **Persisted Tier-A State:** `profiles`, `activeProfileId`, `catalogIndex`, `trackSandbox`, `customCartridges`, `curriculumOverrides`, `sessionLogs`, `isAdminMode`, `isVoiceMuted`, `geminiKey`, `openaiKey`.
- **Shared Audio Unlock & Admin PIN Gate State:** Holds the singleton `HTMLAudioElement` + `unlockSharedAudio()` helper (triggered synchronously on `/home` launch taps for iPad Safari) and tracks session-scoped Admin PIN unlock/lock state (`isAdminPinUnlocked`, `unlockAdminPin()`, `lockAdminPin()`).
- **Cross-Store Mutation Cascades:** `updateTrackSandbox` automatically cleans up deleted Track IDs across child profiles (`removeDeletedTrackFromProfiles`).
- **Lightweight Modals Retained:** `ProfileModal` (kid-safe learner switcher), `ApiKeysDialog` (mounted globally in `AppWorkspaceProvider`, PIN-gated via `AdminMenuPopover` in kid views), header Track Step popover, `AdminMenuPopover` (gates `Creator / Admin Mode` and `API Keys` behind the 4-digit Admin PIN), and `VideoPeekPip`.
