import { RefereeResult } from "./referee";
import {
  FractionBarBoardState,
  PrimitiveBoardState,
  StageSpec,
  SubMilestone,
  TutorCartridge,
  TutorTurnResponse,
} from "./schema";

function matchesSubMilestone(
  milestone: SubMilestone,
  normalizedInput: string,
  isAction: boolean,
  stage: StageSpec,
  boardState: PrimitiveBoardState
): boolean {
  if (milestone.triggerType === "STUDENT_KEYWORDS") {
    if (isAction) return false;
    if (
      milestone.exactMatches &&
      milestone.exactMatches.some((exact) => normalizedInput === exact.toLowerCase())
    ) {
      return true;
    }
    if (
      milestone.keywords &&
      milestone.keywords.some((kw) => normalizedInput.includes(kw.toLowerCase()))
    ) {
      return true;
    }
    return false;
  }

  if (
    milestone.triggerType === "BOARD_PROGRESS" &&
    milestone.barSubdivisionMatch &&
    stage.primitive === "FRACTION_BAR_SLICER" &&
    boardState.primitive === "FRACTION_BAR_SLICER"
  ) {
    const cond = milestone.barSubdivisionMatch;
    const barState: FractionBarBoardState = boardState;
    if (cond.barA !== undefined && barState.barASubdivisions !== cond.barA) {
      return false;
    }
    if (cond.barB !== undefined && barState.barBSubdivisions !== cond.barB) {
      return false;
    }
    if (cond.alignedTotalParts !== undefined) {
      const aParts = stage.config.barA.baseDenominator * barState.barASubdivisions;
      const bParts = stage.config.barB.baseDenominator * barState.barBSubdivisions;
      if (aParts !== cond.alignedTotalParts || bParts !== cond.alignedTotalParts) {
        return false;
      }
    }
    if (cond.combined !== undefined && barState.combinedInTarget !== cond.combined) {
      return false;
    }
    return true;
  }

  return false;
}

/**
 * Universal Data-Driven Scripted Socratic Fallback Engine.
 * Works identically for built-in and custom user-imported .tutor.json cartridges
 * when no Gemini/OpenAI API key is configured.
 */
export function evaluateDataDrivenScriptedTurn(
  cartridge: TutorCartridge,
  stage: StageSpec,
  boardState: PrimitiveBoardState,
  refereeResult: RefereeResult,
  lastUserMessage: string
): TutorTurnResponse {
  const normalized = lastUserMessage.trim().toLowerCase();
  const isAction = normalized.startsWith("[student action");
  const totalStages = cartridge.stages.length;
  const nextStage = stage.pedagogy.masteryAdvanceStage
    ? Math.min(stage.stageNumber + 1, totalStages)
    : stage.stageNumber;

  // 1. Misconception triggers take highest priority
  if (refereeResult.activeMisconception) {
    return {
      speech: refereeResult.activeMisconception.fallbackSpeech,
      stage: stage.stageNumber,
      visualAction: refereeResult.activeMisconception.visualAction,
      coachNote: refereeResult.activeMisconception.coachNote,
    };
  }

  // 2. Check exact-match sub-milestones first (e.g., student says "3" without "fourths")
  const subMilestones = stage.pedagogy.subMilestones || [];
  if (!isAction) {
    for (const milestone of subMilestones) {
      if (
        milestone.triggerType === "STUDENT_KEYWORDS" &&
        milestone.exactMatches &&
        milestone.exactMatches.some((exact) => normalized === exact.toLowerCase())
      ) {
        return {
          speech: milestone.speech,
          stage: stage.stageNumber,
          visualAction: milestone.visualAction,
          coachNote: milestone.coachNote,
        };
      }
    }
  }

  // 3. Evaluate Key 1 (Board Goal) + Key 2 (Verbal Gate)
  const boardReady =
    refereeResult.boardGoalReached || !refereeResult.requiresBoardGoal;

  if (boardReady) {
    // 3A. Bonus nudge (e.g., Symmetric split -> nudge to try Asymmetric split)
    if (refereeResult.bonusNudge) {
      return {
        speech: refereeResult.bonusNudge.speech,
        stage: stage.stageNumber,
        visualAction: "NONE",
        coachNote: refereeResult.bonusNudge.coachNote,
      };
    }

    // 3B. Check verbal mastery keywords when the student spoke/typed
    const hitsMasteryKeywords =
      !isAction &&
      stage.pedagogy.expectedKeywords.some((kw) =>
        normalized.includes(kw.toLowerCase())
      );

    if (hitsMasteryKeywords) {
      return {
        speech: stage.pedagogy.masteryCelebrationSpeech,
        stage: nextStage,
        visualAction: stage.pedagogy.masteryVisualAction,
        celebrate: stage.pedagogy.masteryCelebrate,
        coachNote: stage.pedagogy.masteryCoachNote,
      };
    }

    // 3C. Check remaining student-keyword sub-milestones (e.g., spotted error in Boss stage without explaining the cut)
    for (const milestone of subMilestones) {
      if (
        matchesSubMilestone(milestone, normalized, isAction, stage, boardState)
      ) {
        return {
          speech: milestone.speech,
          stage: stage.stageNumber,
          visualAction: milestone.visualAction,
          coachNote: milestone.coachNote,
        };
      }
    }

    // 3D. Board was just solved via screen action -> ask Socratic verbal check
    if (isAction) {
      return {
        speech: stage.pedagogy.onBoardSolvedSpeech,
        stage: stage.stageNumber,
        visualAction: stage.pedagogy.onBoardSolvedVisualAction,
        coachNote:
          stage.pedagogy.onBoardSolvedCoachNote || stage.pedagogy.coachNote,
      };
    }

    // 3E. Student spoke/typed something that didn't hit mastery keywords yet -> gentle verbal nudge
    return {
      speech: stage.pedagogy.verbalNudgeSpeech,
      stage: stage.stageNumber,
      visualAction: stage.pedagogy.verbalNudgeVisualAction,
      coachNote:
        stage.pedagogy.verbalNudgeCoachNote || stage.pedagogy.coachNote,
    };
  }

  // 4. Board Goal NOT reached yet -> check board/keyword sub-milestones first
  for (const milestone of subMilestones) {
    if (matchesSubMilestone(milestone, normalized, isAction, stage, boardState)) {
      return {
        speech: milestone.speech,
        stage: stage.stageNumber,
        visualAction: milestone.visualAction,
        coachNote: milestone.coachNote,
      };
    }
  }

  // 5. Fallback to stage incomplete guidance
  return {
    speech: stage.pedagogy.boardIncompleteSpeech,
    stage: stage.stageNumber,
    visualAction: stage.pedagogy.boardIncompleteVisualAction,
    coachNote: stage.pedagogy.coachNote,
  };
}
