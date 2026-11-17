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
  3. **Three Deterministic Circuit Breakers in Host Console:**
     - **Quiet Manipulation + Explicit/Solved Trigger:** The tutor stays silent during routine piece movements until `boardGoalReached === true`, the student taps **"Check My Board"** or speaks, or a circuit breaker trips.
     - **3-Strike Rule (`consecutiveErrors >= 3`):** Automatically triggers the primitive's visual scaffold and instructs the AI to switch strategies.
     - **20s Stall Timer:** Gently checks in only after 20 seconds of complete inactivity.

---

## ADR-009: Simple "Seed + Living Profile" with Explicit Precedence Hierarchy
- **Status:** Accepted (2026-11-17)
- **Context:** Modules created externally don't know the specific child playing them, while dumping a huge unstructured document into every prompt causes "over-seasoning" (forcing the child's hobbies into every sentence) or pacing collisions.
- **Decision:**
  - Start with a lightweight **Profile Seed** (`name`, `age`, `grade`) per daughter, plus an organically updated **Living Profile** (`strengths[]`, `activeDeficits[]`, `trapCardsHit[]`) updated as she completes stages.
  - Distill this at runtime into a compact `StudentContextCard` with strict precedence: **Referee Rules > Child Profile > Creator Playbook**, plus the **Anti-Over-Seasoning Rule**.
