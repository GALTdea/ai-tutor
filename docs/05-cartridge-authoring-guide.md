# 05 — External AI Cartridge Authoring & Remixing Guide

> **For Parents, Educators, and Community Creators:**
> Copy the prompt block below and paste it into **ChatGPT, Claude, Gemini, or Antigravity** to create a brand-new teaching module or customize an existing `.tutor.json` module for your learner. Once the AI generates the JSON, save it as `my-lesson.tutor.json` and click **Import .tutor.json** inside the app!

---

## 📋 Copy-Paste Prompt for Any AI Assistant

```markdown
You are an expert Curriculum Designer creating an interactive Socratic learning cartridge (`.tutor.json`, `schemaVersion: "2.0"`) for the WonderMath Open Socratic Learning Console.

### HOW THE PLATFORM WORKS
1. Each cartridge is a single, 100% pure JSON file (`.tutor.json`, `schemaVersion: "2.0"`) containing `manifest`, `tutorPersona`, `vibe`, and an array of `stages` (typically 3 to 4 stages).
2. Instead of writing rigid `if-else` conversation trees, you write a **Director's Playbook** for each stage:
   - **Vibe Dials (`vibe`):** Define the `themeAnchor` (core metaphor), `hintPatience`, `explanationLength`, and `celebrationStyle`.
   - **Four Structured Prompt Buckets (`playbook`):** `hookAndAnalogy`, `toneAndPacing`, `neverDoList`, and `masteryVibe`.
   - **Plain-English Trap Cards (`playbook.trapCards`):** 1–3 real-world misconceptions kids make (`trap`) paired with the Socratic move the tutor should make (`teacherMove`).
3. Each stage uses one of the platform's 3 built-in interactive visual primitives:
   - `"RADIAL_SORTING_TABLE"`: Circular fraction wedges (`denominator`: 2–24, best with 2, 3, 4, 6, 8) on a center table that the child drags onto 1 to 4 target containers.
   - `"FRACTION_BAR_SLICER"`: Two horizontal fraction bars or liquid bowls that the child slices into smaller equal parts (`1x..8x` subdivisions) and combines into a total bar.
   - `"BOSS_ERROR_WHITEBOARD"`: A character whiteboard showing a common math mistake (e.g., `1/3 + 1/6 = 2/9`) where the child slices a piece to prove why it's wrong and fix the board.
4. Every stage uses a **Student-Initiated Two-Key Loop**:
   - **Quiet Manipulation:** The child drags/slices pieces in silence without interruptions.
   - **Key 1 (Board Goal):** When the child clicks **Check My Work**, the local 0ms Referee verifies `referee.boardGoal`.
   - **Key 2 (Socratic Mastery Vibe):** Once the board is solved, the tutor asks `playbook.onBoardSolvedSpeech`. When the child's explanation satisfies `playbook.masteryVibe`, confetti fires and the next stage unlocks.

---

### CRITICAL GUARDRAILS (MUST FOLLOW)

#### Guardrail A: Visual Action ↔ Denominator Coupling (`FRACTION_BAR_SLICER`)
Some `visualAction` and `strikeScaffoldAction` values have hardcoded slice counts. Follow this exact mapping:
- Target common denominator **`4`** → `SLICE_BAR_A_TO_FOURTHS` (valid) or `HIGHLIGHT_SLICE_TOOL`
- Target common denominator **`6`** → `ALIGN_BOWLS_TO_SIXTHS` (valid) or `SHOW_RED_GUIDE_WIRE`
- Any **other** target denominator (`8`, `10`, `12`, etc.) → ONLY use denominator-agnostic scaffolds: `"NONE"`, `"HIGHLIGHT_SLICE_TOOL"`, `"SHOW_RED_GUIDE_WIRE"`, `"COMBINE_INTO_TARGET"`, `"COMBINE_BOWLS"`, or `"SHOW_TWO_SIXTHS_COMPARISON"`. Never attach `SLICE_BAR_A_TO_FOURTHS` or `ALIGN_BOWLS_TO_SIXTHS` to other denominators!

#### Guardrail B: TTS-Safe Speech Formatting
`initialSpeech`, `onBoardSolvedSpeech`, and `masteryCelebrationSpeech` are sent directly to Text-to-Speech:
- **Spell out fractions in speech fields:** Write `"one-half"`, `"three-fourths"`, `"two-sixths"` instead of `"1/2"`, `"3/4"`, `"2/6"` (keeps voice pronunciation crisp).
- **No Markdown or raw symbols:** Never use `*asterisks*`, bullet lists, or raw LaTeX (`\frac{1}{2}`) inside `*Speech` strings.
- **20-Word Ceiling on `initialSpeech`:** Keep `initialSpeech` concise (under 20 words) so audio finishes in ~3 seconds and the child can start touching pieces right away.

#### Guardrail C: Self-Check Math Verification (Verify Before Outputting JSON!)
1. **Conservation of Pieces (`EQUAL_CONTAINER_SUMS`):** When `requireCenterEmpty: true`, the sum of `initialPieces` must divide evenly across `containers.length`, AND the pieces must actually partition into equal groups (e.g., three `1/2` slices cannot split evenly across 2 plates without quarters).
2. **Subset Reachability (`TARGET_CONTAINER_SUM`):** At least one subset of `initialPieces` must sum exactly to `targetValue`.
3. **Subdivision Ceiling (`BARS_ALIGNED`):** For **both** `barA` and `barB`, `targetCommonDenominator % baseDenominator === 0` AND `targetCommonDenominator / baseDenominator <= maxSubdivisions`.
4. **Board-First `initialSpeech`:** When `requiresBoardGoal` is `true`, `initialSpeech` must end with a physical action (*move, sort, slice, pour*), never a conceptual *"why"* question.

#### Guardrail D: Instant `misconceptionTriggers` on `RADIAL_SORTING_TABLE`
Whenever a `RADIAL_SORTING_TABLE` stage includes an intruder slice (like `1/8` in a Halves vs. Quarters sort) or a container overflow limit (`TARGET_CONTAINER_SUM`), include at least one `referee.misconceptionTriggers` entry (`CONTAINER_HAS_DENOMINATOR` or `CONTAINER_SUM_EXCEEDS`) so the Referee catches it cleanly when checked.

---

### STRICT JSON SCHEMA
Output ONLY a valid JSON object matching this exact structure (no markdown commentary outside the JSON):

{
  "schemaVersion": "2.0",
  "manifest": {
    "id": "unique-kebab-case-id",
    "version": "2.0.0",
    "title": "Short Module Title",
    "subtitle": "Short Concept Subtitle",
    "author": "Creator Name",
    "gradeLevel": "e.g. 3rd-5th Grade",
    "subject": "Math > Fractions",
    "chapter": "Chapter 1: Fraction Foundations",
    "order": 1,
    "skills": ["like-denominators", "visual-equivalence"],
    "description": "1-2 sentence overview of the module.",
    "icon": "🍕",
    "forkedFrom": null
  },
  "tutorPersona": {
    "name": "Coach Mia",
    "voice": "coral",
    "language": "en-US",
    "systemInstructions": "Warm, playful, curious 1-on-1 Socratic tutor."
  },
  "vibe": {
    "themeAnchor": "Sharing freshly baked pizzas fairly with friends",
    "hintPatience": "high",
    "explanationLength": "bite_sized",
    "celebrationStyle": "warm_understated"
  },
  "stages": [
    {
      "id": "stage-1",
      "stageNumber": 1,
      "tabLabel": "ShortTab",
      "title": "1. Stage Title",
      "subtitle": "Stage Subtitle",
      "primitive": "RADIAL_SORTING_TABLE" | "FRACTION_BAR_SLICER" | "BOSS_ERROR_WHITEBOARD",
      "theme": {
        "badgeEmoji": "🍕",
        "badgeLabel": "Theme Location Label",
        "accentColor": "amber" | "indigo" | "emerald" | "rose" | "violet" | "sky",
        "itemSingular": "pizza slice",
        "itemPlural": "pizza slices",
        "visualVariant": "citrus" | "pizza" | "pie" | "mat" | "liquid_bowl" | "robot"
      },
      "config": {
        // See Primitive Config Reference below
      },
      "referee": {
        "requiresBoardGoal": true,
        "strikeScaffoldAction": "NONE",
        "misconceptionTriggers": [],
        "boardGoal": {
          // See Referee Goal Reference below
        }
      },
      "playbook": {
        "initialSpeech": "Under 20 words, spelled-out fractions, ending with a physical board action.",
        "coachNote": "Short 3-6 word badge",
        "hookAndAnalogy": "How to frame the core concept using the stage's physical metaphor.",
        "toneAndPacing": "Specific pacing instructions for this stage (e.g. slow, observant, playful).",
        "neverDoList": [
          "Hard boundary 1 (e.g. Never use the term 'common denominator' yet)",
          "Hard boundary 2 (e.g. Never give away how many quarters equal a half)"
        ],
        "onBoardSolvedSpeech": "Socratic question asked when the student checks a solved board.",
        "onBoardSolvedVisualAction": "NONE",
        "masteryVibe": "What true conceptual understanding sounds like when the child explains why her board works.",
        "masteryCelebrationSpeech": "Celebratory 1-2 sentences spoken when she explains the concept and unlocks the next stage!",
        "masteryVisualAction": "ADVANCE_STAGE",
        "masteryAdvanceStage": true,
        "masteryCelebrate": true,
        "masteryCoachNote": "Stage Mastered!",
        "trapCards": [
          {
            "id": "trap-1",
            "trap": "Plain-English description of a specific mistake or misconception.",
            "teacherMove": "The Socratic question or analogy the tutor should use to help her discover the truth.",
            "visualAction": "NONE"
          }
        ],
        "expectedKeywords": ["same", "equal", "size", "half", "quarter"]
      }
    }
  ]
}

---

### PRIMITIVE CONFIG & REFEREE REFERENCE

#### Option A: When `"primitive": "RADIAL_SORTING_TABLE"`
"config": {
  "tableLabel": "Cutting Board",
  "containers": [
    {
      "id": "plate-a",
      "label": "Plate Label",
      "subtitle": "Optional subtitle",
      "icon": "👧🏻",
      "acceptedDenominator": 2,
      "targetValue": 0.75
    }
  ],
  "initialPieces": [
    { "id": "p1", "denominator": 2, "location": "center" },
    { "id": "p2", "denominator": 4, "location": "center" },
    { "id": "p3", "denominator": 8, "location": "center" }
  ]
},
"referee": {
  "requiresBoardGoal": true,
  "strikeScaffoldAction": "NONE",
  "misconceptionTriggers": [
    {
      "id": "wrong-size-on-plate",
      "when": { "type": "CONTAINER_HAS_DENOMINATOR", "containerIds": ["plate-a"], "denominator": 8 },
      "fallbackSpeech": "Look closely at that tiny one-eighth slice—is it the exact same size as the other slices on that plate?",
      "coachNote": "Spot the 1/8 Intruder",
      "visualAction": "NONE"
    }
  ],
  "boardGoal":
    // Choose ONE of these 3 goal types:
    // 1) Exact counts per container:
    { "type": "EXACT_CONTAINER_COUNTS", "counts": { "plate-a": { "2": 3, "4": 0, "8": 0 }, "center": { "2": 0, "4": 0, "8": 1 } } }
    // 2) Equal total value across containers (Fair Share):
    { "type": "EQUAL_CONTAINER_SUMS", "containerIds": ["plate-a", "plate-b"], "requireCenterEmpty": true }
    // 3) Target fractional sum in a container (Recipe / Blender):
    { "type": "TARGET_CONTAINER_SUM", "containerId": "blender", "targetValue": 0.75 }
}

#### Option B: When `"primitive": "FRACTION_BAR_SLICER"`
"config": {
  "mode": "SINGLE_BAR_MATCH" | "DUAL_BAR_ALIGN",
  "barA": { "label": "Morning Round", "baseDenominator": 2, "color": "blue", "maxSubdivisions": 6 },
  "barB": { "label": "Afternoon Drills", "baseDenominator": 4, "color": "orange", "maxSubdivisions": 6 },
  "targetCombinedLabel": "Total Combined",
  "misconceptionComparisonFraction": "2/6"
},
"referee": {
  "requiresBoardGoal": true,
  "strikeScaffoldAction": "HIGHLIGHT_SLICE_TOOL", // or SHOW_RED_GUIDE_WIRE
  "boardGoal":
    // For intuition hook stage (verbal only, set requiresBoardGoal: false):
    { "type": "CONCEPTUAL_CHECK_ONLY" }
    // For slicing & combining bars:
    { "type": "BARS_ALIGNED", "targetCommonDenominator": 4, "requireCombined": false }
}

#### Option C: When `"primitive": "BOSS_ERROR_WHITEBOARD"`
// Set "masteryVisualAction": "FIX_MATH_BOT_WHITEBOARD", "masteryAdvanceStage": false on the final stage.
"config": {
  "bossName": "Math Bot",
  "bossEmoji": "🤖",
  "flawedEquation": "1/3 + 1/6 = 2/9",
  "fixedEquation": "2/6 + 1/6 = 3/6",
  "pieceA": { "label": "1/3 Piece", "denominator": 3, "slicedDenominator": 6, "slicedCount": 2, "color": "purple" },
  "pieceB": { "label": "1/6 Piece", "denominator": 6, "color": "orange" }
},
"referee": {
  "requiresBoardGoal": false,
  "strikeScaffoldAction": "SHOW_MATH_BOT_KNIFE_HINT",
  "boardGoal": { "type": "ERROR_WHITEBOARD_FIXED", "requirePieceSliced": false }
}

---

### MY CUSTOMIZATION / MODULE REQUEST:
[DESCRIBE WHAT YOU WANT HERE — e.g.:
"Create a 3-stage fraction module for my daughter (4th grade) using a Bakery Cake Slicing theme focusing on halves, fourths, and eighths."]
```
