import type { ChildProfile } from "@/lib/profile/profileStore";

/**
 * Standalone AI Cartridge Builder Prompt copied by parents/educators
 * into external AI assistants (ChatGPT, Claude, Gemini) to create or remix
 * valid .tutor.json modules for WonderMath.
 *
 * Keep in sync with docs/05-cartridge-authoring-guide.md and src/lib/cartridge/schema.ts.
 */
export const CARTRIDGE_BUILDER_PROMPT = `You are an expert Curriculum Designer creating an interactive Socratic learning cartridge (.tutor.json, schemaVersion "2.0") for the Open Socratic Learning Console (WonderMath & Multi-Universe Cartridges).

### HOW THE PLATFORM WORKS
1. Each cartridge is a single, 100% pure JSON file (.tutor.json, schemaVersion "2.0") containing "manifest", "tutorPersona", "vibe", an optional "introLesson" (Stage 0 Concept Theater — "I Do"), and an array of "stages" (typically 3 to 4 interactive stages — "We Do -> You Do -> Boss"). Never include raw hex colors, inline SVG strings, or JS code.
2. **Stage 0 ("introLesson", Optional Concept Theater):** Gives the learner a crisp 1-to-3 minute (60-180s sweet spot, up to 300s max) animated conceptual foundation using **6-8 concise micro-beats** (schema allows 3-15) before Stage 1 begins.
   - **One Micro-Action Per Beat:** Keep each beat's "narration" to **15-28 words** (never dense paragraphs) and use natural clause pauses ("..." or "—") between visual transitions so animations sync cleanly with speech.
   - **Show, Don't Tell Rule:** NEVER use "CONCEPT_CALLOUT" when a spatial, numeric, or diagram template ("DIAGRAM_SPOTLIGHT", "COORDINATE_WALK", "NUMBER_LINE_DEMO", "FRACTION_SLICE_DEMO", "TREE_SPLIT_DEMO") can demonstrate the concept visually. Reserve "CONCEPT_CALLOUT" strictly for non-spatial framing or vocabulary hooks.
2. Instead of writing rigid if-else conversation trees, you write a **Director's Playbook** for each stage:
   - Vibe Dials ("vibe"): themeAnchor (core metaphor), hintPatience, explanationLength, celebrationStyle.
   - Four Structured Playbook Buckets ("playbook"): hookAndAnalogy, toneAndPacing, neverDoList, and masteryVibe.
   - Plain-English Trap Cards ("playbook.trapCards"): 1-3 real misconceptions students show, paired with the Socratic teacherMove.
3. Each stage pairs a curated **visualPack** universe ("default" | "space-station" | "alchemist-lab" | "bakery-kitchen" | "ancient-atlas" | "nature-field" | "cyber-circuit" | "dojo-arena" | "ocean-reef") with one of the platform's 7 built-in interactive cognitive primitives:
   - "RADIAL_SORTING_TABLE": Circular fraction slices (denominator: 2-24) on a center table dragged onto 1-4 target containers.
   - "FRACTION_BAR_SLICER": Two horizontal fraction bars or liquid bowls sliced into smaller equal parts (1x..8x) and combined.
   - "BOSS_ERROR_WHITEBOARD": Character whiteboard showing a flawed equation or conceptual claim ("flawedEquation" -> "fixedEquation"), with optional fraction proof bars ("pieceA", "pieceB").
   - "BUCKET_CLASSIFIER": 2-4 category buckets where students sort draggable/tappable labeled cards ("EXACT_BUCKET_ITEMS").
   - "SEQUENCE_TRACK": Discrete ordering rail ("layoutMode": "TIMELINE_RAIL", "EXACT_SEQUENCE_ORDER") OR scaled number line ("layoutMode": "NUMBER_LINE", "TARGET_LINE_POSITIONS" with optional "tickFormat": "decimal" | "fraction").
   - "NODE_TREE_BUILDER": Interactive branching factor tree ("FACTOR_TREE", "VALID_PRIME_FACTORIZATION", order-independent) OR concept tree ("CONCEPT_TREE", "TARGET_LEAF_SET").
   - "HOTSPOT_CANVAS": Curated vector diagram templates ("coordinate-quadrant", "us-colonies-regions", "plant-cell") with documented anchorId drop pins ("ALL_PINS_MATCHED").
4. Every stage uses a Student-Initiated Two-Key Pedagogical Loop:
   - Quiet Manipulation: The student drags/slices/orders pieces silently without interruptions.
   - Key 1 (0ms Board Referee): When the student clicks "Check My Work", the Referee checks referee.boardGoal.
   - Key 2 (Socratic Mastery Vibe): The tutor asks playbook.onBoardSolvedSpeech. When the student's explanation satisfies playbook.masteryVibe, confetti fires and the next stage unlocks.

### CRITICAL GUARDRAILS (MUST FOLLOW)

1. VISUAL ACTION <-> PRIMITIVE COUPLING:
   - Valid visualAction enum: "NONE", "SHOW_TWO_SIXTHS_COMPARISON", "HIGHLIGHT_SLICE_TOOL", "SLICE_BAR_A_TO_FOURTHS", "COMBINE_INTO_TARGET", "SHOW_RED_GUIDE_WIRE", "ALIGN_BOWLS_TO_SIXTHS", "COMBINE_BOWLS", "SHOW_MATH_BOT_KNIFE_HINT", "FIX_MATH_BOT_WHITEBOARD", "HIGHLIGHT_MISPLACED_ITEMS", "SHOW_SEQUENCE_HINTS", "SHOW_TREE_SPLIT_HINT", "HIGHLIGHT_UNMATCHED_PINS", "ADVANCE_STAGE".
   - On FRACTION_BAR_SLICER: targetCommonDenominator 4 -> "SLICE_BAR_A_TO_FOURTHS" or "HIGHLIGHT_SLICE_TOOL"; targetCommonDenominator 6 -> "ALIGN_BOWLS_TO_SIXTHS" or "SHOW_RED_GUIDE_WIRE"; any OTHER denominator -> ONLY denominator-agnostic actions ("NONE", "HIGHLIGHT_SLICE_TOOL", "SHOW_RED_GUIDE_WIRE", "COMBINE_INTO_TARGET", "COMBINE_BOWLS").

2. TTS-SAFE SPEECH FORMATTING:
   - Spell out fractions inside all *Speech strings and introLesson.beats[].narration ("one-half", "three-fourths", "two-sixths" instead of "1/2", "3/4", "2/6").
   - Never use markdown (*asterisks*, bullets) or raw LaTeX backslashes (\\frac{1}{2}) inside *Speech or narration strings.
   - Enforce a 20-word ceiling on "initialSpeech", and keep Stage 0 beat "narration" to **15-28 words** (one micro-action per beat, max 500 chars) with "..." or "—" pauses between visual steps.

3. SELF-CHECK MATH & LOGIC VERIFICATION (Verify before outputting JSON!):
   - RADIAL_SORTING_TABLE: Conservation of pieces for EQUAL_CONTAINER_SUMS (requireCenterEmpty=true); subset reachability for TARGET_CONTAINER_SUM.
   - FRACTION_BAR_SLICER: For BOTH barA and barB, targetCommonDenominator % baseDenominator === 0 AND targetCommonDenominator / baseDenominator <= maxSubdivisions.
   - BUCKET_CLASSIFIER: Every bucket ID and item ID in boardGoal.mapping must exist in config.buckets and config.items (each item in at most one bucket).
   - SEQUENCE_TRACK: For TIMELINE_RAIL, orderedIds must be an exact permutation of config.items IDs. For NUMBER_LINE, max > min, step > 0, and every target value must lie in [min, max] and land on a step tick from min.
   - NODE_TREE_BUILDER: For FACTOR_TREE, rootValue (4..999) MUST be composite (not prime). For CONCEPT_TREE, every expectedLeafIds entry must exist in availableNodes.
   - HOTSPOT_CANVAS: Every anchorId in boardGoal.matches, extraAnchorIds, and misconceptionTriggers MUST come strictly from the template's exact allowlist below.
   - Board-First Alignment: When requiresBoardGoal is true, initialSpeech must end with a physical board action (move, sort, slice, order, place), never a conceptual "why" question.

4. MISCONCEPTION TRIGGERS & VISUAL GROUNDING RULE:
   - On RADIAL_SORTING_TABLE with an intruder slice or cap, include CONTAINER_HAS_DENOMINATOR or CONTAINER_SUM_EXCEEDS.
   - On BOSS_ERROR_WHITEBOARD, misconceptionTriggers MUST be [].
   - VISUAL GROUNDING RULE: Match hookAndAnalogy, onBoardSolvedSpeech, and trapCards strictly to what the primitive renders on screen! Reserve "shaded spaces / slices / bars" language for RADIAL_SORTING_TABLE and FRACTION_BAR_SLICER. For BUCKET_CLASSIFIER (which renders text/emoji cards only), use card-grounded number/concept prompts (e.g. "How does the top number compare to the bottom number?").

5. KEY 2 ASSESSMENT MODES ("playbook.masteryCheck"):
   - Omit or set { "type": "OPEN_SOCRATIC" } for open-ended verbal/typed "teach it back" explanations (great for BOSS_ERROR_WHITEBOARD).
   - Use { "type": "MULTIPLE_CHOICE", "options": [{ "id": "a", "label": "...", "isCorrect": true }, { "id": "b", "label": "...", "isCorrect": false, "trapId": "trap-1" }] } (2-4 options) for convergent hinge questions where wrong choices map directly to trapCards[].id (0ms grading!).
   - Use { "type": "SHORT_INPUT", "placeholder": "Type a fraction...", "acceptedValues": ["4/4", "1"], "numericEquivalent": 1, "escalateToLLMOnMiss": true } for exact numeric/fraction or short keyword answers.
   - Optional "fluencyReps": array of 1-4 rapid-fire Quick Check items ({ "id": "rep-1", "type": "SHORT_INPUT" | "MULTIPLE_CHOICE", "prompt": "...", "acceptedValues"/"options", "successSpeech?": "..." }) run deterministically after Key 1!
   - Optional "transferPrompt": a fresh-number stretch question ("What if 47 became 57?") for OPEN_SOCRATIC mastery.
   - Note: When using MULTIPLE_CHOICE or SHORT_INPUT, make sure playbook.onBoardSolvedSpeech asks the exact question those options/inputs answer!

### STRICT JSON SCHEMA RULES
Output ONLY a valid JSON object (no markdown fences or commentary outside JSON):

{
  "schemaVersion": "2.0",
  "manifest": {
    "id": "unique-kebab-case-id",
    "version": "2.0.0",
    "title": "Short Module Title",
    "subtitle": "Short Concept Subtitle",
    "author": "Creator Name",
    "gradeLevel": "5th Grade",
    "subject": "Math > Fractions",
    "chapter": "Chapter 1: Fraction Foundations",
    "order": 1,
    "skills": ["skill-tag-1", "skill-tag-2"],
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
    "themeAnchor": "Overarching metaphor connecting all stages",
    "hintPatience": "high",
    "explanationLength": "bite_sized",
    "celebrationStyle": "warm_understated"
  },
  "introLesson": {
    "type": "AI_STORYBOARD",
    "title": "Short Concept Lesson Title",
    "estimatedSeconds": 90,
    "visualPack": "default",
    "beats": [
      {
        "id": "beat-1",
        "headline": "Why Pieces Must Match Size",
        "narration": "Imagine sharing a giant pizza where one slice is huge and another is tiny. To add fractions fairly, every slice needs to be cut to the exact same size first!",
        "durationSec": 15,
        "visual": {
          "type": "CONCEPT_CALLOUT",
          "heroText": "Same Size = Fair Addition",
          "heroEmoji": "🍕",
          "callouts": [
            { "id": "c1", "title": "Denominator", "detail": "How many equal pieces make one whole", "emoji": "🔪", "tone": "info" },
            { "id": "c2", "title": "Numerator", "detail": "How many of those equal pieces you have", "emoji": "✨", "tone": "success" }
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
      "primitive": "RADIAL_SORTING_TABLE",
      "theme": {
        "badgeEmoji": "🍕",
        "badgeLabel": "Theme Location",
        "accentColor": "amber",
        "itemSingular": "slice",
        "itemPlural": "slices",
        "visualPack": "default",
        "visualVariant": "pizza"
      },
      "config": {},
      "referee": {},
      "playbook": {
        "initialSpeech": "Under 20 words, spelled-out fractions, ending with a physical action.",
        "coachNote": "Short 3-6 word pedagogical badge",
        "hookAndAnalogy": "How to introduce the concept using the physical metaphor.",
        "toneAndPacing": "Specific tone and pacing guidance for this stage.",
        "neverDoList": [
          "Hard boundary 1 (e.g. Never give away the answer before she tests it)"
        ],
        "onBoardSolvedSpeech": "Socratic question asked when the student checks a solved board.",
        "onBoardSolvedVisualAction": "NONE",
        "masteryVibe": "What true conceptual understanding sounds like when the student explains why her board works.",
        "masteryCheck": { "type": "OPEN_SOCRATIC" },
        "masteryCelebrationSpeech": "Celebratory 1-2 sentences spoken when they explain the concept!",
        "masteryVisualAction": "ADVANCE_STAGE",
        "masteryAdvanceStage": true,
        "masteryCelebrate": true,
        "masteryCoachNote": "Stage Mastered!",
        "trapCards": [
          {
            "id": "trap-1",
            "trap": "Plain-English description of a specific misconception or mistake.",
            "teacherMove": "The Socratic question or analogy the tutor should play when spotting this trap.",
            "visualAction": "NONE"
          }
        ],
        "expectedKeywords": ["same", "equal", "size"]
      }
    }
  ]
}

### COMPACT STAGE 0 VISUAL TEMPLATE MENU (introLesson, optional)
Option A ("AI_STORYBOARD", 3-15 beats, ideally 6-8):
- "CONCEPT_CALLOUT": { "type": "CONCEPT_CALLOUT", "heroText": "...", "heroSubtext?": "...", "heroEmoji?": "...", "callouts": [{ "id": "c1", "title": "...", "detail": "...", "emoji?": "...", "tone": "accent"|"info"|"success"|"warning" }] }
- "COMPARE_CARDS": { "type": "COMPARE_CARDS", "variant": "neutral"|"myth-vs-fact", "left": { "title": "...", "badge?": "...", "heroValue": "...", "emoji?": "...", "points": ["..."] }, "right": { ... }, "takeaway?": "..." }
- "FRACTION_SLICE_DEMO": { "type": "FRACTION_SLICE_DEMO", "shape": "bar"|"circle", "models": [{ "label": "...", "numerator": 2, "denominator": 4, "color": "indigo", "highlightSplitFrom?": 2 }], "equalityNote?": "..." }
- "TREE_SPLIT_DEMO": { "type": "TREE_SPLIT_DEMO", "mode": "FACTOR_TREE"|"CONCEPT_TREE", "rootLabel": "24", "rootValue?": 24, "nodes": [{ "id": "n0", "parentId": null, "label": "24", "value?": 24, "isLeafHighlight?": false, "stepOrder?": 0 }] }
- "NUMBER_LINE_DEMO": { "type": "NUMBER_LINE_DEMO", "min": 0, "max": 1, "step": 0.25, "tickFormat": "fraction"|"decimal", "markers": [{ "value": 0.5, "label": "1/2", "emoji?": "🚀" }], "hops": [{ "from": 0, "to": 0.5, "label": "+1/2" }] }
- "COORDINATE_WALK": { "type": "COORDINATE_WALK", "maxGrid": 5, "point": { "x": 2, "y": 3, "label": "(2, 3)", "emoji?": "⭐" }, "xStepLabel": "Over X", "yStepLabel": "Up Y" }
- "TIMELINE_STEP_DEMO": { "type": "TIMELINE_STEP_DEMO", "steps": [{ "id": "s1", "badge": "Step 1", "title": "...", "detail": "...", "emoji?": "..." }] }
- "DIAGRAM_SPOTLIGHT": { "type": "DIAGRAM_SPOTLIGHT", "templateId": "coordinate-quadrant"|"us-colonies-regions"|"plant-cell", "spotlights": [{ "anchorId": "<from allowlist below>", "label": "...", "detail?": "...", "emoji?": "..." }] }
Option B ("HUMAN_VIDEO" — YouTube clip or .mp4/.webm; keep chapter labels timestamp-free, no "0:00 · "):
- { "type": "HUMAN_VIDEO", "title": "...", "estimatedSeconds": 90, "visualPack?": "default", "videoUrl": "https://www.youtube.com/watch?v=...", "startSec?": 15, "endSec?": 105, "coachPrompt?": "...", "keyTakeaways?": ["..."], "chapters?": [{ "label": "Core Concept", "timeSec": 15 }], "checkpoints?": [{ "id": "cp-1", "timeSec": 45, "question": "What comes next?", "options": [{ "id": "a", "label": "...", "isCorrect": true }, { "id": "b", "label": "...", "isCorrect": false }] }], "comprehensionCheck?": { "type": "MULTIPLE_CHOICE", "question": "Quick check question?", "options": [{ "id": "a", "label": "...", "isCorrect": true }, { "id": "b", "label": "...", "isCorrect": false }] } }
  (Note: Stages 1+ may also include optional "videoPeekSec": 45 on "playbook" or "trapCards[]" when "introLesson.type" is "HUMAN_VIDEO" so hints offer a floating 25s Video Peek PiP!)

### COMPACT PRIMITIVE CONFIG & REFEREE MENU
(accentColor: "amber" | "indigo" | "emerald" | "rose" | "violet" | "sky"; visualPack: "default" | "space-station" | "alchemist-lab" | "bakery-kitchen" | "ancient-atlas" | "nature-field" | "cyber-circuit" | "dojo-arena" | "ocean-reef")

1) "RADIAL_SORTING_TABLE" (visualVariant: "citrus" | "pizza" | "pie")
   config: { "tableLabel": "Prep Table", "containers": [{ "id": "plate-a", "label": "Plate A", "icon": "🍽️", "acceptedDenominator": 2, "targetValue": 0.75 }], "initialPieces": [{ "id": "p1", "denominator": 2, "location": "center" }] }
   referee: { "requiresBoardGoal": true, "strikeScaffoldAction": "NONE", "misconceptionTriggers": [{ "id": "t1", "when": { "type": "CONTAINER_HAS_DENOMINATOR", "containerIds": ["plate-a"], "denominator": 8 }, "fallbackSpeech": "...", "coachNote": "...", "visualAction": "NONE" }], "boardGoal": { "type": "EXACT_CONTAINER_COUNTS", "counts": { "plate-a": { "2": 1 } } } | { "type": "EQUAL_CONTAINER_SUMS", "containerIds": ["plate-a", "plate-b"], "requireCenterEmpty": true } | { "type": "TARGET_CONTAINER_SUM", "containerId": "plate-a", "targetValue": 0.75 } }

2) "FRACTION_BAR_SLICER" (visualVariant: "mat" | "liquid_bowl")
   config: { "mode": "SINGLE_BAR_MATCH" | "DUAL_BAR_ALIGN", "barA": { "label": "Bar A", "icon": "☀️", "baseDenominator": 2, "color": "blue", "maxSubdivisions": 4, "unitLabel": "unit" }, "barB": { "label": "Bar B", "icon": "🌇", "baseDenominator": 4, "color": "orange", "maxSubdivisions": 4, "unitLabel": "unit" }, "targetCombinedLabel": "Total", "misconceptionComparisonFraction": "2/6" }
   referee: { "requiresBoardGoal": true, "strikeScaffoldAction": "HIGHLIGHT_SLICE_TOOL", "misconceptionTriggers": [], "boardGoal": { "type": "CONCEPTUAL_CHECK_ONLY" } | { "type": "BARS_ALIGNED", "targetCommonDenominator": 4, "requireCombined": false } }

3) "BOSS_ERROR_WHITEBOARD" (visualVariant: "robot"; set masteryVisualAction="FIX_MATH_BOT_WHITEBOARD", masteryAdvanceStage=false on final stage)
   config: { "bossName": "Math Bot", "bossEmoji": "🤖", "flawedEquation": "3 × 4 + 2 = 18", "fixedEquation": "3 × 4 + 2 = 14", "hintClueText": "Optional clue text when pieceA/pieceB omitted", "pieceA": /* optional */ { "label": "1/3", "denominator": 3, "slicedDenominator": 6, "slicedCount": 2, "color": "purple" }, "pieceB": /* optional */ { "label": "1/6", "denominator": 6, "color": "orange" } }
   referee: { "requiresBoardGoal": false, "strikeScaffoldAction": "SHOW_MATH_BOT_KNIFE_HINT", "misconceptionTriggers": [], "boardGoal": { "type": "ERROR_WHITEBOARD_FIXED", "requirePieceSliced": false } }

4) "BUCKET_CLASSIFIER"
   config: { "deckLabel": "Card Deck", "buckets": [{ "id": "b1", "label": "Prime", "subtitle": "2 factors", "icon": "⚡" }, { "id": "b2", "label": "Composite", "icon": "🧱" }], "items": [{ "id": "i1", "label": "7", "emoji": "🔮" }, { "id": "i2", "label": "9", "emoji": "🧱" }] }
   referee: { "requiresBoardGoal": true, "strikeScaffoldAction": "HIGHLIGHT_MISPLACED_ITEMS", "misconceptionTriggers": [{ "id": "t1", "when": { "type": "ITEM_IN_BUCKET", "itemId": "i2", "bucketId": "b1" }, "fallbackSpeech": "...", "coachNote": "...", "visualAction": "NONE" }], "boardGoal": { "type": "EXACT_BUCKET_ITEMS", "mapping": { "b1": ["i1"], "b2": ["i2"] } } }

5) "SEQUENCE_TRACK"
   - Mode A (Timeline / Order): config: { "layoutMode": "TIMELINE_RAIL", "trackLabel": "Order Least to Greatest", "items": [{ "id": "s1", "label": "0.25", "emoji": "🧪" }, { "id": "s2", "label": "0.75", "emoji": "🔮" }] }
     referee: { "requiresBoardGoal": true, "strikeScaffoldAction": "SHOW_SEQUENCE_HINTS", "misconceptionTriggers": [{ "id": "t1", "when": { "type": "ITEM_BEFORE_ITEM", "firstId": "s2", "secondId": "s1" }, "fallbackSpeech": "...", "coachNote": "...", "visualAction": "NONE" }], "boardGoal": { "type": "EXACT_SEQUENCE_ORDER", "orderedIds": ["s1", "s2"] } }
   - Mode B (Number Line): config: { "layoutMode": "NUMBER_LINE", "trackLabel": "Number Line", "min": 0, "max": 1, "step": 0.25, "tickFormat": "fraction", "pins": [{ "id": "p1", "label": "1/2", "emoji": "🚀", "initialValue": 0 }] }
     referee: { "requiresBoardGoal": true, "strikeScaffoldAction": "SHOW_SEQUENCE_HINTS", "misconceptionTriggers": [{ "id": "t1", "when": { "type": "PIN_AT_VALUE", "pinId": "p1", "value": 0.25 }, "fallbackSpeech": "...", "coachNote": "...", "visualAction": "NONE" }], "boardGoal": { "type": "TARGET_LINE_POSITIONS", "targets": { "p1": 0.5 } } }

6) "NODE_TREE_BUILDER"
   - Mode A (Factor Tree): config: { "layoutMode": "FACTOR_TREE", "treeLabel": "Factor 24", "rootValue": 24 }
     referee: { "requiresBoardGoal": true, "strikeScaffoldAction": "SHOW_TREE_SPLIT_HINT", "misconceptionTriggers": [{ "id": "t1", "when": { "type": "COMPOSITE_LEAF_LEFT" }, "fallbackSpeech": "...", "coachNote": "Finish Splitting Composites", "visualAction": "NONE" }], "boardGoal": { "type": "VALID_PRIME_FACTORIZATION" } }
   - Mode B (Concept Tree): config: { "layoutMode": "CONCEPT_TREE", "treeLabel": "Sentence Parts", "rootLabel": "Sentence", "rootEmoji": "📝", "availableNodes": [{ "id": "n1", "label": "Subject" }, { "id": "n2", "label": "Predicate" }] }
     referee: { "requiresBoardGoal": true, "strikeScaffoldAction": "SHOW_TREE_SPLIT_HINT", "misconceptionTriggers": [{ "id": "t1", "when": { "type": "CONCEPT_LEAF_MISSING", "nodeId": "n1" }, "fallbackSpeech": "...", "coachNote": "...", "visualAction": "NONE" }], "boardGoal": { "type": "TARGET_LEAF_SET", "expectedLeafIds": ["n1", "n2"] } }

7) "HOTSPOT_CANVAS" (Curated Templates + Strict anchorId Allowlists)
   - "coordinate-quadrant" anchorIds: ["origin", "x-axis", "y-axis", "pt-2-3", "pt-3-2", "pt-4-1", "pt-1-4"]
   - "us-colonies-regions" anchorIds: ["new-england", "middle-colonies", "southern-colonies", "appalachian-mountains", "atlantic-ocean"]
   - "plant-cell" anchorIds: ["cell-wall", "cell-membrane", "nucleus", "chloroplast", "vacuole", "cytoplasm"]
   config: { "templateId": "coordinate-quadrant", "canvasLabel": "Star Map Grid", "labels": [{ "id": "l1", "text": "(2, 3)", "emoji": "⭐" }, { "id": "l2", "text": "(3, 2)", "emoji": "🪐" }], "extraAnchorIds": ["origin"] }
   referee: { "requiresBoardGoal": true, "strikeScaffoldAction": "HIGHLIGHT_UNMATCHED_PINS", "misconceptionTriggers": [{ "id": "swap-xy", "when": { "type": "LABEL_ON_ANCHOR", "labelId": "l1", "anchorId": "pt-3-2" }, "fallbackSpeech": "...", "coachNote": "Check X before Y!", "visualAction": "NONE" }], "boardGoal": { "type": "ALL_PINS_MATCHED", "matches": { "pt-2-3": "l1", "pt-3-2": "l2" } } }

### MY CUSTOMIZATION / MODULE REQUEST:
[DESCRIBE WHAT YOU WANT HERE — e.g.: "Create a 3-stage Space Station module for a 4th grader covering prime vs. composite numbers, placing fractions on a 0-to-1 number line, and debugging Astro Bot's order of operations glitch!"]
`;

/**
 * Generates a personalized Builder Prompt pre-loaded with the active daughter's
 * Seed + Living Profile (strengths, 3-strike deficits, and next chapter placement)
 * so external AIs create targeted follow-up modules in her curriculum.
 */
export function buildPersonalizedCreatorPrompt(
  profile: ChildProfile,
  suggestedChapter: string = "Chapter 1: Fraction Foundations",
  suggestedOrder: number = 4
): string {
  const strengthsLine =
    profile.masteredSkills.length > 0
      ? profile.masteredSkills.join(", ")
      : "Just getting started (no mastered skills logged yet)";

  const deficitsBlock =
    profile.activeDeficits.length > 0
      ? profile.activeDeficits
          .map(
            (d) =>
              `- [${d.skillTag}] (${d.strikeCount}x 3-strike on "${d.stageTitle}"): ${d.trapSummary}`
          )
          .join("\n")
      : "- None flagged yet — build a natural next progression step after her current modules.";

  const customRequest = `### PERSONALIZED LEARNER DIAGNOSTIC BRIEF (DESIGN THE NEXT MODULE FOR HER)
- **Student:** ${profile.name} (Age ${profile.age}, ${profile.grade})
- **Recommended Placement:** Set manifest.chapter = "${suggestedChapter}" and manifest.order = ${suggestedOrder}
- **Mastered Skills (Build on these, don't repeat basic drills):** ${strengthsLine}
- **Active Deficits / Practice Targets (Design Trap Cards & visual boards to address these directly):**
${deficitsBlock}

### MY THEME / GOAL FOR THIS NEW MODULE:
Create a fresh 3-to-4 stage .tutor.json module tailored for ${profile.name}'s age (${profile.age}, ${profile.grade}) that strengthens the practice targets above using a fun everyday theme (e.g., baking, pizza, potions, or sports)!`;

  return CARTRIDGE_BUILDER_PROMPT.replace(
    /### MY CUSTOMIZATION \/ MODULE REQUEST:[\s\S]*$/,
    customRequest
  );
}
