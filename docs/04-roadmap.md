# 04 — Product Roadmap & Model Selection Guide

> **Mandatory AI Dev Flow Rule:** Before writing code for any phase below, the agent MUST present the Phase Plan, advise on the **Recommended Model Tier**, brainstorm any open questions with the user, and wait for explicit approval.

---

## 1. Model Selection Guide (Which Model to Use When)

| Model Tier | When to Use | Examples in This Roadmap |
| :--- | :--- | :--- |
| 🧠 **Hydrogen (High)** *(or Claude Opus High)* | Designing core schemas, multi-file state architecture, deterministic referee & circuit-breaker logic, and prompt engineering refactors. | **Phase 1A** (Completed), **Phase 3** (Director's Playbook, Circuit Breakers & Voice/UX Polish), **Phase 4** (Seed + Living Profile Engine) |
| ⚡ **Argon / Hydrogen (Medium)** *(or Claude Sonnet Medium)* | Implementing React UI views, modals, curriculum chapter organizers, and localStorage/persistence wiring once contracts are defined. | **Phase 1B & 2** (Completed), **Phase 5** (Parent Curriculum Organizer & Insights UI), **Phase 6A** (Registry UI) |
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

### Phase 6: Open-Source Community Registry & Additional K-8 Primitives (Post-MVP)
- **Status:** 💤 Post-MVP Backlog
- **Recommended Model Tier:** ⚡ **Hydrogen (Medium)** (6A Registry) / 🧠 **Hydrogen (High)** (6B New Primitives)
- **Deliverables:**
  - [ ] **Phase 6A:** GitHub-backed Community Module Gallery (`registry.json`).
  - [ ] **Phase 6B:** New K-8 Tier-1 Primitives (`NUMBER_LINE`, `BALANCE_SCALE`, `CONCEPT_SORT_CARDS`).
  - [ ] **Phase 6C:** Pluggable Voice Adapters — evaluate open-source / low-latency TTS backends (e.g., **Chatterbox**, Kokoro, or Cartesia/ElevenLabs) in `/api/voice`.
