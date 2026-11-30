# 05 — External AI Cartridge Authoring & Remixing Guide

> **For Parents, Educators, and Community Creators:**
> Copy the prompt block below and paste it into **ChatGPT, Claude, Gemini, or Antigravity** to create a brand-new teaching module or customize an existing `.tutor.json` module for your learner. Once the AI generates the JSON, save it as `my-lesson.tutor.json` and click **Import .tutor.json** inside the app!

---

## 📋 Copy-Paste Prompt for Any AI Assistant

```markdown
You are an expert Curriculum Designer creating an interactive Socratic learning cartridge (`.tutor.json`, `schemaVersion: "2.0"`) for the WonderMath Open Socratic Learning Console.

### HOW THE PLATFORM WORKS
1. Each cartridge is a single, 100% pure JSON file (`.tutor.json`, `schemaVersion: "2.0"`) containing `manifest`, `tutorPersona`, `vibe`, an optional `introLesson` (**Stage 0: Concept Theater — "I Do"**), and an array of `stages` (typically 3 to 4 stages — **"We Do → You Do → Boss"**).
2. **Stage 0 (`introLesson`, Optional Concept Theater):** Gives the child a crisp **1–3 minute** conceptual foundation (`60–180s` sweet spot, schema accepts `30–300s`) using **6–8 concise micro-beats** (schema accepts `3–15`, `durationSec: 6–30s`) paired with 8 built-in visual templates:
   - **One Micro-Action Per Beat (`15–28` words):** Keep `narration` brief and use natural clause pauses (`...` or `—`) between visual transitions so animations breathe with the narrator.
   - **Show, Don't Tell:** Never use `CONCEPT_CALLOUT` when a spatial, numeric, or diagram template (`DIAGRAM_SPOTLIGHT`, `COORDINATE_WALK`, `NUMBER_LINE_DEMO`, `FRACTION_SLICE_DEMO`, `TREE_SPLIT_DEMO`) can demonstrate the concept visually; reserve `CONCEPT_CALLOUT` for vocabulary hooks or lesson framing.
2. Instead of writing rigid `if-else` conversation trees, you write a **Director's Playbook** for each stage:
   - **Vibe Dials (`vibe`):** Define the `themeAnchor` (core metaphor), `hintPatience`, `explanationLength`, and `celebrationStyle`.
   - **Four Structured Prompt Buckets (`playbook`):** `hookAndAnalogy`, `toneAndPacing`, `neverDoList`, and `masteryVibe`.
   - **Plain-English Trap Cards (`playbook.trapCards`):** 1–3 real-world misconceptions kids make (`trap`) paired with the Socratic move the tutor should make (`teacherMove`).
3. Each stage pairs a **Curated `visualPack` Universe** (`"default" | "space-station" | "alchemist-lab" | "bakery-kitchen" | "ancient-atlas" | "nature-field" | "cyber-circuit" | "dojo-arena" | "ocean-reef"`) with one of the platform's 7 built-in interactive cognitive primitives:
   - `"RADIAL_SORTING_TABLE"`: Circular fraction wedges (`denominator`: 2–24, best with 2, 3, 4, 6, 8) on a center table that the child drags onto 1 to 4 target containers.
   - `"FRACTION_BAR_SLICER"`: Two horizontal fraction bars or liquid bowls that the child slices into smaller equal parts (`1x..8x` subdivisions) and combines into a total bar.
   - `"BOSS_ERROR_WHITEBOARD"`: A character whiteboard showing a flawed math equation or conceptual claim (`flawedEquation` -> `fixedEquation`), optionally paired with fraction slice proof pieces (`pieceA`, `pieceB`).
   - `"BUCKET_CLASSIFIER"`: 2–4 category buckets where the child drags labeled/emoji cards from a deck (`EXACT_BUCKET_ITEMS`).
   - `"SEQUENCE_TRACK"`: Either a discrete ordering track (`layoutMode: "TIMELINE_RAIL"`, `EXACT_SEQUENCE_ORDER`) or a scaled mathematical number line (`layoutMode: "NUMBER_LINE"`, `TARGET_LINE_POSITIONS`).
   - `"NODE_TREE_BUILDER"`: Interactive branching factor tree (`layoutMode: "FACTOR_TREE"`, `VALID_PRIME_FACTORIZATION`) or concept tree (`layoutMode: "CONCEPT_TREE"`, `TARGET_LEAF_SET`).
   - `"HOTSPOT_CANVAS"`: Curated vector diagram (`"coordinate-quadrant"`, `"us-colonies-regions"`, or `"plant-cell"`) with strict `anchorId` drop pins (`ALL_PINS_MATCHED`).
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
- **Stage 0 Beat `narration` Budget:** Keep each beat's `narration` to **15–28 words** (one micro-action per beat, `max 500 chars`), TTS-safe (spelled-out fractions, no markdown/LaTeX), using `...` or `—` for natural pacing pauses.

#### Guardrail C: Self-Check Math Verification (Verify Before Outputting JSON!)
1. **Conservation of Pieces (`EQUAL_CONTAINER_SUMS`):** When `requireCenterEmpty: true`, the sum of `initialPieces` must divide evenly across `containers.length`, AND the pieces must actually partition into equal groups (e.g., three `1/2` slices cannot split evenly across 2 plates without quarters).
2. **Subset Reachability (`TARGET_CONTAINER_SUM`):** At least one subset of `initialPieces` must sum exactly to `targetValue`.
3. **Subdivision Ceiling (`BARS_ALIGNED`):** For **both** `barA` and `barB`, `targetCommonDenominator % baseDenominator === 0` AND `targetCommonDenominator / baseDenominator <= maxSubdivisions`.
4. **Board-First `initialSpeech`:** When `requiresBoardGoal` is `true`, `initialSpeech` must end with a physical action (*move, sort, slice, pour*), never a conceptual *"why"* question.

#### Guardrail D: Instant `misconceptionTriggers` & Visual Grounding Rule
- Whenever a `RADIAL_SORTING_TABLE` stage includes an intruder slice (like `1/8` in a Halves vs. Quarters sort) or a container overflow limit (`TARGET_CONTAINER_SUM`), include at least one `referee.misconceptionTriggers` entry (`CONTAINER_HAS_DENOMINATOR` or `CONTAINER_SUM_EXCEEDS`) so the Referee catches it cleanly when checked.
- **Visual Grounding Rule:** Match `hookAndAnalogy`, `onBoardSolvedSpeech`, and `trapCards` strictly to what the active primitive draws on screen. Reserve *"shaded spaces / slices / bars"* language for `RADIAL_SORTING_TABLE` and `FRACTION_BAR_SLICER`. For `BUCKET_CLASSIFIER` (text/emoji cards only), use number-pattern or card-label prompts.

#### Guardrail E: 3-Mode Key 2 (`playbook.masteryCheck`) & Optional `fluencyReps[]` / `transferPrompt`
Choose the right Key 2 check for each stage:
- `{ "type": "OPEN_SOCRATIC" }` *(default if omitted)*: Freeform voice/text evaluated against `masteryVibe` (optionally paired with `playbook.transferPrompt` for a quick fresh-number stretch).
- `{ "type": "MULTIPLE_CHOICE", "question?": "...", "options": [{ "id": "a", "label": "...", "isCorrect": true }, { "id": "b", "label": "...", "isCorrect": false, "trapId": "trap-1" }] }` (2–4 options): 0ms diagnostic hinge question mapped to `trapCards[].id`.
- `{ "type": "SHORT_INPUT", "question?": "...", "placeholder": "...", "acceptedValues": ["4/4", "1"], "numericEquivalent": 1, "escalateToLLMOnMiss": true }`: 0ms exact/numeric normalizer with optional LLM fallback.
- Optional `playbook.fluencyReps` (`1..4` items of `MULTIPLE_CHOICE` or `SHORT_INPUT` with `{ id, type, prompt, options | acceptedValues, successSpeech? }`): runs deterministic **Quick Check 1 of N** fluency reps right after Key 1 passes.
When using `MULTIPLE_CHOICE` or `SHORT_INPUT`, ensure `onBoardSolvedSpeech` (or `question`) asks the exact question those options/inputs answer.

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
  "introLesson": {
    "type": "AI_STORYBOARD",
    "title": "Why Slice Size Matters",
    "estimatedSeconds": 90,
    "visualPack": "bakery-kitchen",
    "beats": [
      {
        "id": "beat-1",
        "headline": "Equal Slices First",
        "narration": "Before adding two fractions together, check if the slices are the exact same size! If one slice is bigger than the other, counting them together would not be fair.",
        "durationSec": 15,
        "visual": {
          "type": "CONCEPT_CALLOUT",
          "heroText": "Same Size = Fair Addition",
          "heroEmoji": "🍕",
          "callouts": [
            { "id": "c1", "title": "Denominator", "detail": "Total equal parts in one whole", "emoji": "🔪", "tone": "info" },
            { "id": "c2", "title": "Numerator", "detail": "How many equal parts you have", "emoji": "✨", "tone": "success" }
          ]
        }
      }
    ]
  },
  "stages": [
    {
      "id": "stage-1",
      "stageNumber": 1,
      "tabLabel": "ShortTab",
      "title": "1. Stage Title",
      "subtitle": "Stage Subtitle",
      "primitive": "RADIAL_SORTING_TABLE" | "FRACTION_BAR_SLICER" | "BOSS_ERROR_WHITEBOARD" | "BUCKET_CLASSIFIER" | "SEQUENCE_TRACK" | "NODE_TREE_BUILDER" | "HOTSPOT_CANVAS",
      "theme": {
        "badgeEmoji": "🍕",
        "badgeLabel": "Theme Location Label",
        "accentColor": "amber" | "indigo" | "emerald" | "rose" | "violet" | "sky",
        "itemSingular": "pizza slice",
        "itemPlural": "pizza slices",
        "visualPack": "default" | "space-station" | "alchemist-lab" | "bakery-kitchen" | "ancient-atlas" | "nature-field" | "cyber-circuit" | "dojo-arena" | "ocean-reef",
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
        "masteryCheck": { "type": "OPEN_SOCRATIC" },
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
// Note: pieceA and pieceB are optional! Omit them for non-fraction equation or conceptual claim debugging.
"config": {
  "bossName": "Math Bot",
  "bossEmoji": "🤖",
  "flawedEquation": "1/3 + 1/6 = 2/9",
  "fixedEquation": "2/6 + 1/6 = 3/6",
  "hintClueText": "Optional hint card text for text/equation-only boss stages",
  "pieceA": { "label": "1/3 Piece", "denominator": 3, "slicedDenominator": 6, "slicedCount": 2, "color": "purple" },
  "pieceB": { "label": "1/6 Piece", "denominator": 6, "color": "orange" }
},
"referee": {
  "requiresBoardGoal": false,
  "strikeScaffoldAction": "SHOW_MATH_BOT_KNIFE_HINT",
  "boardGoal": { "type": "ERROR_WHITEBOARD_FIXED", "requirePieceSliced": false }
}

#### Option D: When `"primitive": "BUCKET_CLASSIFIER"`
"config": {
  "deckLabel": "Card Deck",
  "buckets": [
    { "id": "prime", "label": "Prime Numbers", "subtitle": "Exactly 2 factors", "icon": "⚡" },
    { "id": "composite", "label": "Composite Numbers", "subtitle": "3 or more factors", "icon": "🧱" }
  ],
  "items": [
    { "id": "c1", "label": "7", "emoji": "🔮", "subtitle": "1 × 7" },
    { "id": "c2", "label": "9", "emoji": "🧱", "subtitle": "1, 3, 9" }
  ]
},
"referee": {
  "requiresBoardGoal": true,
  "strikeScaffoldAction": "HIGHLIGHT_MISPLACED_ITEMS",
  "misconceptionTriggers": [
    {
      "id": "nine-is-odd-not-prime",
      "when": { "type": "ITEM_IN_BUCKET", "itemId": "c2", "bucketId": "prime" },
      "fallbackSpeech": "Careful with nine! It is an odd number, but can you divide nine evenly by three?",
      "coachNote": "Odd != Prime Trap",
      "visualAction": "NONE"
    }
  ],
  "boardGoal": {
    "type": "EXACT_BUCKET_ITEMS",
    "mapping": { "prime": ["c1"], "composite": ["c2"] }
  }
}

#### Option E: When `"primitive": "SEQUENCE_TRACK"`
// Mode 1: Discrete Ordering Rail ("layoutMode": "TIMELINE_RAIL")
"config": {
  "layoutMode": "TIMELINE_RAIL",
  "trackLabel": "Order from Least to Greatest",
  "items": [
    { "id": "s1", "label": "0.25", "emoji": "🧪" },
    { "id": "s2", "label": "1/2", "emoji": "⚗️" },
    { "id": "s3", "label": "0.75", "emoji": "🔮" }
  ]
},
"referee": {
  "requiresBoardGoal": true,
  "strikeScaffoldAction": "SHOW_SEQUENCE_HINTS",
  "boardGoal": { "type": "EXACT_SEQUENCE_ORDER", "orderedIds": ["s1", "s2", "s3"] }
}
// Mode 2: Scaled Mathematical Number Line ("layoutMode": "NUMBER_LINE")
"config": {
  "layoutMode": "NUMBER_LINE",
  "trackLabel": "Fuel Gauge Number Line",
  "min": 0,
  "max": 1,
  "step": 0.25,
  "tickFormat": "fraction",
  "pins": [
    { "id": "pin-a", "label": "1/2", "emoji": "🚀", "initialValue": 0 },
    { "id": "pin-b", "label": "3/4", "emoji": "🛰️", "initialValue": 0 }
  ]
},
"referee": {
  "requiresBoardGoal": true,
  "strikeScaffoldAction": "SHOW_SEQUENCE_HINTS",
  "boardGoal": { "type": "TARGET_LINE_POSITIONS", "targets": { "pin-a": 0.5, "pin-b": 0.75 } }
}

#### Option F: When `"primitive": "NODE_TREE_BUILDER"`
// Mode 1: Prime Factor Tree ("layoutMode": "FACTOR_TREE", order-independent)
"config": {
  "layoutMode": "FACTOR_TREE",
  "treeLabel": "Factor 24 into Primes",
  "rootValue": 24
},
"referee": {
  "requiresBoardGoal": true,
  "strikeScaffoldAction": "SHOW_TREE_SPLIT_HINT",
  "misconceptionTriggers": [
    {
      "id": "composite-left",
      "when": { "type": "COMPOSITE_LEAF_LEFT" },
      "fallbackSpeech": "Look closely at the bottom numbers—can any of them still be split into smaller factors?",
      "coachNote": "Keep Factoring Composites",
      "visualAction": "NONE"
    }
  ],
  "boardGoal": { "type": "VALID_PRIME_FACTORIZATION" }
}
// Mode 2: Concept Tree ("layoutMode": "CONCEPT_TREE")
"config": {
  "layoutMode": "CONCEPT_TREE",
  "treeLabel": "Parts of a Sentence",
  "rootLabel": "Sentence",
  "rootEmoji": "📝",
  "availableNodes": [
    { "id": "subj", "label": "Subject", "emoji": "🧑" },
    { "id": "pred", "label": "Predicate", "emoji": "🏃" }
  ]
},
"referee": {
  "requiresBoardGoal": true,
  "strikeScaffoldAction": "SHOW_TREE_SPLIT_HINT",
  "boardGoal": { "type": "TARGET_LEAF_SET", "expectedLeafIds": ["subj", "pred"] }
}

#### Option G: When `"primitive": "HOTSPOT_CANVAS"`
// Allowed templateId -> exact anchorId allowlists:
// - "coordinate-quadrant": ["origin", "x-axis", "y-axis", "pt-2-3", "pt-3-2", "pt-4-1", "pt-1-4"]
// - "us-colonies-regions": ["new-england", "middle-colonies", "southern-colonies", "appalachian-mountains", "atlantic-ocean"]
// - "plant-cell": ["cell-wall", "cell-membrane", "nucleus", "chloroplast", "vacuole", "cytoplasm"]
"config": {
  "templateId": "coordinate-quadrant",
  "canvasLabel": "Coordinate Quadrant Grid",
  "labels": [
    { "id": "lbl-2-3", "text": "(2, 3)", "emoji": "⭐" },
    { "id": "lbl-3-2", "text": "(3, 2)", "emoji": "🪐" }
  ],
  "extraAnchorIds": ["origin"]
},
"referee": {
  "requiresBoardGoal": true,
  "strikeScaffoldAction": "HIGHLIGHT_UNMATCHED_PINS",
  "misconceptionTriggers": [
    {
      "id": "swapped-xy",
      "when": { "type": "LABEL_ON_ANCHOR", "labelId": "lbl-2-3", "anchorId": "pt-3-2" },
      "fallbackSpeech": "Careful! Remember to walk along the bottom X-axis first, then climb up the Y-axis!",
      "coachNote": "Walk X Before Climbing Y",
      "visualAction": "NONE"
    }
  ],
  "boardGoal": { "type": "ALL_PINS_MATCHED", "matches": { "pt-2-3": "lbl-2-3", "pt-3-2": "lbl-3-2" } }
}

---

### STAGE 0 VISUAL TEMPLATE MENU (`introLesson.beats[].visual`, 3–15 beats)
- `"CONCEPT_CALLOUT"`: `{ "type": "CONCEPT_CALLOUT", "heroText": "...", "heroSubtext?": "...", "heroEmoji?": "...", "callouts": [{ "id": "c1", "title": "...", "detail": "...", "emoji?": "...", "tone": "accent"|"info"|"success"|"warning" }] }`
- `"COMPARE_CARDS"`: `{ "type": "COMPARE_CARDS", "variant": "neutral"|"myth-vs-fact", "left": { "title": "...", "badge?": "...", "heroValue": "...", "emoji?": "...", "points": ["..."] }, "right": { ... }, "takeaway?": "..." }`
- `"FRACTION_SLICE_DEMO"`: `{ "type": "FRACTION_SLICE_DEMO", "shape": "bar"|"circle", "models": [{ "label": "...", "numerator": 2, "denominator": 4, "color": "indigo", "highlightSplitFrom?": 2 }], "equalityNote?": "..." }`
- `"TREE_SPLIT_DEMO"`: `{ "type": "TREE_SPLIT_DEMO", "mode": "FACTOR_TREE"|"CONCEPT_TREE", "rootLabel": "24", "rootValue?": 24, "nodes": [{ "id": "n0", "parentId": null, "label": "24", "value?": 24, "isLeafHighlight?": false, "stepOrder?": 0 }] }`
- `"NUMBER_LINE_DEMO"`: `{ "type": "NUMBER_LINE_DEMO", "min": 0, "max": 1, "step": 0.25, "tickFormat": "fraction"|"decimal", "markers": [{ "value": 0.5, "label": "1/2", "emoji?": "🚀" }], "hops": [{ "from": 0, "to": 0.5, "label": "+1/2" }] }`
- `"COORDINATE_WALK"`: `{ "type": "COORDINATE_WALK", "maxGrid": 5, "point": { "x": 2, "y": 3, "label": "(2, 3)", "emoji?": "⭐" }, "xStepLabel": "Over X", "yStepLabel": "Up Y" }`
- `"TIMELINE_STEP_DEMO"`: `{ "type": "TIMELINE_STEP_DEMO", "steps": [{ "id": "s1", "badge": "Step 1", "title": "...", "detail": "...", "emoji?": "..." }] }`
- `"DIAGRAM_SPOTLIGHT"`: `{ "type": "DIAGRAM_SPOTLIGHT", "templateId": "coordinate-quadrant"|"us-colonies-regions"|"plant-cell", "spotlights": [{ "anchorId": "<from allowlist below>", "label": "...", "detail?": "...", "emoji?": "..." }] }`

#### Option B: `"HUMAN_VIDEO"` (YouTube Clip or `.mp4`/`.webm`)
```json
"introLesson": {
  "type": "HUMAN_VIDEO",
  "title": "Quick YouTube Concept Clip",
  "estimatedSeconds": 90,
  "visualPack": "default",
  "videoUrl": "https://www.youtube.com/watch?v=VIDEO_ID",
  "startSec": 15,
  "endSec": 105,
  "coachPrompt": "Watch this short video, then click Start Practice when you're ready!",
  "keyTakeaways": ["Key idea 1", "Key idea 2"],
  "chapters": [{ "label": "Core Concept", "timeSec": 15 }, { "label": "Worked Example", "timeSec": 55 }],
  "checkpoints": [
    {
      "id": "cp-1",
      "timeSec": 40,
      "question": "Pause & Predict: Which coordinate axis do we walk across first?",
      "options": [
        { "id": "a", "label": "X-axis (horizontal)", "isCorrect": true },
        { "id": "b", "label": "Y-axis (vertical)", "isCorrect": false }
      ]
    }
  ],
  "comprehensionCheck": {
    "type": "MULTIPLE_CHOICE",
    "question": "Which step comes first when plotting (4, 2)?",
    "options": [
      { "id": "a", "label": "Correct takeaway", "isCorrect": true },
      { "id": "b", "label": "Common mix-up", "isCorrect": false }
    ]
  }
}
```

### MY CUSTOMIZATION / MODULE REQUEST:
[DESCRIBE WHAT YOU WANT HERE — e.g.:
"Create a 3-stage fraction module for my daughter (4th grade) using a Bakery Cake Slicing theme focusing on halves, fourths, and eighths."]
```
