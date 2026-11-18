import type { ChildProfile } from "@/lib/profile/profileStore";

/**
 * Standalone AI Cartridge Builder Prompt copied by parents/educators
 * into external AI assistants (ChatGPT, Claude, Gemini) to create or remix
 * valid .tutor.json modules for WonderMath.
 *
 * Keep in sync with docs/05-cartridge-authoring-guide.md and src/lib/cartridge/schema.ts.
 */
export const CARTRIDGE_BUILDER_PROMPT = `You are an expert Curriculum Designer creating an interactive Socratic learning cartridge (.tutor.json, schemaVersion "2.0") for the WonderMath Open Socratic Learning Console.

### HOW THE PLATFORM WORKS
1. Each cartridge is a single, 100% pure JSON file (.tutor.json, schemaVersion "2.0") containing "manifest", "tutorPersona", "vibe", and an array of "stages" (typically 3 to 4 stages).
2. Instead of writing rigid if-else conversation trees, you write a **Director's Playbook** for each stage:
   - Vibe Dials ("vibe"): themeAnchor (core metaphor), hintPatience, explanationLength, celebrationStyle.
   - Four Structured Playbook Buckets ("playbook"): hookAndAnalogy, toneAndPacing, neverDoList, and masteryVibe.
   - Plain-English Trap Cards ("playbook.trapCards"): 1-3 real misconceptions kids show, paired with the Socratic teacherMove.
3. Each stage uses one of the platform's 3 built-in interactive visual primitives:
   - "RADIAL_SORTING_TABLE": Circular fraction slices (denominator: 2-24, best with 2, 3, 4, 6, 8) on a center table that the child drags onto 1 to 4 target containers.
   - "FRACTION_BAR_SLICER": Two horizontal fraction bars or liquid bowls that the child slices into smaller equal parts (1x..8x subdivisions) and combines into a total bar.
   - "BOSS_ERROR_WHITEBOARD": A character whiteboard showing a common math mistake (e.g. "1/3 + 1/6 = 2/9") where the child slices a piece to prove why it's wrong and fix the board.
4. Every stage uses a Student-Initiated Two-Key Pedagogical Loop:
   - Quiet Manipulation: The child drags/slices pieces silently without interruptions.
   - Key 1 (0ms Board Referee): When the child clicks "Check My Work", the Referee checks referee.boardGoal.
   - Key 2 (Socratic Mastery Vibe): The tutor asks playbook.onBoardSolvedSpeech. When the child's explanation satisfies playbook.masteryVibe, confetti fires and the next stage unlocks.

### CRITICAL GUARDRAILS (MUST FOLLOW)

1. VISUAL ACTION <-> DENOMINATOR COUPLING (FRACTION_BAR_SLICER):
   - Target common denominator 4 -> "SLICE_BAR_A_TO_FOURTHS" or "HIGHLIGHT_SLICE_TOOL"
   - Target common denominator 6 -> "ALIGN_BOWLS_TO_SIXTHS" or "SHOW_RED_GUIDE_WIRE"
   - Any OTHER target denominator (8, 10, 12, etc.) -> ONLY use denominator-agnostic actions: "NONE", "HIGHLIGHT_SLICE_TOOL", "SHOW_RED_GUIDE_WIRE", "COMBINE_INTO_TARGET", "COMBINE_BOWLS", or "SHOW_TWO_SIXTHS_COMPARISON". Never attach SLICE_BAR_A_TO_FOURTHS or ALIGN_BOWLS_TO_SIXTHS to other denominators!

2. TTS-SAFE SPEECH FORMATTING:
   - Spell out fractions inside all *Speech strings ("one-half", "three-fourths", "two-sixths" instead of "1/2", "3/4", "2/6").
   - Never use markdown (*asterisks*, bullets) or raw LaTeX backslashes (\\frac{1}{2}) inside *Speech strings.
   - Enforce a 20-word ceiling on "initialSpeech" so voice synthesis finishes in ~3 seconds before the child touches the board.

3. 4-POINT MATH SELF-CHECK CONTRACT (Verify before outputting JSON!):
   - Conservation of Pieces (EQUAL_CONTAINER_SUMS): When requireCenterEmpty is true, sum(initialPieces) must divide evenly across containers.length AND physically partition into equal sets (e.g., three 1/2s cannot split evenly across 2 plates).
   - Subset Reachability (TARGET_CONTAINER_SUM): At least one subset of initialPieces must sum exactly to targetValue.
   - Subdivision Ceiling (BARS_ALIGNED): For BOTH barA and barB, targetCommonDenominator % baseDenominator === 0 AND targetCommonDenominator / baseDenominator <= maxSubdivisions.
   - Board-First Prompt Alignment: When requiresBoardGoal is true, initialSpeech must end with a physical board action (move, sort, slice, pour), never a conceptual "why" question.

4. MISCONCEPTION TRIGGERS ON RADIAL_SORTING_TABLE:
   - Whenever a RADIAL_SORTING_TABLE stage includes an intruder slice or capacity cap, include at least one referee.misconceptionTriggers entry (CONTAINER_HAS_DENOMINATOR or CONTAINER_SUM_EXCEEDS).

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
      "primitive": "RADIAL_SORTING_TABLE",
      "theme": {
        "badgeEmoji": "🍕",
        "badgeLabel": "Theme Location",
        "accentColor": "amber",
        "itemSingular": "pizza slice",
        "itemPlural": "pizza slices",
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
          "Hard boundary 1 (e.g. Never say 'common denominator' yet)"
        ],
        "onBoardSolvedSpeech": "Socratic question asked when the student checks a solved board.",
        "onBoardSolvedVisualAction": "NONE",
        "masteryVibe": "What true conceptual understanding sounds like when the child explains why her board works.",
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
        "expectedKeywords": ["same", "equal", "size", "half", "quarter"]
      }
    }
  ]
}

### PRIMITIVE CONFIG & REFEREE OPTIONS

1) When "primitive": "RADIAL_SORTING_TABLE"
- "theme.visualVariant": "citrus" | "pizza" | "pie"
- "theme.accentColor": "amber" | "indigo" | "emerald" | "rose" | "violet" | "sky"
- "config": {
    "tableLabel": "Prep Table",
    "containers": [
      { "id": "plate-a", "label": "Plate A", "subtitle": "Optional", "icon": "🍽️", "acceptedDenominator": 2, "targetValue": 0.75 }
    ],
    "initialPieces": [
      { "id": "p1", "denominator": 2, "location": "center" },
      { "id": "p2", "denominator": 4, "location": "center" },
      { "id": "p3", "denominator": 8, "location": "center" }
    ]
  }
- "referee": {
    "requiresBoardGoal": true,
    "strikeScaffoldAction": "NONE",
    "misconceptionTriggers": [
      {
        "id": "wrong-slice",
        "when": { "type": "CONTAINER_HAS_DENOMINATOR", "containerIds": ["plate-a"], "denominator": 8 },
        "fallbackSpeech": "Look closely at that tiny one-eighth slice—is it the same size?",
        "coachNote": "Spot the 1/8 Intruder",
        "visualAction": "NONE"
      }
    ],
    "boardGoal":
      // Option 1: { "type": "EXACT_CONTAINER_COUNTS", "counts": { "plate-a": { "2": 2, "4": 0, "8": 0 }, "center": { "2": 0, "4": 0, "8": 1 } } }
      // Option 2: { "type": "EQUAL_CONTAINER_SUMS", "containerIds": ["plate-a", "plate-b"], "requireCenterEmpty": true }
      // Option 3: { "type": "TARGET_CONTAINER_SUM", "containerId": "plate-a", "targetValue": 0.75 }
  }

2) When "primitive": "FRACTION_BAR_SLICER"
- "theme.visualVariant": "mat" | "liquid_bowl"
- "config": {
    "mode": "SINGLE_BAR_MATCH" | "DUAL_BAR_ALIGN",
    "barA": { "label": "Bar A", "icon": "☀️", "baseDenominator": 2, "color": "blue", "maxSubdivisions": 4, "unitLabel": "hour" },
    "barB": { "label": "Bar B", "icon": "🌇", "baseDenominator": 4, "color": "orange", "maxSubdivisions": 4, "unitLabel": "hour" },
    "targetCombinedLabel": "Total Combined",
    "misconceptionComparisonFraction": "2/6"
  }
- "referee": {
    "requiresBoardGoal": true,
    "strikeScaffoldAction": "HIGHLIGHT_SLICE_TOOL",
    "boardGoal":
      // { "type": "CONCEPTUAL_CHECK_ONLY" } (set requiresBoardGoal: false)
      // OR { "type": "BARS_ALIGNED", "targetCommonDenominator": 4, "requireCombined": false }
  }

3) When "primitive": "BOSS_ERROR_WHITEBOARD"
- Set "masteryVisualAction": "FIX_MATH_BOT_WHITEBOARD", "masteryAdvanceStage": false on the final stage.
- "config": {
    "bossName": "Math Bot",
    "bossEmoji": "🤖",
    "flawedEquation": "1/3 + 1/6 = 2/9",
    "fixedEquation": "2/6 + 1/6 = 3/6",
    "pieceA": { "label": "1/3 Piece", "denominator": 3, "slicedDenominator": 6, "slicedCount": 2, "color": "purple" },
    "pieceB": { "label": "1/6 Piece", "denominator": 6, "color": "orange" }
  }
- "referee": {
    "requiresBoardGoal": false,
    "strikeScaffoldAction": "SHOW_MATH_BOT_KNIFE_HINT",
    "boardGoal": { "type": "ERROR_WHITEBOARD_FIXED", "requirePieceSliced": false }
  }

### MY CUSTOMIZATION / MODULE REQUEST:
[DESCRIBE WHAT YOU WANT HERE — e.g.: "Create a 3-stage fraction module for my 9-year-old daughter using a Bakery Cake Slicing theme!"]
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
