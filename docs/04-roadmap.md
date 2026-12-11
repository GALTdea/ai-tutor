# 04 — Product Roadmap & Model Selection Guide

> **Mandatory AI Dev Flow Rule:** Before writing code for any phase below, the agent MUST present the Phase Plan, advise on the **Recommended Model Tier**, brainstorm any open questions with the user, and wait for explicit approval.

---

## 1. Model Selection Guide (Which Model to Use When)

| Model Tier | When to Use | Examples in This Roadmap |
| :--- | :--- | :--- |
| 🧠 **Hydrogen (High)** *(or Claude Opus High)* | Designing core schemas, multi-file state architecture, deterministic referee & circuit-breaker logic, backend/auth boundaries, and prompt engineering refactors. | **Phase 1A, 3, 4, 9, 9.8** (Completed), **Phase 10** (`PAPER_CHECKPOINT`, Session Diagnostics & Socratic Pacing), **Phase 11C** (`THEATER_BUNDLE` Schema & `MediaTheaterScene` Contract), **Phase 12** (Postgres + Auth/RBAC Migration) |
| ⚡ **Argon / Hydrogen (Medium)** *(or Claude Sonnet Medium)* | Implementing React UI views, modals, tablet ergonomics, curriculum/track browsers, and persistence/deployment wiring once contracts are defined. | **Phase 1B, 2, 5, 9.6, 9.7, 11A** (Completed), **Phase 11B** (Household Passcode & Vercel Deploy), **Phase 11C** (`tools/theater-pipeline/` & `nb-00` Vertical Slice), **Phase 6C** (Registry / Voice Adapters) |
| 🚀 **Flash** *(Gemini Flash)* | Authoring or remixing `.tutor.json` cartridges, tweaking copy/prompts, and updating documentation. | Creating new `.tutor.json` lessons, updating docs |

---

## 2. Phased Implementation Roadmap

### Phase 0: AI Dev Flow & Architecture Foundation ✅ COMPLETED
- **Status:** ✅ Completed (2026-11-16)
- **Deliverables:**
  - [x] Root [AGENTS.md](../AGENTS.md) constitution with Approval Gate & Architectural Laws
  - [x] [01-product-vision.md](./01-product-vision.md), [02-architecture-and-spec.md](./02-architecture-and-spec.md), [03-decisions-adr.md](./03-decisions-adr.md), [04-roadmap.md](./04-roadmap.md), and [05-cartridge-authoring-guide.md](./05-cartridge-authoring-guide.md)
  - [x] `.agents/skills/` workflows (`build-next-phase`, `evolve-product`, `author-cartridge`, `create-primitive`)

---

### Phase 1A: Cartridge Schema, Deterministic Referee & Data-Driven Tutor Engine ✅ COMPLETED
- **Status:** ✅ Completed (2026-11-16)
- **Recommended Model Tier:** 🧠 **Hydrogen (High)**
- **Deliverables:**
  - [x] `src/lib/cartridge/schema.ts`, `referee.ts`, `promptBuilder.ts`, `scriptedFallback.ts`
  - [x] `src/cartridges/oranges.tutor.json` & `src/cartridges/bars.tutor.json`
  - [x] Two-Key Referee gate in `src/app/api/tutor/route.ts`

---

### Phase 1B: Tier-1 React Primitives, Theme Tokens & Host Runtime ✅ COMPLETED
- **Status:** ✅ Completed (2026-11-16)
- **Recommended Model Tier:** ⚡ **Hydrogen (Medium)**
- **Deliverables:**
  - [x] Refactored `FractionSortingPlate.tsx`, `JiuJitsuScene.tsx`, `WaterBowlScene.tsx`, and `MathBotScene.tsx` to use `ThemeTokens`
  - [x] `0ms` referee visual feedback and Hard Stage Gate in `src/app/page.tsx`

---

### Phase 2: Local Module Library Modal, `.tutor.json` Import/Export & Creator Prompt Kit ✅ COMPLETED
- **Status:** ✅ Completed (2026-11-16)
- **Recommended Model Tier:** ⚡ **Hydrogen (Medium)**
- **Deliverables:**
  - [x] `src/lib/cartridge/libraryStore.ts` & `src/components/ModuleLibraryModal.tsx`
  - [x] Import/Export `.tutor.json` + one-click Copy AI Builder Prompt + `public/samples/pizza-party.tutor.json`

---

### Phase 3: Director's Playbook Engine, Circuit-Breaker Referee & Voice/UX Polish ✅ COMPLETED
- **Status:** ✅ Completed (2026-11-17)
- **Recommended Model Tier:** 🧠 **Hydrogen (High)** *(recommended because this phase redesigns the core `.tutor.json` schema, the JIT prompt architecture, and the state/timer circuit breakers in `src/app/page.tsx`)*
- **Goal:** Eliminate mid-activity interruptions and rigid `if-else` scripting by upgrading to the **Director's Playbook + 3 Circuit Breakers** architecture, while adding a **Mute / Silence Voice** control and cleaner voice UX.
- **Deliverables:**
  - [x] **1. Director's Playbook Schema (`src/lib/cartridge/schema.ts`):**
    - Add `VibeSpecSchema` (`themeAnchor`, `hintPatience`, `explanationLength`, `celebrationStyle`) and `StagePlaybookSchema` (`initialSpeech`, `hookAndAnalogy`, `toneAndPacing`, `neverDoList[]`, `onBoardSolvedSpeech`, `masteryVibe`, `masteryCelebrationSpeech`, and `trapCards[]` with `{ id, trap, teacherMove, visualAction }`).
    - Include automatic backward-compatible normalization so both `schemaVersion: "2.0"` (Playbook) and `"1.0"` (legacy `pedagogy`) validate seamlessly.
  - [x] **2. Just-in-Time Stage Prompt Builder (`src/lib/cartridge/promptBuilder.ts`):**
    - Inject **only** the active stage's `playbook` + `trapCards` + `vibe` dials.
    - Add the **Rubber Band Rule** (handle kid tangents warmly in 1 sentence, then snap back via `themeAnchor`), **Precedence Hierarchy**, and **Circuit Breaker directives** (`BOARD_SOLVED`, `THREE_STRIKES`, `STALL_TIMER`, `EXPLICIT_CHECK`).
  - [x] **3. Three Deterministic Circuit Breakers (`src/app/page.tsx` & `src/lib/cartridge/referee.ts`):**
    - **Remove the `1.8s` auto-interrupt timer** during routine piece dragging (**Quiet Manipulation Mode**).
    - Trigger `/api/tutor` automatically **only** when: (a) `boardGoalReached` transitions to `true` (`650ms` settle), (b) the student clicks **"Check My Board"** or speaks, (c) the **3-Strike Rule** (`consecutiveErrors >= 3`) trips and auto-reveals the stage's visual scaffold, or (d) the **20s Stall Timer** fires after 20 seconds of complete inactivity.
    - Add an explicit, kid-friendly **"✨ Check My Board"** button on `TutorDock` so the student is always in control of when she wants feedback before solving the whole board.
  - [x] **4. Voice Silence / Mute Toggle & Voice Engine Clarity (`src/components/TutorDock.tsx`, `src/app/page.tsx`):**
    - Add a persistent **Mute / Silence Voice** button and checkbox in the header and `TutorDock` (`wondermath_voice_muted_v1` persisted in `localStorage`). Toggling mute stops audio immediately and switches to **Read-Along Mode** (smooth text display without sound).
    - Display the active Voice Engine badge (`OpenAI Expressive`, `Gemini Native Audio`, `Browser Voice`, or `Muted (Read-Along)`) and refine browser TTS voice selection & prosody (`rate: 0.96`, `pitch: 1.02`).
  - [x] **5. Migrate Cartridges & Authoring Prompt:**
    - Upgrade `src/cartridges/oranges.tutor.json`, `src/cartridges/bars.tutor.json`, `public/samples/pizza-party.tutor.json`, and `src/lib/cartridge/builderPrompt.ts` to the clean **Director's Playbook + Trap Cards** format.
- **Verification Criteria:**
  - `npm run build` and `npx tsc --noEmit` pass with zero TypeScript or lint errors.
  - Moving orange slices or fraction bars **never** interrupts the student mid-activity; solving the board, clicking "Check My Board", hitting 3 strikes, or waiting 20s triggers the appropriate response.
  - The Mute / Silence checkbox immediately silences TTS and persists across stage changes and reloads.

---

### Phase 4: Simple Daughter Profiles ("Seed + Living Profile") & Precedence Engine ✅ COMPLETED
- **Status:** ✅ Completed (2026-11-17)
- **Recommended Model Tier:** 🧠 **Hydrogen (High)**
- **Goal:** Add lightweight student profiles for both daughters—starting simply with **Name, Age, and Grade** as the seed, plus an organic **Living Profile** that learns her strengths and deficits as she plays modules.
- **Deliverables:**
  - [x] `src/lib/profile/profileStore.ts`: Relational-ready `ProfileRepository` abstraction + `localStorage` adapter pre-seeded with **Gianna (11, 5th Grade)** and **Giuliana (8, 3rd Grade)**, tracking `masteredSkills[]`, `activeDeficits[]`, and `moduleProgress{}`.
  - [x] **Simple Profile Switcher & Living Memory Modal (`src/components/ProfileModal.tsx`):** Switch learners in the header, add/edit Name/Age/Grade, and inspect learned Strengths & Practice Targets.
  - [x] **Student Context Card Distiller + Precedence Rules (`promptBuilder.ts` & `/api/tutor`):** Injects the compact `StudentContextCard` with age/grade calibration, **Anti-Over-Seasoning**, and **Child Profile > Creator Playbook** precedence.
  - [x] **Automatic Post-Stage & 3-Strike Living Profile Updater (`src/app/page.tsx` & `ModuleLibraryModal.tsx`):** Records 3-Strike deficits, updates skill mastery & auto-graduates resolved deficits on clean completion, and renders per-daughter `Mastered` / `Practice Needed` / `In Progress` badges in the Library.

---

### Phase 5: Parent Mode, Curriculum Organizer (Chapters/Skills) & AI Curriculum Co-Pilot ✅ COMPLETED
- **Status:** ✅ Completed (2026-11-17 — Family MVP Complete!)
- **Recommended Model Tier:** ⚡ **Argon / Hydrogen (Medium)**
- **Goal:** Let the parent organize multiple modules by **Chapter / Skill** into a complete curriculum for each daughter, inspect what the system has learned about her, and generate targeted new modules.
- **Deliverables:**
  - [x] **Chapter & Skill Curriculum Store & Organizer (`src/lib/cartridge/curriculumStore.ts`, `src/components/ModuleLibraryModal.tsx`):** Groups `.tutor.json` cartridges into ordered Chapters & Skills with per-daughter mastery progress bars, inline **Organize** controls (edit Chapter, Lesson Order #, and Skill tags), and an **"Up Next"** lesson recommender (`Practice Needed` first, then next sequential lesson).
  - [x] **Parent AI Curriculum Co-Pilot (`src/lib/cartridge/builderPrompt.ts`, `src/components/ProfileModal.tsx`, `src/app/page.tsx`):** Added `buildPersonalizedCreatorPrompt()` + one-click **"Copy Prompt for [Daughter]"** buttons pre-loaded with her age, strengths, active 3-strike deficits, and next chapter placement, plus an end-of-module **"Up Next"** launch button.

---

### Phase 6: 7 Universal Cognitive Primitives, Curated `visualPack` Engine & Community Ecosystem
- **Status:** ✅ Core Primitives Completed (6A–6B ✅; 6C Deferred Post-MVP)
- **Recommended Model Tier:** 🧠 **Hydrogen / Argon (High)** for schema, referee & primitive architecture; ⚡ **Argon / Hydrogen (Medium)** for UI implementation.

#### Phase 6A: Curated `visualPack` Engine, Universal `BOSS_ERROR_WHITEBOARD`, `BUCKET_CLASSIFIER` & `SEQUENCE_TRACK` (Timeline + Number Line) ✅ COMPLETED
- **Status:** ✅ Completed (2026-11-18)
- **Recommended Model Tier:** 🧠 **Hydrogen / Argon (High)** *(or ⚡ Argon Medium once schema contract is approved)*
- **Goal:** Unlock multi-universe visual theming (`visualPack`) and add the two highest-leverage universal primitives (`BUCKET_CLASSIFIER` and `SEQUENCE_TRACK` with `"TIMELINE_RAIL"` and `"NUMBER_LINE"` modes), plus text/claim debugging on `BOSS_ERROR_WHITEBOARD`, while preserving 100% backward compatibility with existing `visualVariant` cartridges.
- **Deliverables:**
  - [x] **1. Backward-Compatible `visualPack` Schema & Registry (`src/lib/cartridge/schema.ts`, `src/components/visualPacks.ts`):**
    - Add optional `visualPack` enum (`"default" | "space-station" | "alchemist-lab" | "bakery-kitchen" | "ancient-atlas" | "nature-field" | "cyber-circuit" | "dojo-arena" | "ocean-reef"`) to `ThemeTokensSchema` alongside legacy `visualVariant` (resolving omitted `visualPack` to `"default"`).
    - Create `src/components/visualPacks.ts` providing contrast-verified container surfaces, header badges, ambient backdrops, and accent tokens for each pack.
  - [x] **2. Universal `BOSS_ERROR_WHITEBOARD` (`src/lib/cartridge/schema.ts`, `src/lib/cartridge/referee.ts`, `src/components/scenes/MathBotScene.tsx`):**
    - Make `pieceA` and `pieceB` optional on `BossWhiteboardStageSchema`. When omitted, render a clean universal claim/equation inspection whiteboard with a toggleable Clue/Proof Card (`SHOW_MATH_BOT_KNIFE_HINT`) and Fix animation (`FIX_MATH_BOT_WHITEBOARD`).
  - [x] **3. Primitive 4 — `BUCKET_CLASSIFIER` (`schema.ts`, `referee.ts`, `src/components/scenes/BucketClassifierScene.tsx`):**
    - Support `2..4` category buckets and draggable/tappable cards (`id`, `label`, `emoji?`, `subtitle?`) with `boardGoal: { type: "EXACT_BUCKET_ITEMS", mapping: Record<bucketId, itemId[]> }`, `misconceptionTriggers` (`ITEM_IN_BUCKET`), 3-strike visual scaffold (`HIGHLIGHT_MISPLACED_ITEMS`), and math/logic solvability validation in `validateCartridgeMath`.
  - [x] **4. Primitive 5 — `SEQUENCE_TRACK` (`schema.ts`, `referee.ts`, `src/components/scenes/SequenceTrackScene.tsx`):**
    - Support `layoutMode: "TIMELINE_RAIL"` (`boardGoal: { type: "EXACT_SEQUENCE_ORDER", orderedIds: string[] }`) and `layoutMode: "NUMBER_LINE"` (`min`, `max`, `step`, `tickFormat?: "decimal" | "fraction"`, draggable/tappable pins with `boardGoal: { type: "TARGET_LINE_POSITIONS", targets: Record<pinId, number> }` and `1e-4` step tolerance), plus 3-strike scaffold (`SHOW_SEQUENCE_HINTS`).
  - [x] **5. Concise Authoring Prompt & Documentation Sync (`src/lib/cartridge/builderPrompt.ts`, `docs/05-cartridge-authoring-guide.md`):**
    - Update `CARTRIDGE_BUILDER_PROMPT` with a compact reference table for `visualPack` and the new primitives so external LLMs can generate modules across any theme or topic without prompt bloat.

#### Phase 6A.5: 3-Mode Key 2 (`masteryCheck`), `Voice Silenced` Dock Ergonomics & `ISSUE-001` Grounding Fix ✅ COMPLETED
- **Status:** ✅ Completed (2026-11-18)
- **Recommended Model Tier:** 🧠 **Hydrogen / Argon (High)**
- **Deliverables:**
  - [x] **3-Mode `masteryCheck` Schema & Deterministic Key 2 Referee (`schema.ts`, `referee.ts`):** Added `OPEN_SOCRATIC | MULTIPLE_CHOICE | SHORT_INPUT` to `StagePlaybookSchema` (defaulting to `OPEN_SOCRATIC`), `evaluateKey2Deterministic()` with fraction/decimal normalizer, and `trapId` / `isCorrect` validation.
  - [x] **Context-Aware `TutorDock` & Strike Parity (`TutorDock.tsx`, `page.tsx`):** Rendered Diagnostic Choice Pills for `MULTIPLE_CHOICE`, promoted an inline keyboard input bar for `SHORT_INPUT` or `Voice Silenced`, added deterministic `BOARD_SOLVED` bypass, and wired Key 2 wrong-attempt strikes to the 3-Strike Scaffold & Living Profile deficit logger.
  - [x] **Resolved `ISSUE-001` Grounding & Header Pill (`referee.ts`, `builderPrompt.ts`, `page.tsx`, `06-issue-log.md`):** Added `[Screen Visuals: ...]` grounding notices for text-card primitives, updated `CARTRIDGE_BUILDER_PROMPT`, and fixed mid-word clipping on the top-bar cartridge switcher pill.

#### Phase 6B: `NODE_TREE_BUILDER` & `HOTSPOT_CANVAS` (Curated Built-In Diagram Templates) ✅ COMPLETED
- **Status:** ✅ Completed (2026-11-19)
- **Recommended Model Tier:** 🧠 **Hydrogen / Argon (High)**
- **Deliverables:**
  - [x] **Primitive 6 — `NODE_TREE_BUILDER` (`src/components/scenes/NodeTreeBuilderScene.tsx`, `schema.ts`, `referee.ts`):** Interactive branching `FACTOR_TREE` (with single-tap factor-pair pills and order-independent `VALID_PRIME_FACTORIZATION`) and `CONCEPT_TREE` (`TARGET_LEAF_SET`), plus `SHOW_TREE_SPLIT_HINT` 3-strike scaffold.
  - [x] **Primitive 7 — `HOTSPOT_CANVAS` (`src/lib/cartridge/hotspotTemplates.ts`, `src/components/scenes/HotspotCanvasScene.tsx`, `schema.ts`, `referee.ts`):** Locked to 3 curated label-free vector templates (`"coordinate-quadrant"`, `"us-colonies-regions"`, `"plant-cell"`) with strict `anchorId` validation, `LABEL_ON_ANCHOR` misconception triggers, `ALL_PINS_MATCHED` referee goal, and `HIGHLIGHT_UNMATCHED_PINS` scaffold.
  - [x] **Authoring Prompt & Documentation Sync (`builderPrompt.ts`, `docs/02`, `docs/04`, `docs/05`):** Updated the 7-primitive menu and exact `HOTSPOT_CANVAS` `anchorId` allowlists.

#### Phase 6C: Community Module Registry & Pluggable Voice Adapters
- **Recommended Model Tier:** ⚡ **Argon / Hydrogen (Medium)**
- **Deliverables:**
  - [ ] GitHub-backed Community Module Gallery (`registry.json`).
  - [ ] Pluggable Voice Adapters (open-source / low-latency TTS backends in `/api/voice`).
  - [ ] **Post-6B UX & Grounding Polish:** Resolve open items tracked in [docs/06-issue-log.md](./06-issue-log.md).

---

### Phase 7: Stage 0 Concept Theater ("I Do → We Do → You Do")

#### Phase 7A: Declarative `AI_STORYBOARD` Concept Theater (`introLesson`) ✅ COMPLETED
- **Status:** ✅ Completed (2026-11-20)
- **Recommended Model Tier:** 🧠 **Hydrogen (High)**
- **Deliverables:**
  - [x] **Schema & Math/Anchor Validator (`src/lib/cartridge/schema.ts`):** Added optional `introLesson` discriminated union (`AI_STORYBOARD`, `estimatedSeconds: 30..300`, `3..15` beats, `.max(500)` narration) and 8 visual templates (`CONCEPT_CALLOUT`, `COMPARE_CARDS`, `FRACTION_SLICE_DEMO`, `TREE_SPLIT_DEMO`, `NUMBER_LINE_DEMO`, `COORDINATE_WALK`, `TIMELINE_STEP_DEMO`, `DIAGRAM_SPOTLIGHT`) with `validateIntroLesson()` checks.
  - [x] **Concept Theater Component (`src/components/scenes/ConceptStoryboardScene.tsx`):** Implemented all 8 Framer Motion templates inside `resolveVisualPack()`, clickable beat progress bar, playback controls, `audioProgress` sync, and ~2.4s muted reveal.
  - [x] **Host Audio State Machine & Dock (`src/app/page.tsx`, `src/components/TutorDock.tsx`):** Added `activeView: "INTRO" | "STAGE"`, `0 Intro` stepper toggle preserving stage state across mid-exercise review, `speechEpochRef` TTS race guard, explicit `NotAllowedError` autoplay handling, Beat `N+1` audio prefetch, and Stage 0 playback dock controls.
  - [x] **Prompt, Docs & Consolidated Test Suite (`builderPrompt.ts`, `docs/05`, `scripts/verify-cartridges.mts`):** Synced authoring guide and consolidated Phase 6A, 6A.5, 6B, and 7A verification into `npm run test:cartridges`.

#### Phase 7A.5: Concept Theater Choreography, True Pause/Resume & Pacing Polish ✅ COMPLETED
- **Status:** ✅ Completed (2026-11-23)
- **Recommended Model Tier:** 🧠 **Hydrogen (High)**
- **Deliverables:**
  - [x] **True Pause/Resume, 60fps Audio Loop & Speed Toggle (`src/app/page.tsx`):** Replaced ~4fps `ontimeupdate` with a `requestAnimationFrame` audio progress loop, implemented true `audio.pause()` / `play()` (and `speechSynthesis` pause/resume) freezing progress in-place, added `0.75x / 0.95x / 1x` playback speed control (`default 0.95x`), bumped inter-beat breathing pauses (`1200ms` / `1500ms`), and added `whitespace-nowrap` to top-bar Stage Stepper pills.
  - [x] **Choreographed 8 Templates & De-duplicated Controls (`src/components/scenes/ConceptStoryboardScene.tsx`):** Removed duplicate `Prev` / `Play-Pause` / `Start Practice` buttons from the theater card (kept Speed + `Replay Beat` alongside `TutorDock` navigation), updated muted auto-reveal to `4.2s`, and refactored all 8 templates for continuous `0.0 → 0.90` staged choreography (active focus rings, animated SVG tree connectors, kinetic Bezier hop dots, continuous X/Y coordinate walk with step counters, and radar spotlight pulses).
  - [x] **Show, Don't Tell Authoring Upgrade (`builderPrompt.ts`, `docs/05`):** Updated authoring rules to enforce 1 micro-action per beat (`15–28` words, `6–8` beats, `...` / `—` pauses) and forbid `CONCEPT_CALLOUT` whenever a spatial/numeric/diagram template applies.

#### Phase 7B: Human Video Intro Mode (`HUMAN_VIDEO` — YouTube & Safe Video Clips) ✅ COMPLETED
- **Status:** ✅ Completed (2026-11-23)
- **Recommended Model Tier:** ⚡ **Argon / Hydrogen (Medium)**
- **Deliverables:**
  - [x] **YouTube URL Parser & `HUMAN_VIDEO` Schema (`src/lib/cartridge/videoUrl.ts`, `src/lib/cartridge/schema.ts`):** Added `HumanVideoIntroSchema` to `IntroLessonSchema` (`estimatedSeconds: 15..300`, optional `startSec`/`endSec` clip bounds, `coachPrompt`, `keyTakeaways[]`), normalizing `watch?v=`, `youtu.be/`, `shorts/`, and `embed/` links to `youtube-nocookie.com/embed/<id>` while rejecting unsafe URLs and invalid clip bounds.
  - [x] **Video Theater & Silent Coach Wiring (`src/components/scenes/HumanVideoScene.tsx`, `src/app/page.tsx`, `src/components/TutorDock.tsx`):** Rendered 16:9 privacy-enhanced YouTube embed (with `cc_load_policy=1` when `Voice Silenced` is checked, fallback `"Open clip on YouTube ↗"` link, and Key Takeaways), kept Coach Mia's TTS silent during video playback, and simplified `TutorDock` to the adaptive `Start Practice →` / `Back to Stage N →` exit button.
  - [x] **Prompt, Docs & Consolidated Tests (`builderPrompt.ts`, `docs/02`, `docs/05`, `scripts/verify-cartridges.mts`):** Documented `HUMAN_VIDEO` and added YouTube/clip verification assertions to `npm run test:cartridges`.

#### Phase 7C: Stage 0 Interactive Q&A ("Pause & Ask Coach") & Video Chapters ✅ COMPLETED
- **Status:** ✅ Completed (2026-11-23)
- **Recommended Model Tier:** 🧠 **Hydrogen (High)**
- **Deliverables:**
  - [x] **Stage 0 Q&A Prompt & API Support (`src/lib/cartridge/promptBuilder.ts`, `src/lib/cartridge/referee.ts`, `src/lib/cartridge/scriptedFallback.ts`, `src/app/api/tutor/route.ts`):** Added `IntroTurnContext`, `serializeIntroBeatVisual()`, `buildIntroSystemPrompt()`, `evaluateIntroScriptedFallback()`, and `evaluateComprehensionCheck()`, allowing `/api/tutor` to answer Stage 0 questions without Stage 1's `primitiveState` or spoilers.
  - [x] **Video Chapters & Comprehension Check Schema (`src/lib/cartridge/schema.ts`, `src/lib/cartridge/videoUrl.ts`):** Added `chapters[]` (validated within clip `[startSec, endSec)`) and optional `comprehensionCheck` to `HumanVideoIntroSchema`.
  - [x] **Pause & Ask Coach UI (`src/app/page.tsx`, `src/components/TutorDock.tsx`, `src/components/scenes/HumanVideoScene.tsx`):** Re-enabled Mic & `"Ask Coach"` input during Stage 0 (auto-pausing `AI_STORYBOARD` in-place, storing `introMessages` separately from Stage 1, rendering clickable YouTube chapter jump pills, and displaying non-blocking `comprehensionCheck` pills/input).
  - [x] **Prompt, Docs & Verification (`builderPrompt.ts`, `docs/02`, `docs/05`, `scripts/verify-cartridges.mts`):** Synced authoring docs and added Phase 7C schema/prompt/comprehension checks to `npm run test:cartridges`.

#### Phase 7C.5: `YT.Player` Theater Upgrade, End-Screen Shield & Quick-Check Header ✅ COMPLETED
- **Status:** ✅ Completed (2026-11-24)
- **Recommended Model Tier:** 🧠 **Hydrogen (High)**
- **Deliverables:**
  - [x] **Official `YT.Player` Integration & End-Screen Distraction Shield (`src/components/scenes/HumanVideoScene.tsx`):** Switched YouTube playback to `YT.Player` (`youtube-nocookie.com`) with ~250ms timestamp polling, automatic End-Screen Shield at `endSec` / `ENDED` (`Replay Clip` + `Start Practice →`), `↺ 10s` rewind & `0.85x / 1x / 1.25x` speed bar, embed-error fallback, and `cleanChapterLabel()` duplicate-timestamp stripping.
  - [x] **Comprehension Question Header & Auto-Pause Timestamp Context (`src/lib/cartridge/schema.ts`, `src/components/TutorDock.tsx`, `src/lib/cartridge/promptBuilder.ts`, `src/app/page.tsx`):** Added optional `question` to `MasteryCheckSchema` rendered directly above A/B/C pills / input, and wired `HumanVideoHandle.pauseVideo()` + `currentTimeSec` into `IntroTurnContext` whenever the student taps Mic or `"Ask Coach"`.

---

### Phase 8: Interactive Video Learning Loop ("Pause & Predict" + Practice Video Peek)

#### Phase 8A: Mid-Video Checkpoints & Stage 1+ Floating "Video Peek" PiP ✅ COMPLETED
- **Status:** ✅ Completed (2026-11-24)
- **Recommended Model Tier:** ⚡ **Argon / Hydrogen (Medium)**
- **Deliverables:**
  - [x] **Schema & Time-Bound Validation (`src/lib/cartridge/schema.ts`):** Added `checkpoints[]` (`VideoCheckpointSchema`, max 3 per `HUMAN_VIDEO`) and optional `videoPeekSec` on `StagePlaybookSchema` and `TrapCardSchema`, validated inside `[startSec ?? 0, endSec)`.
  - [x] **Mid-Video "Pause & Predict" Checkpoints (`src/components/scenes/HumanVideoScene.tsx`):** Auto-pauses playback once per checkpoint when crossing `checkpoint.timeSec`, shows instant prediction feedback, and resumes playback smoothly on `Continue Video ▶`.
  - [x] **Stage 1+ Floating "Video Peek" PiP (`src/components/VideoPeekPip.tsx`, `src/components/TutorDock.tsx`, `src/app/page.tsx`):** Surfacing a **`▶ Peek at M:SS`** pill in `TutorDock` on hints, traps, and 3-Strike scaffolds that opens a compact 25-second floating PiP player without resetting board progress.
  - [x] **Prompt, Docs & Verification (`builderPrompt.ts`, `docs/02`, `docs/05`, `scripts/verify-cartridges.mts`):** Synced authoring docs and added Phase 8A checkpoint and `videoPeekSec` assertions to `npm run test:cartridges`.

---

### Phase 9: Learning Tracks MVP (`public/content/` Catalog, `TrackCatalogRepository` & PDF Attachments) ✅ COMPLETED
- **Status:** ✅ Completed (2026-11-25)
- **Recommended Model Tier:** 🧠 **Hydrogen (High)** for `TrackSpec` schema, `TrackCatalogRepository` + Draft Sandbox merge, and build-time validation; ⚡ **Argon / Hydrogen (Medium)** for Track Browser & PDF Drawer/View UI once contracts are locked.
- **Goal:** Launch curated multi-module **Learning Tracks** (starting with the **Skill Sprint** format) with bundled printable **PDF attachments** served publicly from `public/content/` behind `TrackCatalogRepository`, while preserving the `localStorage` **Local Draft Sandbox** for playtesting external `.tutor.json` drafts.
- **Deliverables:**
  - [x] **1. Track Schema & Safe PDF URL Validation (`src/lib/cartridge/trackSchema.ts`):**
    - Define `TrackSpecSchema` (`schemaVersion: "1.0"`, `format: "skill-sprint"`, `manifest`, `moduleIds[]`, `pdfs[]`) and `TrackCatalogIndexSchema` (`catalog.json`).
    - Enforce safe PDF URL validation accepting both repo-relative `/content/...` `.pdf` paths and external `https://` URLs (rejecting `javascript:`, `data:`, and unsafe protocols).
  - [x] **2. `TrackCatalogRepository` & Local Draft Sandbox (`src/lib/cartridge/trackRepository.ts`, `src/lib/cartridge/libraryStore.ts`, `src/lib/cartridge/curriculumStore.ts`):**
    - Implement `listTracks()`, `getTrack(id)`, `getModule(id)`, and `listModuleSummaries()` fetching `/content/catalog.json` and lazy-loading `/content/modules/<id>.tutor.json` with in-memory caching.
    - Merge `localStorage` (`loadCustomCartridges()`) as a **Local Draft Sandbox** with draft-first override precedence so imported `.tutor.json` drafts resolve seamlessly alongside published `public/content/` modules.
  - [x] **3. Initial `public/content/` Launch Assets & Build-Time Validation (`public/content/**`, `scripts/verify-cartridges.mts`):**
    - Populate `public/content/catalog.json`, mirror launch modules into `public/content/modules/`, and add the starter **Fraction Foundations Sprint** Track with a printable `.pdf` under `public/content/tracks/fraction-foundations/pdfs/`.
    - Extend `npm run test:cartridges` to validate `catalog.json`, every `TrackSpec`, every referenced `moduleId`, assert zero orphan `.tutor.json` files in `public/content/modules/`, and verify every local `/content/...` PDF file exists on disk.
  - [x] **4. Track Browser, Track Runner Header & Non-Destructive PDF UI (`src/components/ModuleLibraryModal.tsx`, `src/app/page.tsx`, `src/lib/profile/profileStore.ts`):**
    - Add a **Learning Tracks** tab inside `ModuleLibraryModal` showing launch Tracks, step-by-step module progress per active profile, **Start / Continue Track** actions, and non-destructive **View PDF** (`target="_blank" rel="noopener noreferrer"`) + **Download** links.
    - Wire active Track context and PDF quick-links in `src/app/page.tsx` so finishing a module inside a Track offers **Next in [Track Title] →**.

#### Phase 9.5: Track UX, Smart Resume & Kid/Admin Separation Polish ✅ COMPLETED
- **Status:** ✅ Completed (2026-11-25)
- **Recommended Model Tier:** 🧠 **Hydrogen (High)**
- **Deliverables:**
  - [x] **Kid Workspace vs. `⚙️ Parent / Admin` Menu (`src/app/page.tsx`, `src/components/ModuleLibraryModal.tsx`):** Tucked `API Keys`, `Restart Module`, `Creator / Admin Mode` toggle, `Draft Sandbox / Import`, `How to Create a Module`, standalone quick-switchers, and footer TTS/Director telemetry behind a single `⚙️` header menu.
  - [x] **Unmistakable Track Cockpit Header (`src/app/page.tsx`):** Auto-attached the starter Track on initial load and rendered a Track Cockpit header with Track artwork/title, segmented clickable step nodes, `Field Guide PDF` button, and nested active module + challenge pills.
  - [x] **Decluttered Track Browser, Per-Stage Completion & Redo (`src/lib/profile/profileStore.ts`, `src/components/ModuleLibraryModal.tsx`):** Added `completedStageIds[]` persistence, green `✓` badges on completed stages and Track steps, unwrapped step titles, and clickable Redo navigation on all completed items.
  - [x] **Smart Auto-Resume, `Skip →` Guardrail & Auto-Advance (`src/app/page.tsx`, `src/components/TutorDock.tsx`):** Implemented `getNextUncompletedModuleId()` and `getResumeStageNumber()`, added a subtle `Skip →` control (which advances to the next Track step on a final stage without falsely marking completion), and added 3.2s celebratory auto-advance with `Go Now` / `Stay & Redo` controls.
  - [x] **Verification (`scripts/verify-cartridges.mts`):** Added unit assertions for `completedStageIds`, smart resume, and skip-safe completion.

#### Phase 9.6: Layout & Visual Hierarchy Upgrade (2-Column Split Studio & Top Mission Banner) ✅ COMPLETED
- **Status:** ✅ Completed (2026-11-25)
- **Recommended Model Tier:** ⚡ **Argon / Hydrogen (Medium)**
- **Deliverables:**
  - [x] **Static Top-of-Canvas Mission Banner (`src/app/page.tsx`):** Pinned `activeStage.playbook.initialSpeech` (or `introLesson.coachPrompt`) prominently above the stage workspace (`18px–20px` semibold) so the primary challenge stays visible even as Coach Mia updates.
  - [x] **Wide-Screen 2-Column Split Studio (`src/app/page.tsx`, `src/components/TutorDock.tsx`):** Expanded layout to `max-w-[1360px]` with a responsive `lg:grid-cols-12` split (~66% left workspace + ~34% sticky right `TutorDock` Coach Sidebar), preserving vertical stacking on screens `< 1024px`.
  - [x] **Deduplicated `Check My Work` (`src/components/scenes/FractionSortingPlate.tsx`, `src/components/TutorDock.tsx`):** Removed the duplicate board-level Check button so `TutorDock` serves as the single consistent `Check My Work` trigger across all 7 primitives.

#### Phase 9.7: Local Parent Family Hub & Per-Child Track Assignment ✅ COMPLETED
- **Status:** ✅ Completed (2026-11-27)
- **Recommended Model Tier:** ⚡ **Argon / Hydrogen (Medium)**
- **Deliverables:**
  - [x] **Per-Child Track Assignment Schema & Helpers (`src/lib/profile/profileStore.ts`):** Added `assignedTrackIds` and `activeTrackId` to `ChildProfileSchema`, plus `getAssignedTracksForProfile()`, `resolveProfileActiveTrack()`, `applyTrackAssignment()`, `assignTrackToChild()`, `unassignTrackFromChild()`, and `setChildActiveTrack()`.
  - [x] **Parent Family Hub (`src/components/ParentHubModal.tsx`):** Added `⚙️ → Parent Family Hub` with side-by-side child cards, add/edit/reset/delete controls, per-child published Track assignment toggles, active Track selection, and step-by-step module/stage completion breakdown.
  - [x] **Kid-Friendly Switcher & Scoped Library (`src/components/ProfileModal.tsx`, `src/components/ModuleLibraryModal.tsx`, `src/app/page.tsx`):** Streamlined `ProfileModal` into a kid-safe `"Who's Learning?"` switcher, scoped `ModuleLibraryModal` to each child's assigned Tracks in kid mode, and auto-switched/resumed each child's own `activeTrackId`.
  - [x] **Verification (`scripts/verify-cartridges.mts`):** Added unit assertions for `assignedTrackIds` backward compatibility, assign/unassign helpers, per-child Track filtering, and `activeTrackId` fallback behavior.

#### Phase 9.8: Unified Admin Console & Local Track Builder (`localStorage` Bridge to Shared DB) ✅ COMPLETED
- **Status:** ✅ Completed (2026-11-27)
- **Recommended Model Tier:** 🧠 **Hydrogen (High)** *(touches `TrackCatalogRepository` Track Sandbox merge/override/delete semantics, `TrackSpec` validation & `catalog.json` export, `profileStore` cleanup on Track delete, and a unified 3-tab Admin Console)*
- **Goal:** Provide a unified, no-PIN pre-deployment Admin Console where the admin can inspect Learners, create/edit/delete Tracks (composing both published and standalone imported modules + PDF attachments), and inspect/manage every module's Track membership, backed by a `localStorage` Track Sandbox inside `TrackCatalogRepository` + `catalog.json` export until Phase 12 connects a shared database and Auth/Permissions.
- **Deliverables:**
  - [x] **1. Local Track Sandbox & `TrackCatalogRepository` Merge (`src/lib/cartridge/trackSandboxStore.ts`, `src/lib/cartridge/trackRepository.ts`):**
    - Add `localStorage` storage (`wondermath_admin_tracks_v1`) for admin-created/edited `TrackSpec` entries and hidden/deleted published track IDs (`deletedTrackIds[]`).
    - Merge local Track overrides/creations and deletions cleanly inside `TrackCatalogRepository.listTracks()` / `getTrack()`, annotate source status (`published`, `local_draft`, `local_override`), and add `buildExportableCatalogIndex()` generating a schema-valid `TrackCatalogIndex` snapshot.
  - [x] **2. Unified 3-Tab Admin Console (`src/components/AdminConsoleModal.tsx`, `src/components/admin/*`, `src/app/page.tsx`):**
    - **Tab 1 — Overview & Learners:** Preserve and refine all child management (add/edit/reset/delete child, assign/unassign both published and admin-created Tracks, set active Track, inspect step completion & struggle targets, "Open as [Child]"), plus quick admin summary stats (Tracks, Modules, Learners).
    - **Tab 2 — Tracks (Create / Edit / Compose / Delete):** List all Tracks with step counts, PDF counts, source badge, and learner assignment counts; provide an interactive Track Builder form to create/edit a Track (`id`, `title`, `subtitle`, `description`, `icon`, `gradeLevel`, `subject`, `estimatedMinutes`, `tags`), add/remove/reorder `moduleIds[]` from the full module pool (published + local drafts), attach/remove `pdfs[]` (validated via `isSafePdfUrl`), delete local Tracks (or hide/restore published Tracks), and export `catalog.json` / individual Track JSON.
    - **Tab 3 — Modules (Membership & Sandbox):** List all modules (published + local drafts), show **Track Membership badges** (which Tracks reference each module vs. **Standalone**), one-click **"Add to Track"** selector, import/paste/export/delete `.tutor.json` drafts, and inline Chapter/Order/Skills metadata editing.
  - [x] **3. Verification (`scripts/verify-cartridges.mts`):**
    - Add unit assertions for Track Sandbox merge priority (`local_override` > `published`, `deletedTrackIds` exclusion), pure Track module reorder/attach helpers, `catalog.json` export validation against `TrackCatalogIndexSchema`, and safe profile assignment cleanup when a Track is deleted.
- **Verification Criteria:**
  - `npm run test:cartridges`, `npx tsc --noEmit`, and `npm run build` pass with zero errors.
  - Admin can create a new Track containing a mix of published and newly imported standalone `.tutor.json` modules, assign it to a child, play through it in the Track Cockpit, edit/reorder/delete it, and export a schema-valid `catalog.json`.
  - No PIN gate blocks the Admin Console prior to deployment; kid-facing `ProfileModal` and `ModuleLibraryModal` (when Admin Mode is OFF) remain clean and scoped to assigned Tracks.
- **Deferred Pre-Deployment Note:** Remember to update **Phase 12** (`Postgres + Auth/RBAC + Object Storage`) so admin-created Tracks & modules persist globally for all users' families upon deployment.

---

### Phase 10: Teaching Loop, `PAPER_CHECKPOINT` Steps & Session Diagnostic Inspector ✅ COMPLETED
- **Status:** ✅ Completed (2026-11-30)
- **Recommended Model Tier:** 🧠 **Hydrogen (High)** *(touches `TrackSpec` schema extension, Session Log storage/inspector architecture, Socratic prompt pacing, and lightweight Quick-Check fluency reps)*
- **Goal:** Make lessons measurably effective and debuggable—without falling into an 8th canvas-primitive rabbit hole—by pairing real pencil-and-paper math checkpoints with Coach Mia debriefs, lightweight fluency reps, and an Admin Session Inspector.
- **Deliverables:**
  - [x] **1. Session Log & Transcript Inspector (`src/lib/diagnostics/sessionLogStore.ts`, `src/components/admin/AdminSessionsTab.tsx`, `src/app/page.tsx`):**
    - Automatically record lightweight per-session telemetry in `localStorage` (child profile, Track/module/stage, time-on-stage, wrong check strikes, trap cards triggered, and compact Coach Mia / student turn transcripts, capped at 40 sessions with `visibilitychange` / `pagehide` Safari flush).
    - Added a **Sessions** view in the Admin Console (plus `⚙️ → Session Logs Inspector` shortcut) to inspect recent sessions, pinpoint stall/strike hotspots, clear old logs, **Share / Copy JSON** (`navigator.share` with clipboard fallback), and **Download .json**.
  - [x] **2. `PAPER_CHECKPOINT` Track Step (`src/lib/cartridge/trackSchema.ts`, `src/components/scenes/PaperCheckpointScene.tsx`, `src/app/page.tsx`, `src/components/admin/AdminTracksTab.tsx`):**
    - Extended `TrackSpec` backward-compatibly with `steps[]` to support hybrid `PAPER_CHECKPOINT` steps referencing a printable Field Guide PDF / worksheet page, clear pencil-and-paper mission instructions, structured debrief (`OPEN_SOCRATIC` / `MULTIPLE_CHOICE` / `SHORT_INPUT`), and full `sessionLogStore` parity.
    - Held the line at the existing 7 interactive canvas primitives.
  - [x] **3. Coach Mia Pacing & Lightweight Quick-Check Fluency Reps (`src/lib/cartridge/promptBuilder.ts`, `src/lib/cartridge/schema.ts`, `src/lib/cartridge/referee.ts`, `src/components/TutorDock.tsx`):**
    - Tightened Coach Mia's Socratic brevity (<= 30 words / at most 1 question per turn, concrete-first rule), added Stage 0 → Stage 1 bridge context, and added optional `transferPrompt` on `StagePlaybookSchema`.
    - Added optional `fluencyReps[]` (`1..4` rapid-fire deterministic `MULTIPLE_CHOICE` / `SHORT_INPUT` Quick Checks) stepped sequentially in `TutorDock` after Key 1 passes, plus synced `CARTRIDGE_BUILDER_PROMPT` and [docs/05-cartridge-authoring-guide.md](./05-cartridge-authoring-guide.md).
  - [x] **4. Verification (`scripts/verify-cartridges.mts`):**
    - Added unit assertions for Session Log caps/exports (Phase 10A), `PAPER_CHECKPOINT` Track steps & debriefs (Phase 10B), and `fluencyReps[]` / Socratic pacing prompts (Phase 10C).
- **Verification Criteria:**
  - `npm run test:cartridges`, `npx tsc --noEmit`, and `npm run build` pass with zero errors.
  - Admin can complete a lesson, open the Session Inspector, review exact strikes/transcripts, and share/copy/download a valid Session Log JSON.
  - A Track containing both `.tutor.json` modules and a `PAPER_CHECKPOINT` step plays seamlessly in the Track Cockpit with completion tracking.

---

### Phase 10.5: Modal-to-Route Architecture Refactor (`/` + `/tracks` + `/admin/*`) ✅ COMPLETED
- **Status:** ✅ Completed (2026-12-07)
- **Recommended Model Tier:** 🧠 **Hydrogen (High)** *(shared `AppWorkspaceProvider`, deep-link boot priority, and unmount telemetry/audio teardown)* + ⚡ **Argon / Hydrogen (Medium)** *(route shells)*
- **Goal:** Replace full-screen multi-tab management modals (`AdminConsoleModal`, `ModuleLibraryModal`) with dedicated Next.js App Router pages while keeping `/` as a distraction-free Student Learning Studio and reserving modals/popovers for lightweight single-purpose actions.
- **Deliverables:**
  - [x] **1. Shared State & Global Dialogs (`src/providers/AppWorkspaceProvider.tsx`, `src/components/ApiKeysDialog.tsx`, `src/app/layout.tsx`):** Extracted Tier-A workspace state (`profiles`, `catalogIndex`, `trackSandbox`, `customCartridges`, `curriculumOverrides`, `sessionLogs`, preferences, API keys, `storage` cross-tab sync, and cross-store cascades) into `AppWorkspaceProvider` and mounted `ApiKeysDialog` globally.
  - [x] **2. Standalone `/admin/*` Route Tree (`src/app/admin/layout.tsx`, `src/app/admin/{page,learners,tracks,modules,sessions,guide}/page.tsx`, `src/components/admin/CreatorCheatSheet.tsx`):** Migrated all Admin tabs to URL-driven routes (`/admin` → `/admin/learners`), consolidated `.tutor.json` draft authoring into `/admin/modules` (with Pizza Party sample loader) and `/admin/guide`, and retired `AdminConsoleModal.tsx`.
  - [x] **3. Kid-Safe `/tracks` Library & Shared `AdminMenuPopover` (`src/app/tracks/page.tsx`, `src/components/AdminMenuPopover.tsx`):** Created standalone `/tracks` scoped to assigned Tracks in Kid Mode with dynamic learner switching and PDF links, and retired `ModuleLibraryModal.tsx`.
  - [x] **4. Deep-Linking, URL Sync & Unmount Cleanup (`src/app/page.tsx`):** Wrapped Student Studio in `<Suspense>`, gave `?module=&standalone=`, `?track=&checkpoint=`, `?track=&module=`, and `?track=` strict precedence over default boot auto-resume (zero flash / double-audio), synced active coordinates via `router.replace()`, and flushed stage telemetry + aborted active TTS/STT/timers on unmount.
- **Verification Criteria:**
  - `npm run test:cartridges` (19/19), `npx tsc --noEmit`, and `npm run build` (13/13 routes) pass with zero errors.

---

### Phase 11: User Flow Architecture, Tablet Ergonomics, Household Deploy & Stage 0 Media Theater 🟡 IN PROGRESS (11A ✅; 11B Gate ✅ / Deploy Ready; 11C Built ✅)
- **Status:** 🟡 Phase 11A Completed (2026-12-07); Phase 11B Security Gate & Build Verified (2026-12-09 — Ready for Vercel Deploy); Phase 11C Scoped (ADR-017)
- **Recommended Model Tier:** 🧠 **Hydrogen (High)** *(for `/studio` audio/boot state refactoring, shared `HTMLAudioElement` unlock, playtest isolation, and middleware/rate-limit security)* + ⚡ **Argon / Hydrogen (Medium)** *(for `/` Lobby, `/home` Kid Dashboard, PIN modal, and iPad primitive ergonomics)*
- **Goal:** Ship a calm, kid-safe user flow (`/` Lobby → `/home` Kid Dashboard → silent-on-mount `/studio`) and live Vercel deployment of the static `public/content/` catalog so the author's daughters can learn independently on iPads at home—generating clean Session Inspector data before building multi-family auth and cloud databases.
- **Deliverables:**
  - [x] **1. Household Lobby (`/`), Unified Kid Home (`/home`) & Studio Move (`/studio`):** *(Phase 11A)*
    - Converted `src/app/page.tsx` into the calm, zero-audio **Household Lobby** (`"Who's Learning Today?"` learner cards + `Parent Console 🔒` button).
    - Created `src/app/home/page.tsx` as the unified **Kid Home Dashboard** (hero **"Up Next"** resume card, **Mastered Skills / Trophies** strip, and scoped **Assigned Tracks** shelf with printable PDFs), and redirected `src/app/tracks/page.tsx` → `/home`.
    - Moved the Active Learning Studio from `src/app/page.tsx` to `src/app/studio/page.tsx` (updating internal links across `/admin/*`, `AdminMenuPopover`, and `router.replace('/studio?...')`), returning cleanly to `/home` on module/Track completion.
  - [x] **2. Shared `<audio>` Unlock, Silent-on-Mount Studio & Playtest Isolation (`AppWorkspaceProvider`, `/studio`, `/admin/modules`):** *(Phase 11A)*
    - Added singleton `HTMLAudioElement` unlock (`unlockSharedAudio()` / `getSharedAudioElement()`) inside `AppWorkspaceProvider` triggered synchronously on `/home` launch taps, while keeping `/studio` **silent on initial mount** until an explicit user tap (`Play Lesson`, `Check My Work`, or `Mic`).
    - Upgraded `/admin/modules` launch to `/studio?module=<id>&playtest=1`, rendered a `"Draft Playtest Mode"` banner with `"← Back to Modules"`, and bypassed all `profileStore` and `sessionLogStore` writes during playtest mode.
  - [x] **3. iPad Touch Ergonomics, Voice Recovery & 4-Digit Admin PIN Gate (`src/components/scenes/**`, `src/components/AdminPinDialog.tsx`, `src/app/admin/layout.tsx`, `AdminMenuPopover.tsx`, `TutorDock.tsx`):** *(Phase 11A)*
    - Hardened `44px+` touch targets and `touch-manipulation` responsiveness across `HotspotCanvasScene`, `SequenceTrackScene`, `BucketClassifierScene`, `FractionSortingPlate`, `ConceptStoryboardScene`, and `TutorDock`.
    - Added graceful STT error recovery (`micFeedback`) in `/studio` + `TutorDock` and clean completion/home-return cards.
    - Guarded `src/app/admin/layout.tsx` (`/admin/*`) plus `Creator / Admin Mode` and `API Keys` in `AdminMenuPopover` behind a **4-digit Parent/Admin PIN** (`NEXT_PUBLIC_ADMIN_PIN`, default `"1234"`, stored in `sessionStorage`), and updated `"Open as [Child]"` in `/admin/learners` to clear the unlocked PIN state & Admin Mode before routing to `/home`.
  - [x] **4. Household Security Gate & API Abuse Protection (`src/middleware.ts`, `src/app/unlock/page.tsx`, `src/app/api/auth/unlock/route.ts`, `src/lib/security/*`, `src/app/api/tutor/route.ts`, `src/app/api/voice/route.ts`, `src/app/studio/page.tsx`):** *(Phase 11B)*
    - Protected app routes and `/api/tutor` / `/api/voice` with an Edge-safe HMAC-SHA256 HTTP-only **Household Access Passcode** cookie (`HOUSEHOLD_PASSCODE`, bypassed locally when unset; strict `401` + `/unlock` redirect when set), excluded `/content/` from `middleware.ts` matcher so static PDFs and Phase 11C `.mp4` media preserve native `206 Partial Content` Range support, added per-IP/session rate limiting (`429` + `Retry-After`) across `/api/auth/unlock`, `/api/tutor`, and `/api/voice`, and added graceful `401`/`429` handling in `/studio`.
  - [ ] **5. Flagship Catalog Publish & Vercel Deploy (`public/content/**`, `.env.example`):** *(Phase 11B)*
    - Added `.env.example` and verified the launch **Fraction Foundations Sprint** catalog (`oranges`, `bars`, `pizza-party-fractions`, `fraction-field-guide.pdf`) + `206` Range headers; ready for live Vercel deploy and real iPad end-to-end verification.
- **Verification Criteria:**
  - `npm run test:cartridges`, `npx tsc --noEmit`, and `npm run build` pass with zero errors.
  - Opening `/` shows the silent Household Lobby; tapping a child opens silent `/home`; tapping a lesson unlocks shared audio and opens silent-on-mount `/studio`; finishing returns cleanly to `/home`.
  - Launching `?playtest=1` from `/admin/modules` shows the Draft Playtest banner and leaves `profileStore` and `sessionLogStore` untouched; `"Open as [Child]"` re-locks the Admin PIN before routing to `/home`.
  - Unauthenticated direct requests to `/api/tutor` and `/api/voice` without the Household Passcode cookie (or BYOK override, if enabled) are rejected (`401`) and excessive requests return `429`.
  - Daughters can open the live URL on an iPad, unlock once, pick their profile, play Tracks smoothly via touch + voice/Read-Along, and cannot enter `/admin/*` or flip Admin Mode/API Keys without the 4-digit PIN.

---

### Phase 11C: Offline Stage 0 Media Pipeline & `THEATER_BUNDLE` Player Upgrade (Resolves `ISSUE-004`) ✅ BUILT (Ready for iPad Verification)
- **Status:** ✅ Part 1 & Part 2 Built and Verified (2026-12-10) — Ready for iPad Safari Playtest Verification
- **Recommended Model Tier:** 🧠 **Hydrogen (High)** for `THEATER_BUNDLE` & `TheaterManifestSchema` contracts, `MediaTheaterScene.tsx`, `/studio` & `VideoPeekPip` integration, and `verify-cartridges.mts` checks; ⚡ **Argon / Hydrogen (Medium)** for `.agents/skills/` art-direction skill, isolated `tools/theater-pipeline/` Remotion/TTS/manifest builder, and the `nb-00-number-sense-superpower` vertical slice.
- **Goal:** Resolve `ISSUE-004` (Stage 0 visual-to-mental-model mismatch, abstract-before-concrete pacing, and runtime TTS latency) by upgrading Stage 0 to play offline-rendered, layer-first Remotion motion explainers (`one continuous chaptered .mp4` + `manifest.json` + React checkpoint/Read-Along overlays) at `$0` Stage 0 API cost while keeping runtime complexity minimal and iPad Safari playback rock-solid.
- **Deliverables:**
  - [x] **1. `THEATER_BUNDLE` & `TheaterManifestSchema` (`src/lib/cartridge/schema.ts`, `src/lib/cartridge/theaterManifest.ts`, `scripts/verify-cartridges.mts`):**
    - Added `TheaterBundleIntroSchema` (`type: "THEATER_BUNDLE"`, `manifestUrl`, optional `title`/`estimatedSeconds`/`visualPack`/`coachPrompt`/`keyTakeaways`/`comprehensionCheck`) to `IntroLessonSchema`, keeping `AI_STORYBOARD` and `HUMAN_VIDEO` 100% backward-compatible.
    - Defined `TheaterManifestSchema` (`schemaVersion: "1.0"`, `moduleId`, `mediaSrc`, `durationSec`, optional `captionsVttUrl`, ordered `beats[]` with `{ id, startSec, endSec, headline, narration, visualSummary }`, and `checkpoints[]`) plus cached `loadTheaterManifest()`.
    - Extended `npm run test:cartridges` to validate `THEATER_BUNDLE` manifest paths, beat/checkpoint timestamp bounds, prompt grounding, and on-disk `.mp4`/manifest presence under `public/content/media/<moduleId>/`.
  - [x] **2. Dedicated `MediaTheaterScene.tsx`, `/studio` Wiring & `VideoPeekPip` Reuse (`src/components/scenes/MediaTheaterScene.tsx`, `src/app/studio/page.tsx`, `src/components/TutorDock.tsx`, `src/components/VideoPeekPip.tsx`, `src/lib/cartridge/promptBuilder.ts`, `src/lib/cartridge/scriptedFallback.ts`):**
    - Built self-contained `MediaTheaterScene.tsx` around a single `<video playsInline>` element (keeping high-frequency playback time local to avoid 60fps `studio/page.tsx` re-renders), with clickable segmented beat progress (`Beat X of N`), `Prev` / `10s` / `Play-Pause` / `Replay Beat` / `Next Beat`, `0.75x / 0.95x / 1x` speed control, manifest-driven `Pause & Predict` checkpoint overlays, and `Voice Silenced` Read-Along captions + beat transcript sync.
    - Exposed `useImperativeHandle` (`pause()`, `getIntroTurnContext()`) wired into `/studio` "Pause & Ask Coach" (`buildIntroSystemPrompt` grounded by beat `headline`, `narration`, and `visualSummary`), upgraded `VideoPeekPip` to seek into `THEATER_BUNDLE` `.mp4` clips from Stage 1+, and kept `?playtest=1` Stage 0 checkpoints read-only.
  - [x] **3. Reusable Stage 0 Art-Direction Skill & Isolated Offline Pipeline (`.agents/skills/author-theater-lesson/SKILL.md`, `tools/theater-pipeline/`, `tsconfig.json`, `.vercelignore`):**
    - Documented WonderMath's visual art direction (grid-paper background, tactile snap-cube/ten-frame layers, Nano Banana 3 `assetSlots`, Coach Mia poses, easing) and `ISSUE-004` concrete-first rules in `.agents/skills/author-theater-lesson/SKILL.md`.
    - Isolated `tools/` in `tsconfig.json` and `.vercelignore`, and scaffolded `tools/theater-pipeline/` with Remotion `<Sequence>` components, `.env.local` TTS + macOS `say` fallback (`tts.ts`), Remotion-bundled `ffprobe`/`ffmpeg` timing + `+faststart` encoding (`build-bundle.ts`), and `manifest.json` / `captions.vtt` emission into `public/content/media/<moduleId>/`.
  - [x] **4. `nb-00-number-sense-superpower` Vertical Slice (`public/content/modules/nb-00-number-sense-superpower.tutor.json`, `public/content/media/nb-00-number-sense-superpower/`, `public/content/catalog.json`):**
    - Authored and validated `nb-00-number-sense-superpower.tutor.json` (`THEATER_BUNDLE` Stage 0 + `BUCKET_CLASSIFIER`, `SEQUENCE_TRACK` number line, and `BOSS_ERROR_WHITEBOARD` with `videoPeekSec` links), rendered `lesson.mp4` (4.64 MB, 85.7s, 8 beats, 3 `Pause & Predict` checkpoints) + `manifest.json` + `captions.vtt`, and published the `"number-sense"` Track in `public/content/catalog.json`.
- **Verification Criteria:**
  - `npm run test:cartridges`, `npx tsc --noEmit`, and `npm run build` pass cleanly with `tools/theater-pipeline/` isolated from the Next.js build.
  - Stage 0 plays smoothly across beat boundaries without black flashes, gesture-unlock loss, or audio/animation drift on iPad Safari at `0.75x`, `0.95x`, and `1x`.
  - Pausing mid-beat and asking Coach Mia injects the active beat's `headline`, `narration`, and `visualSummary`; toggling `Voice Silenced` switches cleanly to synced Read-Along captions with zero `/api/voice` calls.

---

### Phase 12: Multi-Family Cloud Backend, Shared DB Catalog & Auth/RBAC
- **Status:** ⏳ Planned (Multi-Family Beta Launch Milestone)
- **Recommended Model Tier:** 🧠 **Hydrogen (High)** *(database schema, Auth/RBAC policies, repository adapters, and migration scripts)*
- **Goal:** Graduate from a household static deploy + `localStorage` to a multi-family web app where admin-published Tracks/modules live in a shared database and families sync learner progress and Session Logs seamlessly across devices.
- **Deliverables:**
  - [ ] **1. Postgres & Object Storage Adapters (`TrackCatalogRepository`, `ProfileRepository`, `SessionLogRepository`):**
    - Implement database-backed adapters (Supabase/Neon Postgres + R2/Blob/Supabase Storage for PDFs) behind the existing repository interfaces with zero changes to the stage runtime or deterministic referee.
    - Enable one-click Admin **`Draft → Published`** Track & Module publishing directly from the Admin Console (no `git push` required) plus cross-device Session Inspector log sync.
  - [ ] **2. Parent Auth & Admin Role-Based Permissions (RBAC):**
    - Parent sign-in (email magic link / Google OAuth) owning a household's child profiles, Track assignments, and progress across devices.
    - Role-based permissions protecting `src/app/admin/layout.tsx` (`/admin/*`) so only designated Admins can create/edit/publish global Tracks and Modules while Parents browse and assign published Tracks to their children.
  - [ ] **3. Beta Launch Guardrails:**
    - Per-family daily AI/TTS usage caps, production error monitoring, and a clean one-command seed/migration path from `public/content/catalog.json` into Postgres.
- **Verification Criteria:**
  - All existing `npm run test:cartridges` and build checks pass.
  - Admin publishes a Track from laptop and a separate family account immediately sees and assigns it on another device; child progress and Session Logs persist across devices and reloads.

---

### Post-MVP Roadmap (Phase 13+)
- **Stage 0 Concept Theater Polish (`ISSUE-004`):** Targeted for resolution via the offline **Phase 11C (`THEATER_BUNDLE`)** media pipeline and `MediaTheaterScene.tsx` upgrade (tracked in [docs/06-issue-log.md](./06-issue-log.md)).
- **Post-MVP iPad UX/UI Polish (`AUD-009`, `AUD-012`, `AUD-015` & P2 Visual Polish):** Dedicated `768×1024` portrait stacking (`VideoPeekPip` non-overlap), `1024×768` narrow-rail tweaks (`TutorDock` `MULTIPLE_CHOICE` layout, `HOTSPOT_CANVAS` above-the-fold scaling), plus P2 polish (`AUD-013`, `AUD-014`, `AUD-016`, `AUD-017`) tracked in [docs/08-visual-audit-log.md](./08-visual-audit-log.md).
- **Phase 6C — Community Module Gallery & Pluggable Voice Adapters:** GitHub-backed Community Registry (`registry.json`) and open-source/low-latency TTS backends.
- **Phase 13 — Additional Track Formats & Advanced Hybrid Dynamics:** Enable *Big Idea Inquiry*, *Book Companion*, *Skill Tree* (branching prerequisites), *Full Course* templates, `Synthesis Boss` capstones, and optional photo-snap Vision grading for `PAPER_CHECKPOINT` worksheets.
- **Phase 14 — Multi-User Creator Studio:** Safe community Track/Module authoring workflows and public sharing.
