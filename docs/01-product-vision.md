# 01 — Product Vision: Open-Source Socratic Learning Console

## 1. Executive Summary

We are building an **Open-Source K-8 Socratic Learning Console**—starting with **WonderMath (Fractions)** as Flagship Cartridge Pack #1.

Think of the platform like a **Game Console + Open Cartridge Ecosystem** (similar to RetroArch, Anki decks, or Scratch/Obsidian modules, purpose-built for interactive 1-on-1 Socratic tutoring):
- **The Host Console (The Web App):** Provides the universal learning loop—an interactive manipulative stage, push-to-talk voice recognition (STT), expressive voice playback (TTS), a Socratic AI tutor dock, a local Deterministic Referee, and a Module Library manager.
- **The Teaching Cartridges (`.tutor.json`):** Self-contained, pure-JSON lesson files that define a multi-stage interactive lesson using the platform's visual primitives, theme tokens, board goals, misconception triggers, and Socratic coaching prompts.

---

## 2. Target Personas & Core Workflows

### Persona A: The Student (K-8 Learner)
- **Experience:** Sees a playful, tactile tabletop (sorting orange slices, slicing Jiu-Jitsu training bars, fixing Math Bot's glitchy whiteboard) paired with a warm voice tutor watching over their shoulder.
- **Core Pedagogical Loop ("Do It, Then Explain Why"):**
  1. **Manipulate:** The student drags, slices, or combines visual pieces on the board and gets **instant (0ms)** visual feedback when their board state matches the goal.
  2. **Verbalize:** Once the board is solved, the tutor asks a short Socratic follow-up question (*"How do you know two quarters equal one half?"*). When the student explains the concept in their own words (via mic or keyboard), confetti fires and the next stage unlocks.

### Persona B: The Parent or Teacher (Module Installer & External AI Remixer)
- **Browsing & Playing:** Launches the app with built-in starter modules (`Oranges` and `Bars`) or imports any `.tutor.json` cartridge shared by the community.
- **Creating or Customizing a Module (External AI Workflow):**
  1. Clicks **"📋 Copy AI Builder Prompt"** inside the app's Module Library (or opens [05-cartridge-authoring-guide.md](./05-cartridge-authoring-guide.md)) and optionally exports an existing `.tutor.json` cartridge as a starting template.
  2. Pastes the prompt into their preferred AI assistant (ChatGPT, Claude, Gemini, or Antigravity) and asks for what they want in plain English:
     - *"Customize this module for my kids Leo and Maya, change the oranges into pepperoni pizzas, and use a Space Chef story."*
     - *"Create a new 4-stage fraction bar module focused on thirds, sixths, and twelfths."*
  3. Downloads the resulting `.tutor.json` file and imports it into their browser's Module Library with one click.
- **Works With or Without API Keys:** Every cartridge runs out-of-the-box for free using the **Data-Driven Scripted Socratic Engine**, and seamlessly upgrades to live LLM conversations + expressive neural voices when the parent adds a Gemini or OpenAI key.

### Persona C: The Open-Source Community Contributor
Our open-source ecosystem separates contributions into two clear tracks:
1. **Cartridge Creators (No-Code / JSON + AI):** Teachers, parents, and instructional designers who author and share `.tutor.json` modules using existing visual primitives.
2. **Primitive Developers (React / TypeScript Contributors):** Engineers who build new reusable **Tier-1 Manipulative Primitives** (e.g., `NUMBER_LINE`, `BALANCE_SCALE`, `CONCEPT_SORT_CARDS`) via GitHub pull requests so Cartridge Creators have new building blocks to use.

---

## 3. Explicit MVP Scope vs. Post-MVP Horizon

| Capability | MVP (Phases 1 & 2) | Post-MVP (Phase 3+) |
| :--- | :--- | :--- |
| **Built-in Flagship Modules** | ✅ `oranges.tutor.json` & `bars.tutor.json` | ✅ Expanded multi-topic K-8 starter packs |
| **Visual Primitives** | ✅ 3 Generalized Primitives (`RADIAL_SORTING_TABLE`, `FRACTION_BAR_SLICER`, `BOSS_ERROR_WHITEBOARD`) + Theme Tokens | 🔜 Additional K-8 Primitives (`NUMBER_LINE`, `BALANCE_SCALE`, `CONCEPT_CARDS`) |
| **Installing Custom Modules** | ✅ Import/Export `.tutor.json` files locally in browser (`localStorage`) | ✅ + In-app **"Browse Community Modules"** gallery backed by GitHub Registry |
| **Creating / Remixing Modules with AI** | ✅ External AI workflow via copyable **Cartridge Builder Prompt** (`05-cartridge-authoring-guide.md`) | 🔜 Optional CLI generator & community PR validator |
| **No-API-Key Mode** | ✅ 100% data-driven Scripted Socratic Fallback for all cartridges | ✅ Continued support |
| **In-Browser AI Editor UI** | ❌ **Explicit Non-Goal for MVP** | ⏸️ Evaluated only after external cartridge workflow is proven |
| **Untrusted JS / `<iframe>` Cartridges** | ❌ **Explicit Non-Goal for MVP** (Cartridges are 100% pure JSON) | ⏸️ Deferred indefinitely in favor of Open-Source React Primitives |
