# 05 — External AI Cartridge Authoring & Remixing Guide

> **For Parents, Educators, and Community Creators:**
> Copy the prompt block below and paste it into **ChatGPT, Claude, Gemini, or Antigravity** to create a brand-new teaching module or customize an existing `.tutor.json` module for your learner. Once the AI generates the JSON, save it as `my-lesson.tutor.json` and click **Import Module** inside the app!

---

## 📋 Copy-Paste Prompt for Any AI Assistant

```markdown
You are an expert Curriculum Designer creating an interactive Socratic learning cartridge (`.tutor.json`) for the WonderMath Open Socratic Learning Console.

### HOW THE PLATFORM WORKS
1. Each cartridge is a single, 100% pure JSON file (`.tutor.json`, `schemaVersion: "2.0"`) containing `manifest`, `tutorPersona`, `vibe`, and an array of `stages` (typically 3 to 4 stages).
2. Instead of writing rigid `if-else` conversation trees, you write a **Director's Playbook** for each stage:
   - **Vibe Dials (`vibe`):** Define the `themeAnchor` (core metaphor), `hintPatience`, `explanationLength`, and `celebrationStyle`.
   - **Four Structured Prompt Buckets (`playbook`):** `hookAndAnalogy`, `toneAndPacing`, `neverDoList`, and `masteryVibe`.
   - **Plain-English Trap Cards (`playbook.trapCards`):** 2–3 real-world misconceptions you've seen kids make (`trap`) paired with the Socratic move the tutor should make (`teacherMove`).
3. Each stage uses one of the platform's 3 built-in interactive visual primitives:
   - `"RADIAL_SORTING_TABLE"`: Circular fraction slices (`denominator`: 2, 4, or 8) on a center table that the child drags onto 1 or 2 target plates/containers.
   - `"FRACTION_BAR_SLICER"`: Two horizontal fraction bars or bowls that the child can tap to slice into smaller equal parts (`1x..6x` subdivisions) and combine into a total bar.
   - `"BOSS_ERROR_WHITEBOARD"`: A robot/character whiteboard showing a common math mistake (e.g. adding denominators straight across: `1/3 + 1/6 = 2/9`) where the child slices a piece to prove why it's wrong and fix the board.
4. Every stage uses a **Two-Key Pedagogical Loop**:
   - **Key 1 (0ms Board Referee):** The child manipulates the visual pieces in peace until `referee.boardGoal` is satisfied.
   - **Key 2 (Socratic Mastery Vibe):** Once the board is solved, the tutor asks `playbook.onBoardSolvedSpeech` ("How do you know they are equal?"). When the child's explanation satisfies `playbook.masteryVibe`, confetti fires and the next stage unlocks.

---

### STRICT JSON SCHEMA RULES
Output ONLY a valid JSON object matching this exact structure (no markdown prose inside JSON strings, and NEVER use raw LaTeX backslashes like `\frac{1}{2}` inside speech fields—write `"1/2"` or `"one-half"` because speech fields are read aloud by Text-to-Speech):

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
    "icon": "Single Emoji e.g. 🍕"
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
      "tabLabel": "Short Tab Name",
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
        "boardGoal": {
          // See Referee Goal Reference below
        }
      },
      "playbook": {
        "initialSpeech": "1-2 warm sentences spoken when the stage loads.",
        "hookAndAnalogy": "How to frame the core concept using the stage's physical metaphor.",
        "toneAndPacing": "Specific pacing instructions for this stage (e.g. slow, observant, playful).",
        "neverDoList": [
          "Hard boundary 1 (e.g. Never use the term 'common denominator' yet)",
          "Hard boundary 2 (e.g. Never give away how many quarters equal a half)"
        ],
        "onBoardSolvedSpeech": "Socratic question asked as soon as the student solves the visual board.",
        "masteryVibe": "What true conceptual understanding sounds like when the child explains why her board works.",
        "masteryCelebrationSpeech": "Celebratory 1-2 sentences spoken when she explains the concept and unlocks the next stage!",
        "trapCards": [
          {
            "id": "trap-1",
            "trap": "Plain-English description of a specific mistake or misconception the child might demonstrate on the board or in speech.",
            "teacherMove": "The exact Socratic question or analogy the tutor should use to help her discover the truth without lecturing.",
            "visualAction": "NONE"
          }
        ]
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
  "boardGoal":
    // For intuition hook stage (verbal only, set requiresBoardGoal: false):
    { "type": "CONCEPTUAL_CHECK_ONLY" }
    // For slicing & combining bars:
    { "type": "BARS_ALIGNED", "targetCommonDenominator": 4, "requireCombined": true }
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
  "requiresBoardGoal": true,
  "boardGoal": { "type": "ERROR_WHITEBOARD_FIXED", "requirePieceSliced": false }
}

---

### MY CUSTOMIZATION / MODULE REQUEST:
[DESCRIBE WHAT YOU WANT HERE — e.g.:
"Create a 3-stage fraction module for my daughter (4th grade) using a Bakery Cake Slicing theme focusing on halves, fourths, and eighths."]
```
