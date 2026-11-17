# 01 — Product Vision: Open-Source Socratic Learning Console

## 1. Executive Summary

We are building an **Open-Source K-8 Socratic Learning Console**—starting with a complete, multi-module family curriculum for **WonderMath** tailored for two daughters.

Think of the platform like a **Game Console + Open Cartridge Ecosystem + Adaptive Family Tutor**:
- **The Host Console (The Web App):** Provides the universal learning loop—an interactive manipulative tabletop, push-to-talk voice recognition (STT), expressive voice playback (TTS) with a one-click **Silence / Read-Along toggle**, a Socratic AI tutor dock, a local **0ms Deterministic Referee with Circuit Breakers**, **Student Profiles ("Seed + Living Profile")**, and a **Chapter/Skill Curriculum Organizer**.
- **The Teaching Cartridges (`.tutor.json`):** Self-contained, pure-JSON lesson files that define a multi-stage interactive lesson using the platform's visual primitives, theme tokens, board goals, and a declarative **Director's Playbook** (Core Metaphor, 4 Prompt Buckets, and Plain-English Trap Cards).

---

## 2. Target Personas & Core Workflows

### Persona A: The Student (Each Daughter)
- **Profile Launch:** Selects her own profile (seeded initially with her **Name, Age, and Grade**) and sees her current chapter and next module in her curriculum.
- **Calm, Uninterrupted Tabletop ("Quiet Hands, Student-Initiated Check"):**
  1. **Manipulate in Peace:** While she drags, slices, or combines visual pieces on the board, she works without unsolicited AI interruptions or premature `Board Solved!` spoilers.
  2. **Student-Initiated Check, Help & Verbalize:** When she clicks **"Check My Work"** (or **"Help / Hint"**), the 0ms Deterministic Referee evaluates her board, reveals feedback, and triggers Coach Mia via the stage's **Director's Playbook** and her **Student Context Card**.
  3. **Voice or Quiet Read-Along:** She can listen to the expressive voice or toggle **Mute / Silence Voice** anytime to work quietly.

### Persona B: The Parent (Curriculum Architect & Co-Pilot)
- **Organizing a Complete Curriculum:** Groups `.tutor.json` cartridges into **Chapters & Skills** so each daughter can progress through a structured curriculum.
- **Understanding Each Daughter's Learning Profile:**
  - Starts with a lightweight seed (**Name, Age, Grade**).
  - As each daughter completes modules, the system organically updates her **Living Profile**—recording her **strengths**, **active deficits**, **trap cards triggered**, and **visual vs. verbal fluency**.
- **Creating Targeted Modules with External AI:**
  - Copies the **AI Cartridge Builder Prompt** ([05-cartridge-authoring-guide.md](./05-cartridge-authoring-guide.md))—optionally pre-filled with a daughter's current strengths and deficits—into Gemini, Claude, or ChatGPT to generate the next `.tutor.json` module in her curriculum.

---

## 3. Explicit MVP Scope vs. Post-MVP Horizon

| Capability | Family MVP (Phases 1–5) | Post-MVP (Phase 6+) |
| :--- | :--- | :--- |
| **Core Architecture** | ✅ Pure-JSON `.tutor.json` Cartridges + 3 Tier-1 Visual Primitives | ✅ Additional K-8 Primitives (`NUMBER_LINE`, `BALANCE_SCALE`, `CONCEPT_CARDS`) |
| **Tutor Pedagogy Engine** | ✅ **Director's Playbook** (4 Prompt Buckets + Plain-English Trap Cards + Just-in-Time Stage Injection) | ✅ Expanded multi-subject templates |
| **Referee & Pacing** | ✅ **0ms Referee + 3 Circuit Breakers** (Quiet Manipulation, 3-Strike Scaffold, 20s Stall Timer, Two-Key Gate) | ✅ Advanced telemetry analytics |
| **Voice & UX Controls** | ✅ Expressive Cloud TTS + **Silence / Mute Voice Toggle** + Engine Transparency | ✅ Streaming realtime audio |
| **Student Profiles** | ✅ Simple **Seed (Name, Age, Grade)** + **Living Profile** (Strengths, Deficits, Trap Cards hit) | ✅ Multi-subject mastery graphs |
| **Curriculum Management** | ✅ Organize multiple modules by **Chapter / Skill** per daughter | ✅ Public GitHub Community Module Registry |
| **In-Browser AI Editor UI** | ❌ **Explicit Non-Goal for MVP** (External AI prompt workflow) | ⏸️ Evaluated post-MVP |
| **Untrusted JS / `<iframe>` Cartridges** | ❌ **Explicit Non-Goal** (100% pure JSON) | ⏸️ Deferred indefinitely |
