# AGENTS.md — Open Socratic Learning Console (WonderMath & Multi-Universe Cartridges)

This file is automatically loaded by Antigravity on every turn. It defines the **Project Constitution**, **AI Dev Flow Protocol**, and **Core Architectural Laws**.

---

## 1. Mandatory AI Dev Flow Protocol

### Rule A: The Phase Approval Gate (NEVER Skip)
Before writing or modifying application code (`src/**`) for any roadmap phase or feature:
1. **Read Context:** Check [docs/04-roadmap.md](./docs/04-roadmap.md) and [docs/02-architecture-and-spec.md](./docs/02-architecture-and-spec.md).
2. **Advise on Model Tier:** State the **Recommended Model Tier** listed in `docs/04-roadmap.md` for the current task (e.g., *Hydrogen (High)*, *Argon / Hydrogen (Medium)*, or *Flash*) so the user can switch models if desired.
3. **Present the Plan & Brainstorm:** Summarize the exact files to create/modify, key design choices, and verification steps. Ask the user if they want to brainstorm, adjust anything, or approve.
4. **Wait for Explicit Approval:** Do **NOT** execute code changes until the user explicitly approves (e.g., *"Approved"*, *"Let's execute"*, *"Go ahead"*).

### Rule B: Product Rethinks & Priority Changes
Whenever the user wants to rethink the product vision, change priorities, add/remove features, or alter the architecture:
1. Activate the `evolve-product` skill (`.agents/skills/evolve-product/SKILL.md`).
2. Analyze ripple effects across existing decisions in [docs/03-decisions-adr.md](./docs/03-decisions-adr.md) and milestones in [docs/04-roadmap.md](./docs/04-roadmap.md).
3. Align with the user through conversation first, then update `AGENTS.md` and all affected `docs/*.md` files in a single synchronized pass so documentation never drifts.

---

## 2. Core Architectural Laws (Non-Negotiable)

1. **Host Console vs. Cartridge & Track Separation:**
   - The Host Runtime (`src/app/studio/page.tsx`, `/api/tutor`, `/api/voice`, `TutorDock`) must remain **100% lesson- and subject-agnostic**.
   - Lesson-specific content, stages, initial board states, referee goals, and the **Director's Playbook** live strictly inside **Pure-JSON Cartridges (`.tutor.json`)** (with optional Stage 0 `THEATER_BUNDLE` lessons referencing static pre-baked media manifests under `/content/media/<moduleId>/`).
   - Multi-module learning bundles (**Tracks**) are pure-JSON manifests that compose `.tutor.json` modules by ID from a shared module pool and attach printable PDF links (`/content/...` or `https://...`).
2. **100% Pure JSON Cartridges (Zero Executable Code & Zero Raw CSS/SVG Strings):**
   - Cartridges must never contain executable TypeScript/JavaScript functions, raw hex/CSS color strings, or raw inline SVG markup.
   - State-to-English serialization (`serializeStageStateForAI`) and board validation (`evaluateReferee`) live inside trusted **Tier-1 React Primitives** and the local **Deterministic Referee Engine**.
3. **7 Universal Cognitive Primitives + Decoupled Curated `visualPack` Presets:**
   - Instead of dozens of one-off game boards, the platform provides **7 domain-agnostic cognitive primitives** (`RADIAL_SORTING_TABLE`, `FRACTION_BAR_SLICER`, `BOSS_ERROR_WHITEBOARD`, `BUCKET_CLASSIFIER`, `SEQUENCE_TRACK`, `NODE_TREE_BUILDER`, `HOTSPOT_CANVAS`).
   - Board geometry (`layoutMode`) is strictly decoupled from visual universe styling (`theme.visualPack`: `"default" | "space-station" | "alchemist-lab" | "bakery-kitchen" | "ancient-atlas" | "nature-field" | "cyber-circuit" | "dojo-arena" | "ocean-reef"` + safe semantic token overrides). Legacy `theme.visualVariant` values remain 100% backward-compatible.
4. **Director's Playbook + Circuit-Breaker Referee (Not Choose-Your-Own-Adventure Scripts):**
   - Cartridges provide a declarative **Director's Playbook** per stage (`vibe` dials, `hookAndAnalogy`, `toneAndPacing`, `neverDoList`, `masteryVibe`, and plain-English `trapCards[]`) injected **just-in-time** for the active stage only.
   - The Host Console enforces **Deterministic Circuit Breakers**:
     - **Quiet Manipulation (Zero Spoilers / Zero Unsolicited Interruptions):** Routine board dragging does **not** interrupt the student with unsolicited speech or reveal `Board Solved!` spoiler badges. The tutor speaks only when the student clicks **"Check My Work"**, clicks **"Help / Hint"**, or speaks/types.
     - **3-Strike Scaffold (`consecutiveErrors >= 3`):** On the 3rd unsuccessful Check, the board reveals its visual scaffold and shifts coaching strategy.
     - **Two-Key Progression Gate:** A stage only advances when `boardGoalReached === true` **AND** the student satisfies the Socratic verbal check (`masteryVibe`).
5. **Precedence Hierarchy (Referee > Child Profile > Creator Playbook):**
   - **Deterministic Referee rules** always override AI improvisation.
   - **Child Profile accommodations** (age, grade, pacing) always override Creator pacing dials.
   - **Anti-Over-Seasoning:** Student profile context is distilled into a compact `StudentContextCard` and woven in naturally without shoehorning personal details into every sentence.
6. **Voice Control & Audio Abort:**
   - The student/parent can **Mute / Silence Voice** at any time via a persistent UI toggle (entering quiet Read-Along mode).
   - Any in-flight `/api/tutor` or TTS playback must be aborted immediately when the student speaks or triggers a new turn.
7. **Sole-Creator Launch Catalog (`public/content/` + `TrackCatalogRepository`) & Phased Deployment Security:**
   - Do **not** build an in-browser AI module generator studio, multi-family user authentication/RBAC, or live cloud PDF upload UI before Phase 12; the project author is the sole creator/admin of launch Tracks, modules, and PDFs.
   - Published launch Tracks, shared `.tutor.json` modules, Track `.pdf` files, and Stage 0 `THEATER_BUNDLE` media assets (`public/content/media/<moduleId>/`) live as static repo/CDN assets in `public/content/` behind a `TrackCatalogRepository` interface (lazy-loaded and build-verified).
   - Browser `localStorage` holds **per-user state** (profiles, progress, mute preference, local Session Diagnostic Logs), the **Local Draft Module Sandbox** (for `.tutor.json` drafts generated externally via [docs/05-cartridge-authoring-guide.md](./docs/05-cartridge-authoring-guide.md)), and the **Local Admin Track Sandbox** (allowing the admin to create, edit, compose, reorder, and delete Tracks locally and export `catalog.json`).
   - **Phased Deployment Guardrails:** Local pre-deploy Admin Console remains frictionless; **Phase 11A–11C** deliver the calm Lobby/Home/Studio flow, server-side **Household Access Passcode** + rate limiting + **4-digit Admin UI PIN** for safe iPad deployment, and the offline **Stage 0 `THEATER_BUNDLE` pipeline & player** (isolated in `tools/theater-pipeline/` outside Next.js builds); **Phase 12** moves shared Track/Module/Media/Session storage and full Multi-Family Auth/RBAC to a cloud database + object storage.

---

## 3. Documentation Map (`docs/`)

Read these files whenever you need deeper context on a topic:
- [docs/01-product-vision.md](./docs/01-product-vision.md) — Product vision, personas, family curriculum & learner profile goals, and MVP non-goals.
- [docs/02-architecture-and-spec.md](./docs/02-architecture-and-spec.md) — Systems architecture, Director's Playbook `.tutor.json` schema, Circuit-Breaker Referee, Student Context Card, and Primitive specs.
- [docs/03-decisions-adr.md](./docs/03-decisions-adr.md) — Architecture Decision Records (why we designed the system this way).
- [docs/04-roadmap.md](./docs/04-roadmap.md) — Phased implementation roadmap, status checklist, and **Recommended Model Tiers**.
- [docs/05-cartridge-authoring-guide.md](./docs/05-cartridge-authoring-guide.md) — Standalone AI prompt & spec for parents/creators to generate `.tutor.json` cartridges externally.
- [docs/06-issue-log.md](./docs/06-issue-log.md) — Open UX, pedagogical grounding, and UI polish issues deferred for scheduled follow-up.
- [docs/07-ux-ui-baseline.md](./docs/07-ux-ui-baseline.md) — Living UX/UI spec: route topology, viewport/breakpoint contracts, interaction invariants, and component visual status matrix.
- [docs/08-visual-audit-log.md](./docs/08-visual-audit-log.md) — Browser visual audit checklist, pass/fail verification matrix, and prioritized findings ledger (`AUD-xxx`).
