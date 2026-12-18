# 03 — Architecture Decision Records (ADR)

This document records the key architectural and product decisions made for the platform. Before proposing changes that contradict an active ADR, the agent must consult the user and follow the `evolve-product` workflow.

---

## ADR-001: Separate Host Console from Pure-JSON Cartridges (`.tutor.json`)
- **Status:** Accepted (2026-11-16)
- **Context:** Initially, both lessons (`oranges` and `bars`) had their state types, stage metadata, system prompts, and fallback logic hardcoded inside `src/lib/lessonPrompt.ts`, `src/app/page.tsx`, and `src/app/api/tutor/route.ts`.
- **Decision:** Decouple the **Host Console** from **Pure-JSON Cartridges (`.tutor.json`)**. Push state-to-text serialization (`serializeStageStateForAI`) down into the built-in React Primitives so cartridges contain **zero executable JS/TS code**.
- **Consequences:**
  - Any `.tutor.json` file can be safely validated with Zod and imported into the browser with zero XSS or `eval()` risk.
  - External AI tools (ChatGPT, Claude, Gemini) can reliably generate and customize cartridges without syntax/compilation errors.

---

## ADR-002: Two-Key Deterministic Referee (Local 0ms Referee + Socratic Verbal Gate)
- **Status:** Accepted (2026-11-16)
- **Context:** Relying solely on an LLM to count pieces on screen and decide when to advance stages introduces 1.5–3s network latency and risks premature stage advancement when a child says *"I get it!"* before solving the board. Conversely, advancing the stage purely on board state skips the Socratic *"Explain why"* conversation.
- **Decision:** Implement a **Two-Key Referee**:
  1. **Key 1 (Client-Side Deterministic Referee):** Evaluates `boardGoal` locally in `0ms` for instant visual feedback and unlocks the verbal check question.
  2. **Key 2 (Socratic Verbal Gate):** Requires `boardGoalReached === true` **plus** verbal explanation satisfying `masteryVibe` before advancing the stage. The client runtime blocks `"ADVANCE_STAGE"` if `boardGoalReached` is false.
- **Consequences:** Instant tactile responsiveness on the board, zero LLM counting hallucinations, and preserved Socratic depth.

---

## ADR-003: Host Action Batcher (`1.8s` Debouncer)
- **Status:** **Superseded by ADR-008 (2026-11-17)**
- **Context:** Originally we buffered screen manipulations with a rolling `1.8s` debounce timer before calling `/api/tutor`.
- **Why Superseded:** In real testing, a `1.8s` timer interrupted the user halfway through sorting orange slices whenever they paused briefly to think. Replaced by **Quiet Manipulation + Deterministic Circuit Breakers** in ADR-008.

---

## ADR-004: Geometry-Locked Primitives + Open-Ended Theme Tokens
- **Status:** **Amended by ADR-010 (2026-11-18)**
- **Context:** Freeform AI theme changes (e.g., asking a radial wedge component to render rectangular Lego bricks) break visual math affordances, while rigid skins (`orange` only) feel too restrictive.
- **Decision:** Lock **mathematical geometry** per Tier-1 Primitive (`RADIAL_SORTING_TABLE`, `FRACTION_BAR_SLICER`, `BOSS_ERROR_WHITEBOARD`), while exposing customizable **Theme Tokens** (`badgeEmoji`, `badgeLabel`, `accentColor`, `itemSingular`, `itemPlural`, `visualVariant`) in JSON.
- **Amendment Note:** `visualVariant` mixed layout geometry (`mat` vs. `liquid_bowl`) with art style (`citrus` vs. `pizza`). ADR-010 decouples geometric `layoutMode` from curated `visualPack` universes while keeping `visualVariant` 100% backward-compatible.

---

## ADR-005: External AI Customization via Builder Prompt (No In-Browser AI Editor in MVP)
- **Status:** Accepted (2026-11-16)
- **Context:** Building an in-browser AI module editor adds UI complexity and requires users to configure paid API keys before they can customize a module.
- **Decision:** Do **not** include an in-browser AI customization studio in MVP. Instead, provide a copyable **"AI Cartridge Builder Prompt"** ([docs/05-cartridge-authoring-guide.md](./05-cartridge-authoring-guide.md)) and `.tutor.json` Import/Export in the app's Module Library so parents can create or customize cartridges using any external AI (ChatGPT, Claude, Gemini) and import the resulting file.
- **Consequences:** Faster MVP delivery, zero API-key barrier for creating modules, and cleaner separation between playing and authoring.

---

## ADR-006: Universal Scripted Fallback Engine
- **Status:** Amended by ADR-008 (2026-11-17)
- **Context:** Previously, every cartridge required `subMilestones[]`, `expectedKeywords[]`, and 6 separate fallback strings to drive a branching scripted conversation without an API key.
- **Decision:** Keep a lightweight deterministic fallback derived directly from the stage's **Director's Playbook** (`initialSpeech`, `onBoardSolvedSpeech`, `trapCards[0]`, `masteryCelebrationSpeech`) while removing the requirement for complex `subMilestones` trees.

---

## ADR-007: Defer Public Community Gallery to Post-MVP (Prioritize Family Curriculum & Profiles)
- **Status:** Accepted (2026-11-17)
- **Context:** The primary MVP goal is a complete, multi-module curriculum console for the user's two daughters that learns their strengths and deficits over time.
- **Decision:** Prioritize **Phase 3 (Director's Playbook + Circuit Breakers + Voice/UX Polish)**, **Phase 4 (Simple Daughter Profiles: Seed + Living Profile)**, and **Phase 5 (Chapter/Skill Curriculum Organizer + Parent Insights)** as the true Family MVP. Move the public GitHub Community Registry to **Phase 6 (Post-MVP)**.

---

## ADR-008: Director's Playbook + 3 Deterministic Circuit Breakers (Replacing Conditional `if-else` Trees)
- **Status:** Accepted (2026-11-17)
- **Context:** Authoring conditional `subMilestones` and rigid `misconceptionTriggers` for every possible student move turns cartridge creation into a brittle choose-your-own-adventure tree, while a `1.8s` action timer causes the AI tutor to interrupt students mid-activity.
- **Decision:**
  1. **Director's Playbook in `.tutor.json`:** Creators supply `vibe` dials (`themeAnchor`, `hintPatience`, `explanationLength`, `celebrationStyle`), 4 structured stage buckets (`hookAndAnalogy`, `toneAndPacing`, `neverDoList`, `masteryVibe`), and plain-English `trapCards[]` (`trap` + `teacherMove`).
  2. **Just-in-Time Stage Injection:** The Host Console injects only the active stage's playbook into the LLM prompt so the tutor never leaks or jumps ahead to later stages.
  3. **Student-Initiated Check & Circuit Breakers in Host Console:**
     - **Quiet Manipulation & Zero Pre-Check Spoilers:** The tutor stays silent and referee status badges (`Board Solved!`, `Check piece sizes!`) stay hidden during piece movements until the student clicks **"Check My Work"**, **"Help / Hint"**, or speaks/types.
     - **3-Strike Rule (`consecutiveErrors >= 3`):** Automatically triggers the primitive's visual scaffold on the 3rd unsuccessful Check and instructs the AI to switch strategies.

---

## ADR-009: Simple "Seed + Living Profile" with Explicit Precedence Hierarchy
- **Status:** Accepted (2026-11-17)
- **Context:** Modules created externally don't know the specific child playing them, while dumping a huge unstructured document into every prompt causes "over-seasoning" (forcing the child's hobbies into every sentence) or pacing collisions.
- **Decision:**
  - Start with a lightweight **Profile Seed** (`name`, `age`, `grade`) per daughter, plus an organically updated **Living Profile** (`strengths[]`, `activeDeficits[]`, `trapCardsHit[]`) updated as she completes stages.
  - Distill this at runtime into a compact `StudentContextCard` with strict precedence: **Referee Rules > Child Profile > Creator Playbook**, plus the **Anti-Over-Seasoning Rule**.

---

## ADR-010: 7 Universal Cognitive Primitives + Decoupled Curated `visualPack` Universes
- **Status:** Accepted (2026-11-18)
- **Context:** Limiting the platform to 3 fraction-specific primitives and a combined `visualVariant` string restricted creators to pizza/citrus/bar skins and fraction-only mechanics. However, building dozens of one-off boards or allowing raw CSS hex colors, arbitrary SVG strings, or LLM-guessed `(x, y)` coordinates in `.tutor.json` causes external LLM schema hallucinations, unreadable contrast bugs, and misaligned pin layouts.
- **Decision:**
  1. **Standardize on 7 Domain-Agnostic Cognitive Primitives:**
     - `RADIAL_SORTING_TABLE` (circular part-whole wedges sorted into 1–4 containers)
     - `FRACTION_BAR_SLICER` (1x–8x subdivision of bars or liquid beakers/bowls)
     - `BOSS_ERROR_WHITEBOARD` (upgraded with optional `pieceA`/`pieceB` so it supports both visual fraction proofs and universal text/equation/claim debugging)
     - `BUCKET_CLASSIFIER` (drag labeled/illustrated cards into 2–4 category buckets; `EXACT_BUCKET_ITEMS`)
     - `SEQUENCE_TRACK` (supports `layoutMode: "TIMELINE_RAIL"` for discrete ordering `EXACT_SEQUENCE_ORDER` AND `layoutMode: "NUMBER_LINE"` for scaled numeric axes `TARGET_LINE_POSITIONS`)
     - `NODE_TREE_BUILDER` (split root number/concept into child branches until leaves satisfy `TARGET_LEAF_NODES` or `VALID_FACTORIZATION`)
     - `HOTSPOT_CANVAS` (locked strictly to curated built-in diagram templates with documented `anchorId` names; `ALL_PINS_MATCHED`)
  2. **Decouple `layoutMode` from Curated `visualPack` Presets (Reject Raw Hex & Raw SVG):**
     - Add `theme.visualPack` enum (`"default" | "space-station" | "alchemist-lab" | "bakery-kitchen" | "ancient-atlas" | "nature-field" | "cyber-circuit" | "dojo-arena" | "ocean-reef"`) paired with safe semantic overrides (`accentColor`, `badgeEmoji`, `badgeLabel`, `itemSingular`, `itemPlural`, per-item `emoji`/`color` enums).
     - Keep legacy `theme.visualVariant` 100% backward-compatible in `schema.ts` and `PrimitiveStageRenderer.tsx`.
- **Consequences:** Creators can author modules across math, science, history, and ELA in varied visual universes without contrast bugs, broken SVGs, coordinate hallucinations, or external AI prompt bloat.

---

## ADR-011: Stage 0 Concept Theater (`introLesson` Declarative Storyboards Before Practice)
- **Status:** Accepted (2026-11-20)
- **Context:** Starting modules directly on Stage 1 interactive exercises asks students to sort, plot, or factor before visually introducing the underlying concept or vocabulary, while generating raw MP4 videos is slow, costly, and prone to garbled math notation.
- **Decision:** Add an optional top-level `introLesson` discriminated union (`type: "AI_STORYBOARD"` in Phase 7A; extensible to `"HUMAN_VIDEO"` in Phase 7B) rendered inside the active `visualPack` stage container using 8 data-driven Framer Motion templates (`CONCEPT_CALLOUT`, `COMPARE_CARDS`, `FRACTION_SLICE_DEMO`, `TREE_SPLIT_DEMO`, `NUMBER_LINE_DEMO`, `COORDINATE_WALK`, `TIMELINE_STEP_DEMO`, `DIAGRAM_SPOTLIGHT`). Manage Stage 0 via `activeView: "INTRO" | "STAGE"` rather than a modal or `stageNumber = 0` so students can review the lesson mid-exercise without resetting board state or clobbering `TutorDock`.
- **Consequences:** Modules support a full **"I Do → We Do → You Do"** arc inside a single `.tutor.json` file with `Voice Silenced` manual stepping, epoch-guarded TTS auto-advance, and 100% backward compatibility for modules without `introLesson`.

---

## ADR-012: Repo-Hosted Launch Tracks (`public/content/`) Behind `TrackCatalogRepository` + Local Draft Sandbox
- **Status:** Accepted (2026-11-25)
- **Context:** Individual `.tutor.json` modules need to be bundled into multi-module **Tracks** with printable `.pdf` attachments so public launch users can play complete learning sequences end-to-end. Storing shared Tracks, module bundles, or binary PDFs in browser `localStorage` fails because `localStorage` is isolated per browser and capped at ~5 MB; conversely, statically importing dozens of modules in `src/cartridges/index.ts` bloats the client JS bundle. Meanwhile, for MVP the project author is the sole creator (multi-user Creator Studio and live admin PDF upload are post-MVP).
- **Decision:**
  1. Introduce **Tracks** (`TrackSpec`, starting with the `"skill-sprint"` format) as pure-JSON manifests composing shared module IDs (`moduleIds[]`) plus PDF attachments (`pdfs[]` accepting repo-local `/content/...` paths or external `https://` URLs).
  2. Host published launch Tracks, shared `.tutor.json` modules, and `.pdf` assets as static files under `public/content/` (lazy-fetched on demand and validated at build/test time in `npm run test:cartridges`) behind a `TrackCatalogRepository` interface.
  3. Restrict browser `localStorage` to **per-user learner state** (profiles, per-child `assignedTrackIds` / `activeTrackId`, progress, mute toggle) plus a **Local Draft Sandbox** merged into `TrackCatalogRepository` so the creator can paste/import and playtest `.tutor.json` drafts locally before committing them to `public/content/`.
  4. Defer cloud Parent Auth/sync, multi-user Creator Studio, live PDF upload UI, additional Track formats (*Big Idea Inquiry*, *Book Companion*, *Skill Tree*, *Full Course*), and hybrid/review dynamics (*Paper Checkpoints*, *Synthesis Boss*, *1-Minute Warm-Ups*) to post-MVP phases.
- **Consequences:** All public launch users share the same curated Tracks and downloadable/viewable PDFs with zero database/auth overhead and lean initial bundle size, while `TrackCatalogRepository` and `ProfileRepository` provide clean seams for cloud parent accounts and Creator Studio post-MVP.

---

## ADR-013: Local Parent Family Hub & Per-Child Track Assignment (Stepping Stone to Cloud Parent Accounts)
- **Status:** Accepted (2026-11-27)
- **Context:** Parents with multiple children need a way to manage individual child profiles, assign or remove published Learning Tracks per child, and review each child's module/stage completion without cluttering a child's workspace with another sibling's grade level—while keeping published Tracks curated-only (no user-created Tracks yet) and deferring cloud Auth/DB setup.
- **Decision:**
  1. Extend `ChildProfileSchema` with optional `assignedTrackIds?: string[]` (`undefined` = all published Tracks for backward compatibility; explicit array once managed) and `activeTrackId?: string` so each child maintains an independent active Track and scoped Library.
  2. Separate the kid-facing **"Who's Learning?"** switcher (`ProfileModal.tsx`) from the **Parent Family Hub** (`ParentHubModal.tsx`, accessed via `⚙️ → Parent Family Hub`), keeping profile creation/editing, Track assignment/removal, progress inspection, and reset/delete controls in the Parent Hub.
  3. Keep Parent login/cloud sync and custom Track authoring out of scope for now while reusing the `ProfileRepository` seam for future cloud account sync.
- **Consequences:** Parents can immediately curate which published Tracks each daughter sees and inspect per-step completion locally, with zero auth setup and a clean migration path to cloud Parent Accounts in Phase 12.

---

## ADR-014: Unified Admin Console & Local Track Sandbox (Bridge to Shared Database Catalog)
- **Status:** Accepted (2026-11-27); *Amended by ADR-015 (2026-11-30) for Phase 11 Household Live Deploy PIN & Passcode*
- **Context:** While `ParentHubModal` manages child profiles and `ModuleLibraryModal` manages `.tutor.json` drafts, the admin has no unified console to inspect all Learners, Tracks, and Modules together—nor any UI to create, compose, edit, or delete Tracks (or attach standalone imported modules into existing/new Tracks). Ultimately, admin-created Tracks should live in a shared database so all families/users can assign them to their children, with real Auth & RBAC added upon deployment; however, before deployment there is no database or Auth layer yet.
- **Decision:**
  1. Evolve the admin experience into a **Unified Admin Console** (with no PIN lock prior to deployment) organized into three tabs: **Overview / Learners** (profiles, per-child Track assignments, completion & struggle targets), **Tracks** (create, edit, compose/reorder modules from published + local draft pools, attach PDFs, delete, and export `catalog.json`), and **Modules** (view published + draft modules, see Track memberships vs. Standalone status, quick-attach to Tracks, import/export/delete drafts, and edit Chapter/Order/Skills metadata).
  2. Persist admin-created/edited/deleted Tracks in a `localStorage` **Local Track Sandbox** (`trackSandboxStore.ts`) merged cleanly inside `TrackCatalogRepository` (with `local_override` / `local_only` / `deletedIds` support) alongside one-click `catalog.json` export.
  3. Defer Multi-Family Auth, Role Permissions, and shared Postgres/Object-Storage Track persistence to **Phase 12** behind the existing `TrackCatalogRepository` and `ProfileRepository` seams (with lightweight Household Passcode + 4-digit Admin UI PIN introduced at **Phase 11 Household Live Deploy** per ADR-015).
- **Consequences:** The admin can create, compose, test, and manage Tracks with standalone or published modules right away in the browser, export valid `catalog.json` snapshots for repo publishing, and migrate seamlessly to a multi-user database catalog upon deployment.

---

## ADR-015: 3-Phase MVP Completion Plan (`PAPER_CHECKPOINT` + Diagnostics → Household iPad Deploy → Multi-Family Cloud Backend)
- **Status:** Accepted (2026-11-30)
- **Context:** Playtesting a new **Number Sense** Track surfaced two realities: (1) improving teaching quality requires inspecting real session transcripts/strikes and supporting pencil-and-paper math work rather than tuning playbooks blind or building an 8th interactive canvas primitive; and (2) waiting for full multi-family Postgres + Auth/RBAC delays getting the app into the author's daughters' hands on real iPads. Meanwhile, Stage 0 Concept Theater chrome, tone, pacing, and visual-alignment friction (`ISSUE-004`) should be tracked explicitly without blocking core MVP engineering milestones.
- **Decision:**
  1. **Hold the Line at 7 Interactive Canvas Primitives for MVP (Phase 10):** Rather than adding an 8th canvas manipulative, ship **`PAPER_CHECKPOINT`** Track steps (paired with printable PDF Field Guides + Socratic/quick-check debriefs), a **Session Log & Transcript Inspector** in the Admin Console (with JSON export for iPad review), and tighter Coach Mia pacing with **lightweight Quick-Check fluency reps** (reusing `MULTIPLE_CHOICE` / `SHORT_INPUT` rather than building procedural problem generators).
  2. **Decouple Household iPad Live Deploy (Phase 11) from Multi-Family Cloud Backend (Phase 12):** Ship a live Vercel build serving static `public/content/` with server-side default API keys protected by a lightweight server-side **Household Access Passcode** (HTTP-only cookie in middleware/API routes) + API rate limiting, plus a **4-digit Admin UI PIN** for kid safety on tablets. Graduate `TrackCatalogRepository`, `ProfileRepository`, and Session Logs to **Postgres + Object Storage + Parent Auth/Admin RBAC** in Phase 12 once the teaching loop is validated at home.
  3. **Keep Stage 0 Concept Theater Polish Non-Blocking:** Log Stage 0 layout/pedagogy/pacing/visual findings as `ISSUE-004` in [docs/06-issue-log.md](./06-issue-log.md) for lightweight cleanup or post-core polish while iterating on curriculum modules in parallel.
- **Consequences:** Keeps MVP scope crisp, unlocks real iPad playtesting and evidence-based curriculum tuning weeks earlier, protects server-side API keys on live deployment without premature multi-family auth overhead, and preserves a clean upgrade seam into Phase 12.

---

## ADR-016: Household Lobby (`/`) → Kid Home (`/home`) → Silent-on-Mount Studio (`/studio`) & Playtest Isolation
- **Status:** Accepted (2026-12-07)
- **Context:** Mounting the Active Learning Studio directly at `/` with auto-playing boot speech caused two real iPad issues: (1) on a shared family tablet, opening the app immediately booted whichever child's profile happened to be last selected in `localStorage`; and (2) firing TTS `250ms` after mount triggered iOS Safari `NotAllowedError` blocks before a deliberate user tap. Additionally, launching `.tutor.json` drafts from `/admin/modules` via `?standalone=1` still mutated the active learner's `profileStore` and `sessionLogStore`, and having separate `/tracks` and kid resume views added extra navigation hops.
- **Decision:**
  1. **3-Step Calm Entry Flow:**
     - **`/` (Household Lobby):** Zero-audio *"Who's Learning Today?"* profile picker with large iPad cards plus a subtle `Parent Console 🔒` trigger.
     - **`/home` (Unified Kid Home Dashboard):** Zero auto-playing audio. Consolidates `/tracks` into `/home` (with `/tracks` redirecting to `/home`), presenting a hero **"Up Next"** resume card, a **Mastered Skills / Trophies** strip, and the child's scoped **Assigned Tracks** shelf.
     - **`/studio` (Active Learning Studio):** Houses the 70/30 canvas, Stage 0 Concept Theater, 7 primitives, `PaperCheckpointScene`, and `TutorDock`. Unlocks a shared `HTMLAudioElement` in `AppWorkspaceProvider` synchronously on the `/home` launch tap for iOS Safari compatibility while keeping `/studio` **silent on initial mount** until an explicit tap (`Play Lesson`, `Check My Work`, or `Mic`), and returns cleanly to `/home` when a module/Track completes.
  2. **True Playtest Isolation (`?playtest=1`):** Launching a module draft from `/admin/modules` passes `?playtest=1`, rendering a `"Draft Playtest Mode"` banner with `"← Back to Modules"` and bypassing all `profileStore` and `sessionLogStore` writes.
  3. **PIN Hygiene Across Surfaces:** `"Open as [Child]"` from `/admin/learners` clears the unlocked 4-digit Admin PIN state before routing to `/home`, and `Creator / Admin Mode` + `API Keys` inside `AdminMenuPopover` require the same 4-digit Admin PIN.
  4. **Post-MVP Deferrals Preserved:** Public marketing/landing pages, multi-tenant auth/separate child logins, and external creator marketplace portals remain deferred to Phases 12–13+.
- **Consequences:** Eliminates sibling progress mix-ups and uninvited tablet noise on boot, gives kids clear agency before Coach Mia speaks, protects learner data during admin playtesting, and folds cleanly into Phase 11 without changing the `.tutor.json` schema or referee.

---

## ADR-017: Offline Code-Driven Stage 0 Media Pipeline (`THEATER_BUNDLE`)
- **Status:** Accepted (2026-12-09)
- **Context:** Stage 0 (`AI_STORYBOARD` in `ConceptStoryboardScene.tsx`) relies on 8 fixed UI templates and runtime per-beat TTS calls, which surfaced layout density, abstract-before-concrete framing, fast beat pacing, and visual-to-mental-model mismatch issues (`ISSUE-004`). Conversely, generating flat monolithic AI videos distorts math notation and makes single-beat pacing edits expensive, while animating raw multi-layer AI SVGs directly in browser DOM at 60fps introduces iPad Safari SVG/font/audio-sync fragility and requires a bespoke client keyframe engine.
- **Decision:**
  1. **Add `THEATER_BUNDLE` to `IntroLessonSchema`:** Extend the Stage 0 `introLesson` union with `type: "THEATER_BUNDLE"` pointing to a bundle manifest (`manifestUrl`, e.g. `/content/media/<moduleId>/manifest.json`), while keeping `AI_STORYBOARD` and `HUMAN_VIDEO` 100% backward-compatible.
  2. **Isolated Offline "Layer-First, Code-Driven Motion" Pipeline (`tools/theater-pipeline/` + `.agents/skills/`):** Generate and assemble Stage 0 lessons offline in a standalone workspace (excluded from root `package.json`, `tsconfig.json`, and Vercel runtime builds), combining a reusable art-direction & concrete-first pedagogy `SKILL.md`, layered transparent/vector assets (e.g. Nano Banana 3 layer-decomposed graphics + crisp live math typography), beat-level pre-rendered Coach Mia TTS audio + SFX, and modular Remotion `<Sequence>` components.
  3. **Render One Continuous Chaptered `.mp4` + `manifest.json` per Module:** Compile the modular Remotion beat sequences offline into a single continuous chaptered H.264 `.mp4` paired with `manifest.json` (`mediaSrc`, `durationSec`, per-beat `startSec`/`endSec`/`headline`/`narration`/`visualSummary`, interactive `checkpoints[]`, and optional `captionsVttUrl`). Using one `<video playsInline>` file avoids iPad Safari black flashes and gesture-unlock loss between beats, guarantees zero audio/SFX/animation drift across `0.75x / 0.95x / 1x` speeds, and lets Stage 1+ `VideoPeekPip` seek directly into the same clip.
  4. **Self-Contained `MediaTheaterScene.tsx` & Grounded Q&A:** Play `THEATER_BUNDLE` inside a dedicated `MediaTheaterScene.tsx` component that keeps high-frequency playback time local (preventing 60fps re-renders of `studio/page.tsx`), renders clickable beat progress bars, React `Pause & Predict` checkpoint overlays, and `Voice Silenced` Read-Along captions, and exposes `pause()` + `getIntroTurnContext()` (fed by each beat's `headline`, `narration`, and `visualSummary` so `buildIntroSystemPrompt` stays visually grounded).
  5. **Static Asset Layout (`public/content/media/<moduleId>/`):** Store published media bundles under `public/content/media/<moduleId>/` so `public/content/` remains the single static catalog root validated at build/test time and cleanly portable to object storage in Phase 12.
- **Consequences:** Solves `ISSUE-004` with exact math typography, surgical offline beat-level editing, `$0` Stage 0 runtime TTS cost, and reliable iPad Safari playback—without bloating the Next.js runtime bundle or changing the 7 deterministic practice primitives.

---

### ADR-018: Canonical `active` / `inactive` Content Lifecycle in `catalog.json` & Admin-Only Access (2026-12-18)
- **Status:** Accepted
- **Context:** As lessons evolve toward `THEATER_BUNDLE` pipelines, early starter tracks and modules (`fraction-foundations-sprint`, `oranges`, `bars`, `pizza-party-fractions`) should be retired from learner views while remaining inspectable/playable by Admin users without deleting files or leaving orphan `.tutor.json` assets on disk.
- **Decision:**
  1. Add `status: "active" | "inactive"` (default `"active"`) to `TrackManifestSchema` and `CatalogModuleSummarySchema` in `src/lib/cartridge/trackSchema.ts`, keeping `public/content/catalog.json` (+ Admin `trackSandbox` / `curriculumOverrides`) as the single source of truth rather than duplicating status inside `.tutor.json` files.
  2. Filter kid-facing views via `filterActiveTracksForLearners()` (excluding `inactive` tracks, stripping `inactive` module steps, and dropping any track with `0` active modules remaining) and strictly require `isAdminMode` in `/studio` (preventing `?playtest=1` bypasses by non-admins).
  3. Automatically scrub inactive track assignments, `activeTrackId`, `moduleProgress`, `checkpointProgress`, and `activeDeficits` from child profiles once `catalog.json` loads (`stripInactiveContentFromProfile`).
- **Consequences:** Zero-orphan catalog checks remain valid, `.tutor.json` files never drift from `catalog.json`, retired dummy data disappears cleanly from children's profiles and dashboards, and Admins can toggle or preview retired tracks/modules inside `/admin/*` and `isAdminMode`.
