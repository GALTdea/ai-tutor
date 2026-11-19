# 01 — Product Vision: Open-Source Socratic Learning Console

## 1. Executive Summary

We are building an **Open-Source K-8 Socratic Learning Console**—anchored by a flagship math curriculum (**WonderMath**) tailored for two daughters, while empowering parents, educators, and contributors to create interactive modules across any math topic, science, history, or ELA universe.

Think of the platform like a **Game Console + Open Cartridge Ecosystem + Adaptive Family Tutor**:
- **The Host Console (The Web App):** Provides the universal learning loop—an interactive manipulative tabletop powered by **7 domain-agnostic cognitive primitives** and **curated `visualPack` universes**, push-to-talk voice recognition (STT), expressive voice playback (TTS) with a one-click **Silence / Read-Along toggle**, a Socratic AI tutor dock, a local **0ms Deterministic Referee with Circuit Breakers**, **Student Profiles ("Seed + Living Profile")**, and a **Chapter/Skill Curriculum Organizer**.
- **The Teaching Cartridges (`.tutor.json`):** Self-contained, pure-JSON lesson files that define a multi-stage interactive lesson by pairing one of the 7 cognitive primitives (`RADIAL_SORTING_TABLE`, `FRACTION_BAR_SLICER`, `BOSS_ERROR_WHITEBOARD`, `BUCKET_CLASSIFIER`, `SEQUENCE_TRACK`, `NODE_TREE_BUILDER`, `HOTSPOT_CANVAS`) with a curated `visualPack` (`"space-station"`, `"alchemist-lab"`, `"bakery-kitchen"`, `"ancient-atlas"`, etc.), safe semantic theme tokens, deterministic board goals, and a declarative **Director's Playbook** (Core Metaphor, 4 Prompt Buckets, and Plain-English Trap Cards).

---

## 2. Target Personas & Core Workflows

### Persona A: The Student (Each Daughter)
- **Profile Launch:** Selects her own profile (seeded initially with her **Name, Age, and Grade**) and sees her current chapter and next module in her curriculum.
- **Calm, Uninterrupted Tabletop ("Quiet Hands, Student-Initiated Check"):**
  1. **Manipulate in Peace:** While she drags, sorts, orders, or slices visual pieces on the board, she works without unsolicited AI interruptions or premature `Board Solved!` spoilers.
  2. **Student-Initiated Check, Help & Verbalize:** When she clicks **"Check My Work"** (or **"Help / Hint"**), the 0ms Deterministic Referee evaluates her board, reveals feedback, and triggers Coach Mia via the stage's **Director's Playbook** and her **Student Context Card**.
  3. **Voice or Quiet Read-Along:** She can listen to the expressive voice or toggle **Mute / Silence Voice** anytime to work quietly.

### Persona B: The Parent & Community Creator (Curriculum Architect & Co-Pilot)
- **Organizing a Complete Curriculum:** Groups `.tutor.json` cartridges into **Chapters & Skills** so each daughter can progress through a structured curriculum.
- **Understanding Each Daughter's Learning Profile:**
  - Starts with a lightweight seed (**Name, Age, Grade**).
  - As each daughter completes modules, the system organically updates her **Living Profile**—recording her **strengths**, **active deficits**, **trap cards triggered**, and **visual vs. verbal fluency**.
- **Creating Multi-Universe Modules with External AI:**
  - Copies the **AI Cartridge Builder Prompt** ([05-cartridge-authoring-guide.md](./05-cartridge-authoring-guide.md))—optionally pre-filled with a daughter's current strengths and deficits—into Gemini, Claude, or ChatGPT to generate `.tutor.json` modules across any theme or universe using the 7 cognitive primitives and built-in `visualPack` presets.

---

## 3. Explicit MVP Scope vs. Universal Primitive Expansion (Phase 6)

| Capability | Family Foundation (Phases 1–5 ✅) | Universal Console Expansion (Phase 6A–6C) |
| :--- | :--- | :--- |
| **Core Architecture** | ✅ Pure-JSON `.tutor.json` Cartridges + 3 Fraction/Debug Primitives | ✅ **7 Universal Cognitive Primitives** (`BUCKET_CLASSIFIER`, `SEQUENCE_TRACK` w/ `NUMBER_LINE`, `NODE_TREE_BUILDER`, `HOTSPOT_CANVAS`, Universal `BOSS_ERROR_WHITEBOARD`) |
| **Visual Art & Themes** | ✅ `ThemeTokens` + legacy `visualVariant` | ✅ **Decoupled `layoutMode` + 9 Curated `visualPack` Universes** + Safe Token Overrides (100% backward-compatible with `visualVariant`) |
| **Tutor Pedagogy Engine** | ✅ **Director's Playbook** (4 Prompt Buckets + Plain-English Trap Cards + Just-in-Time Stage Injection) | ✅ Multi-subject & multi-universe authoring prompt |
| **Referee & Pacing** | ✅ **0ms Referee + Circuit Breakers** (Quiet Manipulation, 3-Strike Scaffold, Two-Key Gate) | ✅ 0ms Referee + 4-Point Import Validation across all 7 primitives |
| **Voice & UX Controls** | ✅ Expressive Cloud TTS + **Silence / Mute Voice Toggle** + Engine Transparency | ✅ Pluggable Voice Adapters (Phase 6C) |
| **Student Profiles** | ✅ Simple **Seed (Name, Age, Grade)** + **Living Profile** (Strengths, Deficits, Trap Cards hit) | ✅ Cross-primitive skill & deficit tracking |
| **Curriculum Management** | ✅ Organize multiple modules by **Chapter / Skill** per daughter | ✅ Public GitHub Community Module Registry (Phase 6C) |
| **In-Browser AI Editor UI** | ❌ **Explicit Non-Goal for MVP** (External AI prompt workflow) | ⏸️ Evaluated post-Phase 6 |
| **Raw Hex/SVG or Untrusted JS in JSON** | ❌ **Explicit Non-Goal** (100% pure JSON, contrast-safe curated packs) | ❌ Rejected permanently to prevent contrast bugs, broken SVGs, and XSS |
