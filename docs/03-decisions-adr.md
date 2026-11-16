# 03 — Architecture Decision Records (ADR)

This document records the key architectural and product decisions made for the platform. Before proposing changes that contradict an active ADR, the agent must consult the user and follow the `evolve-product` workflow.

---

## ADR-001: Separate Host Console from Pure-JSON Cartridges (`.tutor.json`)
- **Status:** Accepted (2026-11-16)
- **Context:** Initially, both lessons (`oranges` and `bars`) had their state types, stage metadata, system prompts, and fallback logic hardcoded inside `src/lib/lessonPrompt.ts`, `src/app/page.tsx`, and `src/app/api/tutor/route.ts`.
- **Decision:** Decouple the **Host Console** from **Pure-JSON Cartridges (`.tutor.json`)**. Push state-to-text serialization (`describeStateForAI`) down into the built-in React Primitives so cartridges contain **zero executable JS/TS code**.
- **Consequences:**
  - Any `.tutor.json` file can be safely validated with Zod and imported into the browser with zero XSS or `eval()` risk.
  - External AI tools (ChatGPT, Claude, Gemini) can reliably generate and customize cartridges without syntax/compilation errors.

---

## ADR-002: Two-Key Deterministic Referee (Local 0ms Referee + Socratic Verbal Gate)
- **Status:** Accepted (2026-11-16)
- **Context:** Relying solely on an LLM to count pieces on screen and decide when to advance stages introduces 1.5–3s network latency and risks premature stage advancement when a child says *"I get it!"* before solving the board. Conversely, advancing the stage purely on board state skips the Socratic *"Explain why"* conversation.
- **Decision:** Implement a **Two-Key Referee**:
  1. **Key 1 (Client-Side Deterministic Referee):** Evaluates `boardGoal` and `misconceptionTriggers` locally in `0ms` for instant visual feedback and unlocks the verbal check question.
  2. **Key 2 (Socratic Verbal Gate):** Requires `boardGoalReached === true` **plus** verbal explanation (evaluated by the LLM or keyword fallback) before advancing the stage. The client runtime blocks `"ADVANCE_STAGE"` if `boardGoalReached` is false.
- **Consequences:** Instant tactile responsiveness on the board, zero LLM counting hallucinations, and preserved Socratic depth.

---

## ADR-003: Host Action Batcher / Debouncer with `AbortController`
- **Status:** Accepted (2026-11-16)
- **Context:** Children drag and click multiple pieces in rapid succession. Firing `/api/tutor` and `/api/voice` on every single piece movement causes overlapping TTS voices, race conditions, and wasted API calls.
- **Decision:** Add a rolling **Action Batcher (~1.8s debounce window)** in the Host Console paired with an `AbortController` that cancels stale in-flight tutor/TTS requests whenever the student performs a new action or taps the mic.
- **Consequences:** Smooth single-voice audio playback and richer behavioral context (`[Actions over last 2s: ...]`) for the AI tutor.

---

## ADR-004: Geometry-Locked Primitives + Open-Ended Theme Tokens
- **Status:** Accepted (2026-11-16)
- **Context:** Freeform AI theme changes (e.g., asking a radial wedge component to render rectangular Lego bricks) break visual math affordances, while rigid skins (`orange` only) feel too restrictive.
- **Decision:** Lock **mathematical geometry** per Tier-1 Primitive (`RADIAL_SORTING_TABLE`, `FRACTION_BAR_SLICER`, `BOSS_ERROR_WHITEBOARD`), while exposing customizable **Theme Tokens** (`badgeEmoji`, `badgeLabel`, `accentColor`, `itemSingular`, `itemPlural`, `visualVariant`) in JSON.
- **Consequences:** Math visuals always remain accurate while parents and educators can freely customize stories, characters, icons, and palettes.

---

## ADR-005: External AI Customization via Builder Prompt (No In-Browser AI Editor in MVP)
- **Status:** Accepted (2026-11-16)
- **Context:** Building an in-browser AI module editor adds UI complexity and requires users to configure paid API keys before they can customize a module.
- **Decision:** Do **not** include an in-browser AI customization studio in MVP. Instead, provide a copyable **"AI Cartridge Builder Prompt"** ([docs/05-cartridge-authoring-guide.md](./05-cartridge-authoring-guide.md)) and `.tutor.json` Import/Export in the app's Module Library so parents can create or customize cartridges using any external AI (ChatGPT, Claude, Gemini) and import the resulting file.
- **Consequences:** Faster MVP delivery, zero API-key barrier for creating modules, and cleaner separation between playing and authoring.

---

## ADR-006: Universal Data-Driven Scripted Fallback Engine
- **Status:** Accepted (2026-11-16)
- **Context:** Previously, the no-API-key fallback (`evaluateScriptedSocraticTurn`) had hardcoded `if/else` branches specific to `oranges` and `bars`.
- **Decision:** Make the Scripted Socratic Fallback Engine 100% **data-driven from the `.tutor.json` cartridge** (reading `referee`, `expectedKeywords`, `onBoardSolvedSpeech`, `verbalNudgeSpeech`, and `masteryCelebrationSpeech`).
- **Consequences:** Every custom `.tutor.json` module imported by a user works immediately in free **"No API Key" mode** as well as Live AI mode.

---

## ADR-007: Defer Community Gallery & Sandboxed Iframes to Post-MVP
- **Status:** Accepted (2026-11-16)
- **Context:** Both a cloud/GitHub community browser and an `<iframe sandbox>` for custom JS cartridges add significant infrastructure overhead before the core `.tutor.json` cartridge ecosystem is validated.
- **Decision:**
  - Ship MVP (Phases 1 & 2) with built-in starter cartridges + local `.tutor.json` file import/export (`localStorage`).
  - Build the GitHub-backed **"Browse Community Modules"** gallery in **Phase 3 (Post-MVP)**.
  - Defer `<iframe sandbox>` custom JS cartridges indefinitely; open-source developers contribute new reusable React Primitives directly to the repository instead.
