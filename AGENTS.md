# AGENTS.md — WonderMath / Open Socratic Learning Console

This file is automatically loaded by Antigravity on every turn. It defines the **Project Constitution**, **AI Dev Flow Protocol**, and **Core Architectural Laws**.

---

## 1. Mandatory AI Dev Flow Protocol

### Rule A: The Phase Approval Gate (NEVER Skip)
Before writing or modifying application code (`src/**`) for any roadmap phase or feature:
1. **Read Context:** Check [docs/04-roadmap.md](./docs/04-roadmap.md) and [docs/02-architecture-and-spec.md](./docs/02-architecture-and-spec.md).
2. **Advise on Model Tier:** State the **Recommended Model Tier** listed in `docs/04-roadmap.md` for the current task (e.g., *Pro / High Reasoning*, *Balanced / Medium*, or *Fast / Flash*) so the user can switch models if desired.
3. **Present the Plan & Brainstorm:** Summarize the exact files to create/modify, key design choices, and verification steps. Ask the user if they want to brainstorm, adjust anything, or approve.
4. **Wait for Explicit Approval:** Do **NOT** execute code changes until the user explicitly approves (e.g., *"Approved"*, *"Let's execute"*, *"Go ahead"*).

### Rule B: Product Rethinks & Priority Changes
Whenever the user wants to rethink the product vision, change priorities, add/remove features, or alter the architecture:
1. Activate the `evolve-product` skill (`.agents/skills/evolve-product/SKILL.md`).
2. Analyze ripple effects across existing decisions in [docs/03-decisions-adr.md](./docs/03-decisions-adr.md) and milestones in [docs/04-roadmap.md](./docs/04-roadmap.md).
3. Align with the user through conversation first, then update `AGENTS.md` and all affected `docs/*.md` files in a single synchronized pass so documentation never drifts.

---

## 2. Core Architectural Laws (Non-Negotiable)

1. **Host Console vs. Cartridge Separation:**
   - The Host Runtime (`src/app/page.tsx`, `/api/tutor`, `/api/voice`, `TutorDock`) must remain **100% lesson-agnostic**.
   - Lesson-specific content, stages, initial board states, referee rules, and Socratic rubrics live strictly inside **Pure-JSON Cartridges (`.tutor.json`)**.
2. **100% Pure JSON Cartridges (Zero Executable Code):**
   - Cartridges must never contain executable TypeScript/JavaScript functions.
   - State-to-English serialization (`describeStateForAI`) and board validation (`evaluateReferee`) live inside trusted **Tier-1 React Primitives** and the local **Deterministic Referee Engine**.
3. **No In-Browser AI Customization UI in MVP:**
   - Do **not** build an in-browser AI module editor/customizer in MVP.
   - Parents and educators create or customize `.tutor.json` modules externally (using ChatGPT, Claude, Gemini, or Antigravity with [docs/05-cartridge-authoring-guide.md](./docs/05-cartridge-authoring-guide.md)) and install them via the app's `.tutor.json` file importer.
4. **Community Module Gallery is Post-MVP (Phase 3):**
   - MVP supports built-in starter cartridges (`oranges.tutor.json`, `bars.tutor.json`) plus local `.tutor.json` file import/export in the browser.
5. **The Two-Key Deterministic Referee:**
   - **Key 1 (0ms Client Referee):** Evaluates `boardGoal` and `misconceptionTriggers` locally on every student interaction for instant visual feedback.
   - **Key 2 (Socratic Verbal Gate):** A stage only advances when `boardGoalReached === true` **AND** the student satisfies the Socratic verbal check (via Live LLM or the Data-Driven Scripted Fallback Engine). The client must reject any LLM stage-advance command if `boardGoalReached` is false.
6. **Host Action Batcher & Audio Abort:**
   - Rapid student manipulations on the canvas must be buffered/debounced (~1.8s rolling window) into a chronological action log before calling `/api/tutor`, and any in-flight `/api/tutor` or TTS playback must be aborted when new actions occur.
7. **Universal Data-Driven Scripted Fallback:**
   - Every `.tutor.json` cartridge (built-in or custom imported) must work in free **"No API Key" mode** using the data-driven Scripted Socratic Engine (`expectedKeywords`, `misconceptionTriggers`, `onBoardSolvedPrompt`).

---

## 3. Documentation Map (`docs/`)

Read these files whenever you need deeper context on a topic:
- [docs/01-product-vision.md](./docs/01-product-vision.md) — Product vision, personas, user journeys, and MVP non-goals.
- [docs/02-architecture-and-spec.md](./docs/02-architecture-and-spec.md) — Systems architecture, `.tutor.json` schema, Referee engine, Action Batcher, and Primitive specs.
- [docs/03-decisions-adr.md](./docs/03-decisions-adr.md) — Architecture Decision Records (why we designed the system this way).
- [docs/04-roadmap.md](./docs/04-roadmap.md) — Phased implementation roadmap, status checklist, and **Recommended Model Tiers**.
- [docs/05-cartridge-authoring-guide.md](./docs/05-cartridge-authoring-guide.md) — Standalone AI prompt & spec for parents/creators to generate `.tutor.json` cartridges externally.
