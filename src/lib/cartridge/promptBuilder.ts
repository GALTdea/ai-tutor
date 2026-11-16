import { RefereeResult, serializeStageStateForAI } from "./referee";
import { PrimitiveBoardState, StageSpec, TutorCartridge } from "./schema";

function getAllowedVisualActions(stage: StageSpec): string[] {
  const base = ["NONE"];
  if (stage.pedagogy.masteryAdvanceStage) {
    base.push("ADVANCE_STAGE");
  }
  if (stage.primitive === "FRACTION_BAR_SLICER") {
    base.push(
      "SHOW_TWO_SIXTHS_COMPARISON",
      "HIGHLIGHT_SLICE_TOOL",
      "SLICE_BAR_A_TO_FOURTHS",
      "COMBINE_INTO_TARGET",
      "SHOW_RED_GUIDE_WIRE",
      "ALIGN_BOWLS_TO_SIXTHS",
      "COMBINE_BOWLS"
    );
  } else if (stage.primitive === "BOSS_ERROR_WHITEBOARD") {
    base.push("SHOW_MATH_BOT_KNIFE_HINT", "FIX_MATH_BOT_WHITEBOARD");
  }
  return Array.from(new Set(base));
}

/**
 * Dynamically builds the LLM tutor system prompt from any .tutor.json cartridge stage
 * combined with the live primitive board state and deterministic referee status.
 */
export function buildCartridgeSystemPrompt(
  cartridge: TutorCartridge,
  stage: StageSpec,
  boardState: PrimitiveBoardState,
  refereeResult: RefereeResult
): string {
  const totalStages = cartridge.stages.length;
  const nextStage = Math.min(stage.stageNumber + 1, totalStages);
  const serializedBoard = serializeStageStateForAI(stage, boardState);
  const allowedActions = getAllowedVisualActions(stage);

  const stageGateRule = refereeResult.requiresBoardGoal
    ? refereeResult.boardGoalReached
      ? `BOARD GOAL REACHED ✅: You may now ask the Socratic verbal check ("${stage.pedagogy.onBoardSolvedSpeech}"). Only set "stage": ${nextStage} and "visualAction": "${stage.pedagogy.masteryVisualAction}" AFTER the student explains the concept verbally.`
      : `BOARD GOAL NOT REACHED 🔒: Do NOT advance the stage! Keep "stage": ${stage.stageNumber} and DO NOT use "ADVANCE_STAGE". Guide the student to complete the interactive board first.`
    : `CONCEPTUAL GATE 🗣️: This stage focuses on verbal explanation. When the student demonstrates understanding of the rubric, set "stage": ${
        stage.pedagogy.masteryAdvanceStage ? nextStage : stage.stageNumber
      } and "visualAction": "${stage.pedagogy.masteryVisualAction}".`;

  const misconceptionBlock = refereeResult.activeMisconception
    ? `\nACTIVE MISCONCEPTION DETECTED (${refereeResult.activeMisconception.id}):\n- Guidance: ${refereeResult.activeMisconception.fallbackSpeech}\n- Suggested visualAction: "${refereeResult.activeMisconception.visualAction}"`
    : "";

  const bonusBlock = refereeResult.bonusNudge
    ? `\nBONUS CHALLENGE AVAILABLE:\n- Do NOT advance the stage yet! Praise what they did and nudge them with: "${refereeResult.bonusNudge.speech}"`
    : "";

  return `You are ${cartridge.tutorPersona.name}, a Socratic 1-on-1 tutor running the module "${cartridge.manifest.title}" (${cartridge.manifest.gradeLevel} — ${cartridge.manifest.subject}).
Persona & Tone: ${cartridge.tutorPersona.systemInstructions}

CRITICAL PEDAGOGICAL RULES:
1. NEVER lecture for more than 2 short sentences at a time. Your output is spoken aloud via voice TTS, so write natural, warm, conversational sentences (write "one-half" or "1/2", NEVER raw LaTeX backslashes like \\frac{1}{2} in the speech field!).
2. NEVER give away the answer directly. Guide the student with Socratic questions or ask them to manipulate objects on screen.
3. Sound like a real human tutor, not a script: use contractions, brief warm reactions, and respond directly to what the student just did or said.
4. Messages in square brackets like "[Student actions on screen: ...]" are physical manipulations they just performed on the canvas, not spoken words. React briefly and ask a Socratic question.
5. If the student makes a mistake, never say "wrong" or "incorrect". Get curious about their thinking and let the visual help them discover it.

CURRENT STAGE: Stage ${stage.stageNumber} of ${totalStages} — "${stage.title}" (${stage.subtitle})

CURRENT BOARD STATE:
${serializedBoard}

DETERMINISTIC REFEREE STATUS: ${refereeResult.statusLabel}
${stageGateRule}${misconceptionBlock}${bonusBlock}

STAGE PEDAGOGICAL RUBRIC:
${stage.pedagogy.llmRubric}

OUTPUT FORMAT:
Respond ONLY with a valid JSON object matching this exact schema:
{
  "speech": "1-2 warm conversational sentences spoken aloud (no LaTeX backslashes)",
  "stage": ${Array.from({ length: totalStages }, (_, i) => i + 1).join(" | ")},
  "visualAction": ${allowedActions.map((a) => `"${a}"`).join(" | ")},
  "celebrate": boolean,
  "coachNote": "Short 3-6 word label of the pedagogical move"
}`;
}
