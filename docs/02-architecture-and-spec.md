# 02 — Systems Architecture & Cartridge Specification

## 1. High-Level Systems Architecture

The platform separates **what happens on the board**, **how the teacher teaches**, and **who the child is** into three clean layers:
1. **Layer 1 — The 0ms Deterministic Referee & Circuit Breakers (Host Console):** Owns the mathematical truth of the board, progression locks, and deterministic circuit breakers (`3-Strike Scaffold`, `20s Stall Timer`, and `Quiet Manipulation`).
2. **Layer 2 — The Creator's "Director's Playbook" (`.tutor.json` Cartridge):** A 100% pure-JSON package validated by Zod that defines each stage's primitive config, board goal, vibe dials, 4 structured prompt buckets, and plain-English Trap Cards.
3. **Layer 3 — The Child Profile ("Seed + Living Context Card"):** Stores each daughter's seed profile (`name`, `age`, `grade`) and organically learned insights (`strengths`, `activeDeficits`, `trapCardsHit`), distilled into a compact runtime card with strict precedence rules.

```mermaid
flowchart TB
    subgraph Layer2["Layer 2: Pure-JSON Cartridge (.tutor.json)"]
        Manifest["Manifest + Chapter/Skill Tags + Vibe Dials"]
        Playbook["Stage Director's Playbook (4 Buckets + Trap Cards)"]
        StageConfig["Primitive Config + Referee BoardGoal"]
    end

    subgraph Layer3["Layer 3: Child Profile Store"]
        Seed["Simple Seed (Name, Age, Grade)"]
        Living["Living Ledger (Strengths, Deficits, Trap Cards Hit)"]
        ContextCard["Distilled StudentContextCard (~100 tokens)"]
    end

    subgraph Layer1["Layer 1: Host Console & Circuit-Breaker Referee"]
        Primitives["Tier-1 React Primitives"]
        Referee["0ms Deterministic Referee (Board Truth)"]
        CircuitBreakers["Circuit Breakers (Quiet Hands, 3-Strike Rule, 20s Stall Timer)"]
        JITPrompt["Just-in-Time Stage Prompt Builder (Precedence Engine)"]
        TutorAPI["/api/tutor (LLM + Deterministic Fallback)"]
        VoiceDock["TutorDock + Mute/Silence Toggle + /api/voice"]
    end

    StageConfig --> Primitives
    Primitives -->|"Every Move (0ms)"| Referee
    Referee -->|"Instant Visual Badge"| Primitives
    Referee -->|"Board Solved / Error Count"| CircuitBreakers
    Playbook -->|"Active Stage Only"| JITPrompt
    Seed --> ContextCard
    Living --> ContextCard
    ContextCard --> JITPrompt
    CircuitBreakers -->|"Trigger Only on Solved, Check, 3-Strike, or 20s Stall"| JITPrompt
    JITPrompt --> TutorAPI
    TutorAPI --> VoiceDock
```

---

## 2. Core Runtime Subsystems

### 2.1 The Three Deterministic Circuit Breakers (Replacing Blind Action Timers)
Children need quiet focus while manipulating objects on screen. The Host Console never fires `/api/tutor` mid-drag on a short timer. Instead, it enforces four deterministic rules:

1. **Quiet Manipulation Mode:**
   - While the student drags slices or taps bars and `boardGoalReached === false`, the **0ms Local Referee** updates visual indicators on the board silently.
   - Automatic tutor speech is triggered **only** when:
     - `boardGoalReached` transitions from `false` $\rightarrow$ `true` (after a brief `600ms` settle window so the child sees their solved board first),
     - The student explicitly taps **"Check My Board / Need a Hint"** or speaks into the mic,
     - The **3-Strike Rule** trips, OR
     - The **20s Stall Timer** fires.
2. **The 3-Strike Rule (`consecutiveBoardErrors >= 3`):**
   - If the student triggers 3 unsuccessful board checks or misconception states in a row on the same stage, the Host Console automatically activates the stage primitive's visual scaffold (e.g., showing the alignment wire, comparison bar, or knife hint) and stamps `[CIRCUIT BREAKER: 3_STRIKES_REACHED — Visual scaffold revealed; switch explanation strategy]` into the tutor prompt.
3. **The Stall Timer (`20s` Idle Check-in):**
   - If `20 seconds` pass with zero board manipulation, voice input, or TTS playback while the stage is unsolved, the Host triggers a single gentle, low-pressure check-in (*"Take your time—want a tiny clue, or are you still thinking?"*) and pauses the timer until the child interacts again.
4. **The Two-Key Progression Gate:**
   - The Host Console rejects `"ADVANCE_STAGE"` unless `refereeResult.boardGoalReached === true` (or `requiresBoardGoal: false` for verbal-only stages).

### 2.2 The Director's Playbook & Just-in-Time Stage Injection (`src/lib/cartridge/promptBuilder.ts`)
Instead of brittle `if-else` speech trees and `subMilestones`, each stage provides a **Director's Playbook** that is injected **just-in-time** (the LLM only sees the active stage's playbook so it never leaks or jumps ahead to future stages):

1. **Vibe Metadata (`vibe`):**
   - `themeAnchor`: The core metaphor of the lesson (e.g., *"Sharing orange snacks fairly with your sister"*). Paired with the Host Console's **Rubber Band Rule**: *Validate any tangential kid question in one warm sentence, then use `themeAnchor` to gently snap focus back to the current stage.*
   - `hintPatience`: `"high"` | `"balanced"` | `"proactive"`
   - `explanationLength`: `"bite_sized"` (max 2 short sentences) | `"standard"`
   - `celebrationStyle`: `"warm_understated"` | `"high_energy"`
2. **The Four Structured Prompt Buckets (`playbook`):**
   - `hookAndAnalogy`: How to introduce the stage's puzzle and metaphor in plain language.
   - `toneAndPacing`: Specific coaching demeanor for this step.
   - `neverDoList`: Hard pedagogical boundaries (e.g., `["Never say 'common denominator' yet", "Never give away the final numerator"]`).
   - `masteryVibe`: What true conceptual understanding sounds like when the child explains *why* her solved board works.
3. **Plain-English Trap Cards (`playbook.trapCards[]`):**
   - Each card has `{ id?, trap: string, teacherMove: string, visualAction?: VisualActionType }`.
   - The LLM monitors both `[CURRENT BOARD STATE]` and the student's spoken/typed words. When it recognizes a mental block matching `trap`, it executes `teacherMove` (and optional `visualAction`).

### 2.3 Precedence Hierarchy & Student Context Card
When combining the Referee, Child Profile, and Creator Playbook, `buildCartridgeSystemPrompt` enforces an explicit tie-breaker:
1. **Priority 1 — Deterministic Referee & Circuit Breakers:** Hard board state and stage gate rules always win.
2. **Priority 2 — Child Profile (`StudentContextCard`):** The student's age, grade, and pacing needs override the cartridge creator's `toneAndPacing` / `hintPatience`. Includes the **Anti-Over-Seasoning Rule** (use personal context naturally, never forced into every turn).
3. **Priority 3 — Creator's Director's Playbook:** Metaphor, 4 buckets, and Trap Cards.

### 2.4 Voice Control, Mute Toggle & Deterministic Offline Fallback
- **Mute / Silence Voice Checkbox:** Located in the header / `TutorDock` and persisted in `localStorage`. Toggling mute immediately stops any active TTS audio (`stopAudioPlayback()`) and keeps the app in quiet **Read-Along Mode** until unmuted.
- **Voice Engine Indicator:** Displays whether audio is powered by `OpenAI Expressive`, `Gemini Native Audio`, `Browser TTS`, or `Muted (Read-Along)`.
- **Lightweight Deterministic Fallback (No API Key Mode):** When no API key is configured, `scriptedFallback.ts` uses the 0ms Referee + the stage's `playbook` fields (`initialSpeech`, `onBoardSolvedSpeech`, `trapCards`, and optional `expectedKeywords`) so built-in and custom cartridges remain playable offline without requiring complex `subMilestones`.

---

## 3. Complete `.tutor.json` Cartridge Schema (`schemaVersion: "2.0"` with `1.0` Backward Compatibility)

```json
{
  "schemaVersion": "2.0",
  "manifest": {
    "id": "oranges",
    "version": "2.0.0",
    "title": "Fraction Chef: Orange Slices",
    "subtitle": "Like Terms, Equivalence & Unlike Denominators",
    "author": "WonderMath Team",
    "gradeLevel": "5th Grade",
    "subject": "Math > Fractions",
    "chapter": "Chapter 1: Fraction Foundations",
    "order": 1,
    "skills": ["like-denominators", "visual-equivalence", "unlike-denominators"],
    "description": "Sort halves and quarters, share snacks fairly, and blend a 3/4 smoothie!",
    "icon": "🍊"
  },
  "tutorPersona": {
    "name": "Coach Mia",
    "voice": "coral",
    "language": "en-US",
    "systemInstructions": "Warm, playful Socratic 1-on-1 math tutor."
  },
  "vibe": {
    "themeAnchor": "Sharing fresh orange slices and making smoothies in the family kitchen",
    "hintPatience": "high",
    "explanationLength": "bite_sized",
    "celebrationStyle": "warm_understated"
  },
  "stages": [
    {
      "id": "oranges-stage-1-sorting",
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
      "referee": {
        "requiresBoardGoal": true,
        "boardGoal": { ... },
        "strikeScaffoldAction": "NONE"
      },
      "playbook": {
        "initialSpeech": "Let's prep some snacks! Look at the orange slices on the cutting board—can you move all the exact halves onto the Halves plate, and all the exact quarters onto the Quarters plate?",
        "hookAndAnalogy": "Grouping fruit slices that are cut to the exact same size so every plate is uniform.",
        "toneAndPacing": "Warm, observant, and unhurried. Let the physical slice sizes do the work.",
        "neverDoList": [
          "Never use the phrase 'common denominator' in Stage 1.",
          "Never tell her the 1/8 slice is too small—ask her to compare its size to the other slices."
        ],
        "onBoardSolvedSpeech": "Nice sorting! You left that tiny 1/8 piece in the middle. Since it's still an orange slice, why didn't it go on the Halves or Quarters plate?",
        "masteryVibe": "The student explains in her own words that pieces on a plate must be the exact same size, and the 1/8 slice is smaller/different.",
        "masteryCelebrationSpeech": "Spot on! Slices have to be the exact same size to be counted together.",
        "trapCards": [
          {
            "id": "intruder-eighth-on-plate",
            "trap": "The student places the tiny 1/8 slice onto the Halves or Quarters plate because 'it is still an orange'.",
            "teacherMove": "Don't say it's wrong. Ask her to look closely at that tiny 1/8 slice next to the others on the plate—would it be a fair trade if two sisters each grabbed one slice from that plate?",
            "visualAction": "NONE"
          },
          {
            "id": "bigger-denominator-bigger-piece",
            "trap": "The student thinks 1/8 is larger than 1/4 or 1/2 because 8 is a bigger number.",
            "teacherMove": "Ask which slice she would rather have if she were super hungry: 1/2 of a pizza or 1/8 of a pizza.",
            "visualAction": "NONE"
          }
        ]
      }
    }
  ]
}
```
*(Note: `TutorCartridgeSchema` automatically normalizes legacy `schemaVersion: "1.0"` cartridges with `pedagogy` into `playbook` so existing imported files continue to work without breaking.)*
