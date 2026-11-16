# 02 — Systems Architecture & Cartridge Specification

## 1. High-Level Systems Architecture

The application is split into two strictly decoupled layers:
1. **The Host Console (Runtime Engine):** Lesson-agnostic Next.js application managing audio (STT/TTS), the Socratic AI turn loop, the Action Batcher, the Deterministic Referee, and the local Cartridge Library.
2. **The Declarative Cartridge (`.tutor.json`):** A 100% pure-JSON package validated by Zod that configures the stages, visual primitives, theme tokens, referee rules, and Socratic pedagogy.

```mermaid
flowchart TB
    subgraph Library["1. Cartridge Library (Browser Storage + Built-ins)"]
        BuiltIn["Built-in Cartridges (oranges.tutor.json, bars.tutor.json)"]
        Imported["User-Imported Cartridges (.tutor.json in localStorage)"]
    end

    subgraph Host["2. Host Console Runtime (Lesson-Agnostic)"]
        Validator["Zod Schema Validator"]
        StageRenderer["Primitive Stage Renderer"]
        Batcher["Action Debouncer (1.8s Rolling Buffer + AbortController)"]
        Referee["Local Deterministic Referee (0ms Evaluation)"]
        TutorAPI["/api/tutor (Live LLM OR Data-Driven Scripted Fallback)"]
        VoiceDock["TutorDock + /api/voice (STT / TTS)"]
    end

    subgraph Primitives["3. Built-in Tier-1 React Primitives"]
        P1["RADIAL_SORTING_TABLE (Wedges + Containers)"]
        P2["FRACTION_BAR_SLICER (Sliceable Bars + Bowls)"]
        P3["BOSS_ERROR_WHITEBOARD (Misconception Fixer)"]
    end

    BuiltIn --> Validator
    Imported --> Validator
    Validator --> StageRenderer
    StageRenderer --> Primitives
    Primitives -->|"Board State Change"| Referee
    Referee -->|"0ms Visual Feedback (Solved / Misconception)"| StageRenderer
    Primitives -->|"Action Event"| Batcher
    Batcher -->|"Batched Log + Referee Status"| TutorAPI
    TutorAPI -->|"Speech + VisualAction + Stage Gate Check"| VoiceDock
    TutorAPI -->|"Validated VisualAction"| StageRenderer
```

---

## 2. Core Runtime Subsystems

### 2.1 Primitive-Owned State Serialization (Zero Code in Cartridges)
- Cartridges **never** include JavaScript/TypeScript functions.
- Instead, each registered Tier-1 Primitive (`RADIAL_SORTING_TABLE`, `FRACTION_BAR_SLICER`, `BOSS_ERROR_WHITEBOARD`) exports its own deterministic serializer:
  ```ts
  serializePrimitiveState(stageConfig: StageSpec, boardState: PrimitiveState): string
  ```
- This generates the human-readable `[CURRENT BOARD STATE]` block injected into the LLM system prompt using the stage's custom labels and theme tokens.

### 2.2 The Two-Key Deterministic Referee (`src/lib/cartridge/referee.ts`)
To guarantee **0ms tactile feedback** for children while preserving WonderMath's **"Manipulate $\rightarrow$ Verbalize"** Socratic pedagogy, progression is governed by two keys:

1. **Key 1 — Board Goal Evaluation (`0ms` Client Referee):**
   - Runs synchronously in the browser on every board state update.
   - Evaluates `stage.referee.misconceptionTriggers` (specific wrong moves that warrant immediate Socratic coaching) and `stage.referee.boardGoal` (whether the visual puzzle on screen is solved).
   - **Immediate Micro-Feedback:** As soon as `boardGoal` is met, the UI displays a "Board Solved! ✨" state without waiting for a network call, and stamps `[REFEREE STATUS: BOARD_SOLVED ✅ — Ask the onBoardSolvedPrompt]` into the tutor context.
2. **Key 2 — Socratic Verbal Gate (LLM / Scripted Engine + Hard Client Guard):**
   - Once `boardGoalReached === true`, the tutor asks the stage's `onBoardSolvedPrompt` (*"How do you know both plates are equal?"*).
   - When the student answers (via voice or text) and satisfies `verbalMasteryCriteria`, the tutor returns `"visualAction": "ADVANCE_STAGE"`.
   - **Hard Client Guard:** The Host Console rejects `"ADVANCE_STAGE"` unless the Local Referee confirms `boardGoalReached === true` (or the stage explicitly sets `requiresBoardGoal: false`, such as an intuition-hook conversation stage).

### 2.3 Host Action Batcher & Audio Interrupt (`1.8s` Telemetry Queue)
Children manipulate multiple pieces rapidly. Sending every click directly to `/api/tutor` causes overlapping TTS audio and race conditions.
- **Rolling Debounce Buffer:** Student screen actions are pushed to an array buffer (`pendingActionsRef`). Each new manipulation resets a `1800ms` timer (unless an immediate `misconceptionTrigger` or `boardGoal` milestone is hit, which uses a shorter `600ms` settle timer).
- **Audio & Request Interrupt:** If the student manipulates the board or clicks the mic while a previous `/api/tutor` or `/api/voice` request is in flight, an `AbortController` cancels the stale request and stops active TTS playback immediately.
- **Chronological Batch Payload:** When the buffer flushes, `/api/tutor` receives a single consolidated message:
  ```text
  [Student actions on screen: 1. Moved 1/2 slice to Halves Plate -> 2. Moved 1/4 slice to Quarters Plate]
  [REFEREE STATUS: BOARD_SOLVED ✅]
  ```

### 2.4 Universal Data-Driven Scripted Fallback Engine
Every `.tutor.json` cartridge must work **with or without an API key**.
When no Gemini or OpenAI key is configured (or if the network call fails), `/api/tutor` runs `evaluateDataDrivenScriptedTurn(cartridgeStage, refereeResult, lastStudentInput)`:
1. If a `misconceptionTrigger` is active $\rightarrow$ returns that trigger's `fallbackSpeech` and `visualAction`.
2. If `boardGoalReached === true`:
   - If the student just solved the board on screen (input is a `[Student actions...]` event) $\rightarrow$ returns `pedagogy.onBoardSolvedSpeech`.
   - If the student spoke/typed a response matching any string in `pedagogy.expectedKeywords` $\rightarrow$ returns `pedagogy.masteryCelebrationSpeech`, sets `celebrate: true`, and advances to the next stage!
   - Otherwise $\rightarrow$ returns `pedagogy.verbalNudgeSpeech` (gently re-asking the conceptual question).
3. If `boardGoalReached === false` $\rightarrow$ checks stage sub-milestones or returns `pedagogy.boardIncompleteSpeech` + optional hint `visualAction`.

---

## 3. Tier-1 Manipulative Primitives & Theme Tokens

Instead of locking creators into rigid themes (`orange` vs `jiujitsu`), each primitive locks only its **mathematical geometry** while exposing **Theme Tokens** that allow infinite storytelling customization via pure JSON:

```ts
export interface ThemeTokens {
  badgeEmoji: string;          // e.g. "🍊", "🍕", "🧪", "🥋"
  badgeLabel: string;          // e.g. "Snack Table", "Pizza Parlor", "Wizard Lab"
  accentColor: "amber" | "indigo" | "emerald" | "rose" | "violet" | "sky";
  itemSingular: string;        // e.g. "orange slice", "pizza slice", "potion dose"
  itemPlural: string;          // e.g. "orange slices", "pizza slices", "potion doses"
  visualVariant?: string;      // e.g. "citrus" | "pizza" | "pie" | "mat" | "liquid_bowl" | "robot"
}
```

### Primitive 1: `RADIAL_SORTING_TABLE`
- **Geometry:** Circular fraction wedges (`1/2`, `1/3`, `1/4`, `1/6`, `1/8`) that can be dragged or tapped between a center table and 1–3 target containers/plates.
- **Referee Goal Types:**
  - `EXACT_CONTAINER_COUNTS`: Each container must hold specific counts of each denominator (e.g., Sorting Like Terms).
  - `EQUAL_CONTAINER_SUMS`: All target containers must have equal fractional sums and `center` must be empty (e.g., Fair Share Challenge, with optional `asymmetricBonus` prompt).
  - `TARGET_CONTAINER_SUM`: A container must reach an exact target value like `0.75` (e.g., Smoothie Blender, with optional `requireMixedDenominators` check).

### Primitive 2: `FRACTION_BAR_SLICER`
- **Geometry:** Two horizontal fraction bars (or liquid bowls) with base fractions (`1/2`, `1/3`, `1/4`, etc.) that students can tap/slice into subdivisions (`1x..6x`) and combine into a target bar.
- **Supported `visualAction`s:** `SHOW_MISCONCEPTION_BAR`, `HIGHLIGHT_SLICE_TOOL`, `SLICE_FIRST_BAR_TO_MATCH`, `SHOW_ALIGNMENT_WIRE`, `ALIGN_BOTH_BARS`, `COMBINE_BARS`.
- **Referee Goal Types:**
  - `CONCEPTUAL_CHECK_ONLY`: Stage 1 intuition hook (e.g., *"Can 1/2 + 1/4 equal 2/6?"*).
  - `BARS_SLICED_AND_COMBINED`: Target subdivision reached on one or both bars + student names the combined fraction.

### Primitive 3: `BOSS_ERROR_WHITEBOARD`
- **Geometry:** A character/robot whiteboard displaying a common mathematical misconception (e.g., `1/3 + 1/6 = 2/9 ERROR`) alongside interactive visual pieces the student can slice to prove and fix the error.
- **Supported `visualAction`s:** `SHOW_KNIFE_HINT`, `FIX_WHITEBOARD`.
- **Referee Goal Types:**
  - `ERROR_FIXED_AND_EXPLAINED`: Student slices the mismatched piece (or explains both *why* the error happened and *how* slicing fixes it).

---

## 4. Complete `.tutor.json` Cartridge Schema Overview

Every cartridge file (`*.tutor.json`) conforms to the `TutorCartridgeSchema` (validated via Zod in `src/lib/cartridge/schema.ts`):

```json
{
  "schemaVersion": "1.0",
  "manifest": {
    "id": "wondermath-oranges-v1",
    "title": "Fraction Chef: Orange Slices",
    "subtitle": "Like Terms, Equivalence & Unlike Denominators",
    "author": "WonderMath Team",
    "gradeLevel": "5th Grade",
    "subject": "Math > Fractions",
    "description": "Sort halves and quarters, share snacks fairly, and blend a 3/4 smoothie!",
    "icon": "🍊"
  },
  "tutorPersona": {
    "name": "Coach Mia",
    "voice": "coral",
    "systemInstructions": "Warm, playful, high-energy Socratic 1-on-1 tutor. Max 2 short sentences per turn. Never use raw LaTeX backslashes in speech."
  },
  "stages": [
    {
      "id": "stage-1",
      "stageNumber": 1,
      "tabLabel": "Sorting",
      "title": "1. Like Terms Sorting",
      "subtitle": "Halves vs. Quarters",
      "primitive": "RADIAL_SORTING_TABLE",
      "theme": {
        "badgeEmoji": "🍊",
        "badgeLabel": "Snack Prep",
        "accentColor": "amber",
        "itemSingular": "orange slice",
        "itemPlural": "orange slices",
        "visualVariant": "citrus"
      },
      "config": { ... },
      "referee": { ... },
      "pedagogy": {
        "initialSpeech": "...",
        "coachNote": "Submodule 1: Like-Size Grouping",
        "onBoardSolvedSpeech": "...",
        "boardIncompleteSpeech": "...",
        "verbalNudgeSpeech": "...",
        "masteryCelebrationSpeech": "...",
        "expectedKeywords": ["size", "small", "tiny", "eighth", "1/8", "different", "same"],
        "llmRubric": "..."
      }
    }
  ]
}
```
