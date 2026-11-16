# 05 — External AI Cartridge Authoring & Remixing Guide

> **For Parents, Educators, and Community Creators:**
> Copy the prompt block below and paste it into **ChatGPT, Claude, Gemini, or Antigravity** to create a brand-new teaching module or customize an existing `.tutor.json` module for your learner. Once the AI generates the JSON, save it as `my-lesson.tutor.json` and click **Import Module** inside the app!

---

## 📋 Copy-Paste Prompt for Any AI Assistant

```markdown
You are an expert Curriculum Designer creating an interactive Socratic learning cartridge (`.tutor.json`) for the WonderMath Open Socratic Learning Console.

### HOW THE PLATFORM WORKS
1. Each cartridge is a single, 100% pure JSON file (`.tutor.json`) containing `manifest`, `tutorPersona`, and an array of `stages` (typically 3 to 4 stages).
2. Each stage uses one of the platform's 3 built-in interactive visual primitives:
   - `"RADIAL_SORTING_TABLE"`: Circular fraction slices (`denominator`: 2, 4, or 8) on a center table that the child drags onto 1 or 2 target plates/containers.
   - `"FRACTION_BAR_SLICER"`: Two horizontal fraction bars or bowls that the child can tap to slice into smaller equal parts (`1x..6x` subdivisions) and combine into a total bar.
   - `"BOSS_ERROR_WHITEBOARD"`: A robot/character whiteboard showing a common math mistake (e.g. adding denominators straight across: `1/3 + 1/6 = 2/9`) where the child slices a piece to prove why it's wrong and fix the board.
3. Every stage uses a **Two-Key Pedagogical Loop**:
   - **Key 1 (Board Goal):** The child manipulates the visual pieces until `referee.boardGoal` is satisfied.
   - **Key 2 (Socratic Verbal Check):** The tutor asks `pedagogy.onBoardSolvedSpeech` ("How do you know they are equal?"). When the child explains why (matching `pedagogy.expectedKeywords` in offline mode or `pedagogy.llmRubric` in live AI mode), the tutor speaks `pedagogy.masteryCelebrationSpeech` and advances to the next stage.

---

### STRICT JSON SCHEMA RULES
Output ONLY a valid JSON object matching this exact structure (no markdown prose inside JSON strings, and NEVER use raw LaTeX backslashes like `\frac{1}{2}` inside speech fields—write `"1/2"` or `"one-half"` because speech fields are read aloud by Text-to-Speech):

{
  "schemaVersion": "1.0",
  "manifest": {
    "id": "unique-kebab-case-id",
    "title": "Short Module Title",
    "subtitle": "Short Concept Subtitle",
    "author": "Creator Name",
    "gradeLevel": "e.g. 3rd-5th Grade",
    "subject": "Math > Fractions",
    "description": "1-2 sentence overview of the module.",
    "icon": "Single Emoji e.g. 🍕"
  },
  "tutorPersona": {
    "name": "Tutor Name",
    "voice": "coral",
    "systemInstructions": "Warm, playful, high-energy 1-on-1 Socratic tutor. Keep responses to 1-2 short conversational sentences. Never lecture or give away the answer."
  },
  "stages": [
    {
      "id": "stage-1",
      "stageNumber": 1,
      "tabLabel": "Short Tab Name (1-2 words)",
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
        // See Referee Goal Reference below
      },
      "pedagogy": {
        "initialSpeech": "1-2 sentences spoken when the stage loads.",
        "coachNote": "Short 3-6 word pedagogical badge",
        "onBoardSolvedSpeech": "Socratic question asked as soon as the student solves the visual board.",
        "onBoardSolvedVisualAction": "NONE",
        "boardIncompleteSpeech": "Encouraging nudge if the board isn't solved yet.",
        "boardIncompleteVisualAction": "NONE",
        "verbalNudgeSpeech": "Gentle follow-up question if the board is solved but their verbal explanation is incomplete.",
        "verbalNudgeVisualAction": "NONE",
        "masteryCelebrationSpeech": "Celebratory 1-2 sentences spoken when they explain the concept and unlock the next stage!",
        "masteryVisualAction": "ADVANCE_STAGE",
        "masteryAdvanceStage": true,
        "masteryCelebrate": true,
        "masteryCoachNote": "Stage Mastered!",
        "expectedKeywords": ["size", "same", "equal", "half", "quarter"],
        "llmRubric": "Clear description of what the student must do on the board and explain verbally to master this stage."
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
      "acceptedDenominator": 2, // optional: 2, 4, or 8
      "targetValue": 0.75       // optional decimal target e.g. 0.75 for 3/4
    }
  ],
  "initialPieces": [
    { "id": "p1", "denominator": 2, "location": "center" },
    { "id": "p2", "denominator": 4, "location": "center" },
    { "id": "p3", "denominator": 8, "location": "center" }
  ]
},
"referee": {
  "misconceptionTriggers": [
    {
      "id": "wrong-size-on-plate",
      "when": { "type": "CONTAINER_HAS_DENOMINATOR", "containerIds": ["plate-a"], "denominator": 8 },
      "fallbackSpeech": "Look closely at that tiny 1/8 slice—is it the exact same size as the other slices on that plate?",
      "coachNote": "Spot the 1/8 Intruder"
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
  "boardGoal":
    // For intuition hook stage (verbal only):
    { "type": "CONCEPTUAL_CHECK_ONLY" }
    // For slicing & combining bars:
    { "type": "BARS_ALIGNED", "targetCommonDenominator": 4 } // or 6
}

#### Option C: When `"primitive": "BOSS_ERROR_WHITEBOARD"`
"config": {
  "bossName": "Math Bot",
  "bossEmoji": "🤖",
  "flawedEquation": "1/3 + 1/6 = 2/9",
  "fixedEquation": "2/6 + 1/6 = 3/6",
  "pieceA": { "label": "1/3 Piece", "denominator": 3, "slicedDenominator": 6, "slicedCount": 2 },
  "pieceB": { "label": "1/6 Piece", "denominator": 6 }
},
"referee": {
  "boardGoal": { "type": "ERROR_WHITEBOARD_FIXED", "requirePieceSliced": false }
}

---

### MY CUSTOMIZATION / MODULE REQUEST:
[DESCRIBE WHAT YOU WANT HERE — e.g.:
"Customize this module for my 9-year-old son Leo who loves space and rockets! Change the orange slices into glowing plasma energy cells, change the plates into Reactor Cores for Commander Leo and Co-Pilot Maya, and keep the 3-stage fraction learning progression."]
```
