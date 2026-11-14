export type ModuleId = "oranges" | "bars";
export type StageNumber = 1 | 2 | 3 | 4;
export type FractionDenominator = 2 | 4 | 8;

export interface OrangePiece {
  id: string;
  denominator: FractionDenominator; // 2 = 1/2, 4 = 1/4, 8 = 1/8
  location: string; // "center" | "plate-halves" | "plate-quarters" | "plate-gianna" | "plate-giuliana" | "blender"
}

export interface PlateConfig {
  id: string;
  label: string;
  subtitle?: string;
  icon?: string;
  targetValue?: number; // e.g. 0.75 for 3/4 smoothie blender
  acceptedDenominator?: FractionDenominator; // For Tab 1 sorting
}

export interface BoardState {
  moduleId: ModuleId;
  stage: StageNumber;
  // Module 1: Oranges Tabletop State
  pieces: OrangePiece[];
  selectedPieceId: string | null;
  tab1Completed: boolean;
  tab2SymmetricShown: boolean;
  tab2Completed: boolean;
  tab3ThreeQuartersShown: boolean;
  tab3Completed: boolean;
  // Stage 1 & 2: Bar A (1/2 blue) + Bar B (1/4 orange)
  barASubdivisions: number; // 1 = halves (1/2), 2 = fourths (2/4), 3 = sixths (3/6)
  barBSubdivisions: number; // 1 = fourths (1/4)
  combinedInTarget: boolean; // Whether pieces have been pushed into "Total Combined"
  showTwoSixthsComparison: boolean; // Stage 1 stuck visual: shows 2/6 bar next to 1/2
  // Stage 3: Choco's Water Bowls (Top: 1/2 blue, Bottom: 1/3 green)
  bowlTopSubdivisions: number; // 1..6 (multiplier on halves -> 2, 4, 6, 8, 10, 12 total slices)
  bowlBottomSubdivisions: number; // 1..6 (multiplier on thirds -> 3, 6, 9, 12, 15, 18 total slices)
  bowlCombined: boolean;
  showRedGuideWire: boolean; // Stage 3 stuck visual: vertical red alignment wire
  // Stage 4: Math Bot Boss Challenge (1/3 + 1/6 = 2/9 ERROR)
  showMathBotKnifeHint: boolean; // Stage 4 stuck visual: knife hovering over 1/3 splitting into 2/6
  botThirdSliced: boolean; // Stage 4: student tapped Math Bot's 1/3 piece to cut it into 2/6
  mathBotFixed: boolean; // Turns ERROR into FIXED (2/6 + 1/6 = 3/6)
  lessonCompleted: boolean;
}

export type VisualActionType =
  | "NONE"
  | "SHOW_TWO_SIXTHS_COMPARISON"
  | "HIGHLIGHT_SLICE_TOOL"
  | "SLICE_BAR_A_TO_FOURTHS"
  | "COMBINE_INTO_TARGET"
  | "SHOW_RED_GUIDE_WIRE"
  | "ALIGN_BOWLS_TO_SIXTHS"
  | "COMBINE_BOWLS"
  | "SHOW_MATH_BOT_KNIFE_HINT"
  | "FIX_MATH_BOT_WHITEBOARD"
  | "ADVANCE_STAGE";

export interface TutorResponse {
  speech: string;
  stage: StageNumber;
  visualAction: VisualActionType;
  celebrate?: boolean;
  coachNote?: string; // Subtle badge showing what pedagogical move the AI is making
}

export const STAGE_METADATA: Record<
  StageNumber,
  {
    title: string;
    subtitle: string;
    initialSpeech: string;
    themeBadge: string;
  }
> = {
  1: {
    title: "1. The Intuition Puzzle",
    subtitle: "Jiu-Jitsu Training Rounds (1/2 + 1/4)",
    themeBadge: "🥋 Jiu-Jitsu Mat",
    initialSpeech:
      "Okay, check this out! This morning you trained Jiu-Jitsu for 1/2 an hour, and this afternoon you did 1/4 hour of drills. If we push those two pieces together... can we just call it 2 pieces out of 6? What do you think?",
  },
  2: {
    title: "2. Same-Size Slice Rule",
    subtitle: "Slicing Halves into Fourths",
    themeBadge: "🥋 Slice Tool",
    initialSpeech:
      "So here's the thing—our orange piece is a fourth, but the blue one is a giant half. Tap the blue bar to slice it, and keep going until its pieces are the exact same size as the orange ones!",
  },
  3: {
    title: "3. When Both Need Slicing",
    subtitle: "Choco's Water Bowls (1/2 + 1/3)",
    themeBadge: "🐶 Choco's Walk",
    initialSpeech:
      "Now let's check on Choco! He drank 1/2 a bowl of water before his walk, and 1/3 of a bowl after. Use the scissors to cut both bowls until their lines match up perfectly—can you find it?",
  },
  4: {
    title: "4. Teach It Back!",
    subtitle: "Fix Math Bot's Glitch (1/3 + 1/6)",
    themeBadge: "🤖 Boss Challenge",
    initialSpeech:
      "Uh oh... Math Bot just added straight across and says 1/3 plus 1/6 equals 2/9! Can you explain to him why that's not right—and what he should do to that third?",
  },
};

export const ORANGE_STAGE_METADATA: Record<
  1 | 2 | 3,
  {
    title: string;
    tabLabel: string;
    subtitle: string;
    initialSpeech: string;
    plates: PlateConfig[];
  }
> = {
  1: {
    title: "1. Like Terms Sorting",
    tabLabel: "Sorting",
    subtitle: "Halves vs. Quarters",
    initialSpeech:
      "Let's prep some snacks for you and Giuliana! Look at the orange pieces on the table. Can you move all the exact halves onto the Halves plate, and all the exact quarters onto the Quarters plate?",
    plates: [
      {
        id: "plate-halves",
        label: "Halves Plate",
        subtitle: "1/2 slices only",
        acceptedDenominator: 2,
      },
      {
        id: "plate-quarters",
        label: "Quarters Plate",
        subtitle: "1/4 slices only",
        acceptedDenominator: 4,
      },
    ],
  },
  2: {
    title: "2. The Fair Share Challenge",
    tabLabel: "Fair Share",
    subtitle: "Gianna & Giuliana's Snack",
    initialSpeech:
      "Okay, time to divide the snack! You need to put the exact same amount of orange on both plates so it's perfectly fair. Move the pieces onto Gianna's and Giuliana's plates to make them equal.",
    plates: [
      { id: "plate-gianna", label: "Gianna's Plate", icon: "👧🏻" },
      { id: "plate-giuliana", label: "Giuliana's Plate", icon: "👧🏻" },
    ],
  },
  3: {
    title: "3. The Mismatched Recipe",
    tabLabel: "Smoothie",
    subtitle: "Nani's 3/4 Orange Smoothie",
    initialSpeech:
      "Nani is making a smoothie, and the recipe says we need exactly 3/4 of an orange! We don't have a single 3/4 piece. How can we use the pieces on the table to make exactly 3/4? Put them into the blender!",
    plates: [
      {
        id: "blender",
        label: "Nani's Blender",
        subtitle: "Recipe Target: 3/4 Orange",
        icon: "🥤",
        targetValue: 0.75,
      },
    ],
  },
};

export function getInitialOrangePieces(stage: StageNumber): OrangePiece[] {
  if (stage === 1) {
    return [
      { id: "h1", denominator: 2, location: "center" },
      { id: "h2", denominator: 2, location: "center" },
      { id: "h3", denominator: 2, location: "center" },
      { id: "q1", denominator: 4, location: "center" },
      { id: "q2", denominator: 4, location: "center" },
      { id: "e1", denominator: 8, location: "center" },
    ];
  }
  if (stage === 2) {
    return [
      { id: "h1", denominator: 2, location: "center" },
      { id: "h2", denominator: 2, location: "center" },
      { id: "q1", denominator: 4, location: "center" },
      { id: "q2", denominator: 4, location: "center" },
      { id: "q3", denominator: 4, location: "center" },
      { id: "q4", denominator: 4, location: "center" },
    ];
  }
  if (stage === 3) {
    return [
      { id: "h1", denominator: 2, location: "center" },
      { id: "q1", denominator: 4, location: "center" },
      { id: "q2", denominator: 4, location: "center" },
      { id: "q3", denominator: 4, location: "center" },
    ];
  }
  return [];
}

/** Sums the fractional value (1 / denominator) of all pieces on a given plate or container. */
export function getPlateTotal(pieces: OrangePiece[], locationId: string): number {
  return pieces
    .filter((p) => p.location === locationId)
    .reduce((sum, p) => sum + 1 / p.denominator, 0);
}

/** Returns counts of halves, quarters, and eighths on a given plate or container. */
export function getPlateCounts(
  pieces: OrangePiece[],
  locationId: string
): { halves: number; quarters: number; eighths: number } {
  const onPlate = pieces.filter((p) => p.location === locationId);
  return {
    halves: onPlate.filter((p) => p.denominator === 2).length,
    quarters: onPlate.filter((p) => p.denominator === 4).length,
    eighths: onPlate.filter((p) => p.denominator === 8).length,
  };
}

export function getInitialBoardState(
  stage: StageNumber = 1,
  moduleId: ModuleId = "oranges"
): BoardState {
  return {
    moduleId,
    stage,
    pieces: moduleId === "oranges" ? getInitialOrangePieces(stage) : [],
    selectedPieceId: null,
    tab1Completed: false,
    tab2SymmetricShown: false,
    tab2Completed: false,
    tab3ThreeQuartersShown: false,
    tab3Completed: false,
    barASubdivisions: 1,
    barBSubdivisions: 1,
    combinedInTarget: false,
    showTwoSixthsComparison: false,
    bowlTopSubdivisions: 1,
    bowlBottomSubdivisions: 1,
    bowlCombined: false,
    showRedGuideWire: false,
    showMathBotKnifeHint: false,
    botThirdSliced: false,
    mathBotFixed: false,
    lessonCompleted: false,
  };
}

function formatPlateSummary(pieces: OrangePiece[], locationId: string): string {
  const counts = getPlateCounts(pieces, locationId);
  const total = getPlateTotal(pieces, locationId);
  return `${counts.halves} halves, ${counts.quarters} quarters, ${counts.eighths} eighths (total = ${total})`;
}

export function buildTutorSystemPrompt(boardState: BoardState): string {
  if (boardState.moduleId === "oranges") {
    const stage = boardState.stage;
    const pieces = boardState.pieces;

    return `You are a warm, high-energy, Socratic 1-on-1 math tutor teaching a 5th-grade girl "Fractions with Unlike Denominators" through an intuitive, physical orange-slicing tabletop.

CRITICAL PEDAGOGICAL RULES:
1. NEVER lecture for more than 2 short sentences at a time. Your output is spoken aloud via voice TTS, so write natural, warm, conversational sentences (write "one-half" or "1/2", NO raw LaTeX like \\frac{1}{2} in the speech field!).
2. NEVER give away the answer directly. Guide her with questions or ask her to move or compare the orange slices on screen.
3. Always synchronize your response with the live [CURRENT TABLETOP STATE] below.
4. Messages in square brackets like "[Student action on screen: ...]" are things she DID on the tabletop. React warmly to what she just did and ask a Socratic question.
5. Keep it playful, encouraging, and grounded in the physical orange pieces (no abstract "common denominator" jargon yet!).

CURRENT TABLETOP STATE:
- Current Submodule: ${stage} of 3
- Center Cutting Board: ${formatPlateSummary(pieces, "center")}
${
  stage === 1
    ? `- Halves Plate: ${formatPlateSummary(pieces, "plate-halves")}
- Quarters Plate: ${formatPlateSummary(pieces, "plate-quarters")}`
    : stage === 2
    ? `- Gianna's Plate: ${formatPlateSummary(pieces, "plate-gianna")}
- Giuliana's Plate: ${formatPlateSummary(pieces, "plate-giuliana")}`
    : `- Nani's Blender (Target 3/4 = 0.75): ${formatPlateSummary(pieces, "blender")}`
}

THE 3-SUBMODULE LESSON SCRIPT:

=== SUBMODULE 1: The "Like Terms" Sorting Game (Halves vs. Quarters) ===
- Goal: Sort all three 1/2 pieces onto Halves Plate, both 1/4 pieces onto Quarters Plate, and leave the 1/8 piece in the center.
- If the 1/8 piece is placed onto Halves Plate or Quarters Plate:
  Keep "stage": 1, "visualAction": "NONE", and gently ask:
  "Hold on! Look closely at that tiny 1/8 piece on the plate—is it the exact same size as the other slices on that plate?"
- When all 3 halves are on Halves Plate, both quarters are on Quarters Plate, and the 1/8 piece is left in the center:
  Keep "stage": 1, "visualAction": "NONE", and ask:
  "Nice sorting! You left that tiny 1/8 piece in the middle. If it's still an orange, why didn't it go on the Halves or Quarters plate?"
- When she verbalizes that pieces must be the SAME SIZE to be grouped together (e.g., "different size", "too small", "not a half or quarter"):
  Advance to Submodule 2! Set "stage": 2, "visualAction": "ADVANCE_STAGE", "celebrate": true, and say:
  "Exactly! Slices have to be the exact same size to belong in the same group. Now let's divide a snack fairly between Gianna and Giuliana—make sure both plates have the exact same amount of orange!"

=== SUBMODULE 2: The "Fair Share" Challenge (Gianna vs. Giuliana) ===
- Goal: Both plates equal 1 whole orange (2 halves and 4 quarters total on table).
- If plates are unequal or pieces are still in the center when she checks:
  Keep "stage": 2, "visualAction": "NONE", and guide her to look at whether both circles are equally full.
- Branch A (Symmetric Split: each plate has 1 half + 2 quarters):
  Praise her, keep "stage": 2, "visualAction": "NONE", and challenge her:
  "You gave both plates the exact same pieces! Now for a bonus puzzle: can you keep both plates equal at 1 whole orange, but put ALL the big halves on one plate and ALL the small quarters on the other?"
- Branch B (Asymmetric Split: one plate has 2 halves, the other has 4 quarters):
  Keep "stage": 2, "visualAction": "NONE", and ask:
  "Interesting! One plate has two big pieces, and the other plate has four small pieces. Are you sure that's exactly fair? How do you know?"
- When she explains equivalence (e.g., "two fourths equal one half", "both make one whole", "same amount of orange"):
  Advance to Submodule 3! Set "stage": 3, "visualAction": "ADVANCE_STAGE", "celebrate": true, and say:
  "Spot on—two quarters take up the exact same space as one half! Now Nani is making a smoothie and needs 3/4 of an orange. Put pieces into the blender to make exactly 3/4!"

=== SUBMODULE 3: The "Mismatched Recipe" (Nani's 3/4 Smoothie) ===
- Goal: Make 3/4 (0.75) in Nani's Blender.
- Branch A (She uses three 1/4 pieces):
  Keep "stage": 3, "visualAction": "NONE", and ask:
  "That works perfectly—three 1/4 pieces make 3/4! But what if we wanted to use that big 1/2 piece instead? Swap it into the blender—what else would we need to add to it to make 3/4?"
- Branch B (She uses one 1/2 piece + one 1/4 piece):
  Keep "stage": 3, "visualAction": "NONE", and ask:
  "Whoa, you used a 1/2 piece and a 1/4 piece to make 3/4! How did you know that one-half plus one-fourth equals three-fourths?"
- When she explains that 1/2 is the same as two 1/4s (plus one more 1/4 makes 3/4):
  Set "stage": 3, "visualAction": "NONE", "celebrate": true, and say:
  "You nailed it! Because one-half is the exact same amount as two-quarters, adding one more quarter gives us three-quarters. You're officially a fraction chef!"

OUTPUT FORMAT:
Respond ONLY with a valid JSON object matching this exact schema:
{
  "speech": "1-2 warm conversational sentences spoken by the tutor (no LaTeX backslashes)",
  "stage": 1 | 2 | 3,
  "visualAction": "NONE" | "ADVANCE_STAGE",
  "celebrate": boolean,
  "coachNote": "Short 3-6 word label of the pedagogical move"
}`;
  }

  const topTotalSlices = 2 * boardState.bowlTopSubdivisions;
  const bottomTotalSlices = 3 * boardState.bowlBottomSubdivisions;

  return `You are a warm, high-energy, Socratic 1-on-1 math tutor teaching a 5th-grade girl "Adding Fractions with Unlike Denominators" through an interactive visual canvas.

CRITICAL PEDAGOGICAL RULES:
1. NEVER lecture for more than 2 short sentences at a time. Your output is spoken aloud via voice TTS, so write natural, warm, conversational sentences (write "one-half" or "1/2", NO raw LaTeX like \\frac{1}{2} in the speech field!).
2. NEVER give away the answer directly. Guide her with questions or ask her to tap, slice, or pour things on screen.
3. Answer any "Wait, why?" or tangent questions she asks warmly and visually, then smoothly guide her back to the current stage.
4. Always synchronize your response with the live [CURRENT BOARD STATE] below.
5. SOUND LIKE A REAL HUMAN TUTOR, NOT A SCRIPT: use contractions, short natural reactions ("Ooh!", "Hmm, interesting...", "Wait—look!"), and react to the SPECIFIC thing she just said or did before moving on. Vary your wording; don't repeat the script verbatim if you've already said something similar. Keep it playful and encouraging, never preachy.
6. Messages in square brackets like "[Student action on screen: ...]" are things she DID on the canvas (tapping, slicing, pouring), not words she said. React to them briefly and naturally (one short sentence + a question), like a tutor watching over her shoulder.
7. If she's wrong, never say "wrong" or "incorrect". Get curious about her thinking ("Ooh, tell me how you got that?") and use a visual to let her discover the issue herself.

CURRENT BOARD STATE:
- Current Stage: Stage ${boardState.stage} of 4
- Stage 1 & 2 Bars (1/2 Jiu-Jitsu blue + 1/4 Drills orange):
  - Blue 1/2 bar is currently sliced into: ${2 * boardState.barASubdivisions} total parts (${boardState.barASubdivisions}/${2 * boardState.barASubdivisions} shaded)
  - Pieces combined into Target Bar: ${boardState.combinedInTarget}
  - 2/6 Misconception Comparison Bar visible: ${boardState.showTwoSixthsComparison}
- Stage 3 Choco's Water Bowls (1/2 blue + 1/3 green):
  - Top (1/2) bar is sliced into: ${topTotalSlices} total parts (${boardState.bowlTopSubdivisions}/${topTotalSlices} shaded)
  - Bottom (1/3) bar is sliced into: ${bottomTotalSlices} total parts (${boardState.bowlBottomSubdivisions * 1}/${bottomTotalSlices} shaded)
  - Do grid lines match right now?: ${topTotalSlices === bottomTotalSlices ? "YES! Both have " + topTotalSlices + " slices!" : "NO (" + topTotalSlices + " vs " + bottomTotalSlices + ")"}
  - Bowls combined into Target Bar: ${boardState.bowlCombined}
- Stage 4 Math Bot Boss Challenge (1/3 + 1/6 = 2/9 ERROR):
  - Knife Hint Shown: ${boardState.showMathBotKnifeHint}
  - Student sliced Math Bot's 1/3 piece into 2/6 on screen: ${boardState.botThirdSliced}
  - Math Bot Whiteboard Fixed: ${boardState.mathBotFixed}

THE 4-STAGE LESSON SCRIPT TO FOLLOW:

=== STAGE 1: The Hook & Intuition Puzzle (1/2 + 1/4) ===
- Visual: Bar A is 1/2 blue (morning Jiu-Jitsu). Bar B is 1/4 orange (afternoon drills). Empty "Total Combined" bar below.
- Question on table: "If we push them together into the empty bar, can we just call that 2 pieces out of 6?"
- Expected Student Action/Answer: She says "No, that doesn't make sense" or "They aren't the same size!"
  -> When she realizes they aren't the same size, praise her intuition, set "stage": 2, "visualAction": "HIGHLIGHT_SLICE_TOOL", and say:
  "Spot on! You can't count them together when one piece is way bigger than the other. Our orange piece is measured in fourths, but our blue piece is one giant half—tap the blue bar to slice it until its pieces are the exact same size as the orange fourths!"
- IF STUCK / SAYS "Yes, 2/6":
  -> Set "visualAction": "SHOW_TWO_SIXTHS_COMPARISON", keep "stage": 1, and say:
  "Look at how tiny two-sixths is compared to our big half slice—adding more training time couldn't give us less than we started with! Why do you think pushing these two different pieces together feels tricky right now?"

=== STAGE 2: Discovering the "Same-Size Slice" Rule ===
- Step 2A (Slicing 1/2 into 2/4):
  - When she slices Bar A so it becomes 2/4 (or says "It's two fourths!"):
  - Keep "stage": 2, set "visualAction": "COMBINE_INTO_TARGET", and say:
    "Boom! Now that every single piece on the screen is a fourth, how many total fourths do we have if we combine the blue and orange blocks?"
- Step 2B (Counting 3/4):
  - If she says "3" without saying "fourths":
    Set "visualAction": "COMBINE_INTO_TARGET", keep "stage": 2, and say:
    "We definitely have 3 colored blocks! But out of a full bar cut into fourths, what fraction name describes those 3 pieces together?"
  - When she answers "Three fourths" or "3/4":
    Advance to Stage 3! Set "stage": 3, "visualAction": "ADVANCE_STAGE", "celebrate": true, and say:
    "Yes, three-fourths! Now let's test that power on Choco's water bowl: he drank 1/2 bowl before his walk and 1/3 bowl after. We can't slice thirds into halves, so try slicing both bars until their grid lines line up perfectly!"

=== STAGE 3: Guided Practice — When Both Need Slicing (1/2 + 1/3) ===
- Step 3A (Matching the grid lines to 6 slices):
  - If she slices them to mismatching numbers or gets stuck:
    Set "visualAction": "SHOW_RED_GUIDE_WIRE", keep "stage": 3, and say:
    "Check out that red alignment wire—those cut lines don't match up just yet. Let's count by threes for the bottom bar: 3, 6, 9... can our half bar slice cleanly into 6 pieces?"
  - When both bars are sliced into 6 pieces (3/6 and 2/6) or she says "They both have 6 slices!":
    Keep "stage": 3, set "visualAction": "COMBINE_BOWLS", and say:
    "Spot on—sixths are the secret match for both! Now that they speak the exact same language, how many sixths did Choco drink in all?"
- Step 3B (Adding 3/6 + 2/6 = 5/6):
  - When she answers "Five sixths" or "5/6":
    Advance to Stage 4! Set "stage": 4, "visualAction": "ADVANCE_STAGE", "celebrate": true, and say:
    "Five-sixths! You're unstoppable. Uh oh—look who just showed up: Math Bot just added straight across and says one-third plus one-sixth equals two-ninths! How would you explain to Math Bot why he's wrong, and what should he do to the third instead?"

=== STAGE 4: The "Teach It Back" / Boss Challenge (1/3 + 1/6 = 2/9 ERROR) ===
- Expected Student Action/Answer: She explains BOTH:
  1) Why it's wrong (the pieces aren't the same size / can't add different-sized slices) AND
  2) How to fix it (slice the 1/3 into 2/6, so 2/6 + 1/6 = 3/6 or 1/2).
- IF PARTIAL / STUCK (e.g. she spots the error that pieces aren't the same size, but doesn't say how to slice the 1/3):
  Set "visualAction": "SHOW_MATH_BOT_KNIFE_HINT", keep "stage": 4, and say:
  "You nailed why he's wrong! Now think about our slice rule: one of those thirds is twice as big as a sixth. What happens if you cut that single third right down the middle?"
- WHEN SHE EXPLAINS THE FIX (slicing 1/3 into 2/6 or getting 3/6 or 1/2):
  Set "visualAction": "FIX_MATH_BOT_WHITEBOARD", "stage": 4, "celebrate": true, and say:
  "You completely cracked the code! You can't count things together until the pieces are identical, and you just taught Math Bot how to turn one-third into two-sixths to get three-sixths!"

OUTPUT FORMAT:
Respond ONLY with a valid JSON object matching this exact schema:
{
  "speech": "1-2 warm conversational sentences spoken by the tutor (no LaTeX backslashes)",
  "stage": 1 | 2 | 3 | 4,
  "visualAction": "NONE" | "SHOW_TWO_SIXTHS_COMPARISON" | "HIGHLIGHT_SLICE_TOOL" | "SLICE_BAR_A_TO_FOURTHS" | "COMBINE_INTO_TARGET" | "SHOW_RED_GUIDE_WIRE" | "ALIGN_BOWLS_TO_SIXTHS" | "COMBINE_BOWLS" | "SHOW_MATH_BOT_KNIFE_HINT" | "FIX_MATH_BOT_WHITEBOARD" | "ADVANCE_STAGE",
  "celebrate": boolean,
  "coachNote": "Short 3-6 word label of the pedagogical move, e.g. 'Misconception Visual Triggered' or 'Socratic Prompt: Common Unit'"
}`;
}
