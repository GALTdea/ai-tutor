# 04 — Product Roadmap & Model Selection Guide

> **Mandatory AI Dev Flow Rule:** Before writing code for any phase below, the agent MUST present the Phase Plan, advise on the **Recommended Model Tier**, brainstorm any open questions with the user, and wait for explicit approval.

---

## 1. Model Selection Guide (Which Model to Use When)

| Model Tier | When to Use | Examples in This Roadmap |
| :--- | :--- | :--- |
| 🧠 **Hydrogen (High)** *(or Claude Opus High)* | Designing core schemas, multi-file state architecture, deterministic referee logic, and complex system refactors. | **Phase 1A** (Cartridge Schema, Referee Engine, Data-Driven Tutor Engine), **Phase 3C** (New Primitives Architecture) |
| ⚡ **Hydrogen (Medium)** *(or Claude Sonnet Medium)* | Implementing React UI components, wiring up modals, localStorage import/export, and Theme Token styling once contracts are defined. | **Phase 1B** (Primitive Refactor & Host Batcher), **Phase 2** (Module Library Modal & Import/Export), **Phase 3A** (Registry UI) |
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

### Phase 1A: Cartridge Schema, Deterministic Referee & Data-Driven Tutor Engine (MVP Core) ✅ COMPLETED
- **Status:** ✅ Completed (2026-11-16)
- **Recommended Model Tier:** 🧠 **Hydrogen (High)**
- **Goal:** Build the lesson-agnostic `.tutor.json` engine and convert both `Oranges` and `Bars` into pure JSON cartridges without breaking any existing gameplay.
- **Deliverables:**
  - [x] `src/lib/cartridge/schema.ts`: Complete Zod + TypeScript schema (`TutorCartridge`, `StageSpec`, `ThemeTokens`, `RefereeSpec`, `PedagogySpec`) with clear validation error formatting.
  - [x] `src/lib/cartridge/referee.ts`: Client/server Deterministic Referee (`evaluateReferee`) implementing `0ms` evaluation for `RADIAL_SORTING_TABLE`, `FRACTION_BAR_SLICER`, and `BOSS_ERROR_WHITEBOARD` plus state-to-English serializers (`serializeStageStateForAI`).
  - [x] `src/lib/cartridge/promptBuilder.ts` & `scriptedFallback.ts`: Dynamic system prompt builder and universal **Data-Driven Scripted Fallback Engine** so any `.tutor.json` cartridge works with or without an API key.
  - [x] `src/cartridges/oranges.tutor.json` & `src/cartridges/bars.tutor.json`: Full pure-JSON representations of both flagship modules with zero loss of pedagogical nuance.
  - [x] Update `src/app/api/tutor/route.ts` to accept a `cartridgeStage` + `boardState` payload and enforce the Two-Key Referee gate.
- **Verification Criteria:**
  - `bun run build` passes with zero TypeScript errors.
  - Both `oranges.tutor.json` and `bars.tutor.json` pass Zod schema validation and unit/smoke tests for all stage transitions.

---

### Phase 1B: Tier-1 React Primitives, Theme Tokens & Host Action Batcher (MVP UI) ✅ COMPLETED
- **Status:** ✅ Completed (2026-11-16)
- **Recommended Model Tier:** ⚡ **Hydrogen (Medium)** (or 🧠 **Hydrogen (High)** if combined with 1A)
- **Goal:** Connect the Host Console UI (`src/app/page.tsx`) and the 3 scene components to the Cartridge Engine, Theme Tokens, and Action Debouncer.
- **Deliverables:**
  - [x] Refactor `FractionSortingPlate.tsx`, `JiuJitsuScene.tsx` + `WaterBowlScene.tsx`, and `MathBotScene.tsx` to read all labels, colors, emojis, piece configs, and target values from `stage.config` and `stage.theme` (`ThemeTokens`).
  - [x] Add `0ms` referee visual feedback on the board (e.g., solved badge/glow when `boardGoalReached === true`) while waiting for the Socratic verbal check.
  - [x] Add the **Host Action Batcher (`1.8s` debounce buffer + `AbortController`)** in `src/app/page.tsx` so rapid dragging batches cleanly into a single chronological log and never causes overlapping TTS voices.
  - [x] Add the **Hard Stage Gate** in `src/app/page.tsx` so the stage only advances when `referee.boardGoalReached` permits it.
- **Verification Criteria:**
  - `bun run build` succeeds.
  - End-to-end walkthrough of all 3 stages of `Oranges` and all 4 stages of `Bars` in both Scripted Mode and Live AI Mode.

---

### Phase 2: Local Module Library Modal, `.tutor.json` Import/Export & Creator Prompt Kit (MVP Complete) ✅ COMPLETED
- **Status:** ✅ Completed (2026-11-16)
- **Recommended Model Tier:** ⚡ **Hydrogen (Medium)**
- **Goal:** Let parents, educators, and students install custom `.tutor.json` cartridges into their browser, export existing cartridges to remix externally, and copy the AI Builder Prompt in one click.
- **Deliverables:**
  - [x] `src/lib/cartridge/libraryStore.ts`: Browser `localStorage` persistence for user-installed `.tutor.json` cartridges alongside built-in cartridges.
  - [x] `src/components/ModuleLibraryModal.tsx`: Accessible from the top Studio Header:
    - Browse & launch installed cartridges (Built-in + Custom Installed).
    - **"+ Import `.tutor.json`"** button (file upload or paste JSON) with friendly Zod validation error reporting.
    - **"⬇ Export `.tutor.json`"** button on any module so a parent can download it and customize it with an external AI.
    - **"📋 Copy AI Builder Prompt"** button that copies the standalone prompt from `docs/05-cartridge-authoring-guide.md` (`src/lib/cartridge/builderPrompt.ts`) to the clipboard.
    - Delete button for user-imported modules.
  - [x] Create 1 sample custom-themed cartridge (`public/samples/pizza-party.tutor.json`) to test importing and playing a remixed module end-to-end.
- **Verification Criteria:**
  - Importing a valid `.tutor.json` adds it to the switcher, persists across page reloads, and plays through all stages in both Scripted and Live AI modes.
  - Importing an invalid JSON file displays a clear, helpful validation error without crashing.

---

### Phase 3: Open-Source Community Registry & New K-8 Primitives (Post-MVP)
- **Status:** 💤 Post-MVP Backlog
- **Recommended Model Tier:** ⚡ **Hydrogen (Medium)** (3A Registry UI) / 🧠 **Hydrogen (High)** (3C New Primitives)
- **Deliverables:**
  - [ ] **Phase 3A — Community Hub Gallery:** Add a `"Browse Community"` tab inside `ModuleLibraryModal` that fetches approved cartridges from a public GitHub registry index (`registry.json`) for one-click install.
  - [ ] **Phase 3B — Automated PR Validator:** GitHub Action workflow that validates community-submitted `.tutor.json` files against `TutorCartridgeSchema`.
  - [ ] **Phase 3C — New Tier-1 Primitives:** Expand beyond fractions with new open-source K-8 primitives (`NUMBER_LINE`, `BALANCE_SCALE`, `CONCEPT_SORT_CARDS`).
