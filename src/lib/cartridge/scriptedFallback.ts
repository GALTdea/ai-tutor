import { RefereeResult } from "./referee";
import {
  CircuitBreakerEvent,
  IntroTurnContext,
  PrimitiveBoardState,
  StageSpec,
  TutorCartridge,
  TutorTurnResponse,
} from "./schema";
import type { PaperCheckpointStep } from "./trackSchema";

/**
 * Lightweight Deterministic Fallback Engine (No API Key Mode).
 * Uses the 0ms Referee + the active stage's Director's Playbook and Trap Cards
 * without requiring complex nested `subMilestones` trees.
 */
export function evaluateDataDrivenScriptedTurn(
  cartridge: TutorCartridge,
  stage: StageSpec,
  _boardState: PrimitiveBoardState,
  refereeResult: RefereeResult,
  lastUserMessage: string,
  circuitBreakerEvent: CircuitBreakerEvent = "NONE",
  attemptCount: number = 0
): TutorTurnResponse {
  const normalized = lastUserMessage.trim().toLowerCase();
  const isActionOrSystem =
    normalized.startsWith("[student action") ||
    normalized.startsWith("[circuit breaker") ||
    normalized.startsWith("[check my board") ||
    normalized.startsWith("[help / hint");
  const totalStages = cartridge.stages.length;
  const { playbook } = stage;
  const nextStage = playbook.masteryAdvanceStage
    ? Math.min(stage.stageNumber + 1, totalStages)
    : stage.stageNumber;

  // 1. Stall timer check-in (low-pressure, never repeats the board prompt aggressively)
  if (circuitBreakerEvent === "STALL_TIMER") {
    return {
      speech:
        "Take your time! Would you like a tiny clue, or are you still thinking about your next move?",
      stage: stage.stageNumber,
      visualAction: "NONE",
      coachNote: "20s Gentle Check-In",
    };
  }

  // 2. Deterministic board misconception trigger (highest pedagogical priority)
  if (refereeResult.activeMisconception) {
    return {
      speech: refereeResult.activeMisconception.fallbackSpeech,
      stage: stage.stageNumber,
      visualAction: refereeResult.activeMisconception.visualAction,
      coachNote: refereeResult.activeMisconception.coachNote,
    };
  }

  // 3. 3-Strike Circuit Breaker: reveal visual scaffold + play first Trap Card teacherMove
  if (circuitBreakerEvent === "THREE_STRIKES") {
    const firstTrap = playbook.trapCards[0];
    return {
      speech: firstTrap
        ? firstTrap.teacherMove
        : `Let's pause and look at a visual clue together. ${playbook.hookAndAnalogy}`,
      stage: stage.stageNumber,
      visualAction: stage.referee.strikeScaffoldAction,
      coachNote: "3-Strike Visual Scaffold",
    };
  }

  // 4. Two-Key Referee Evaluation
  const boardReady =
    refereeResult.boardGoalReached || !refereeResult.requiresBoardGoal;

  if (boardReady) {
    if (refereeResult.bonusNudge) {
      return {
        speech: refereeResult.bonusNudge.speech,
        stage: stage.stageNumber,
        visualAction: "NONE",
        coachNote: refereeResult.bonusNudge.coachNote,
      };
    }

    // Check if the student spoke/typed a conceptual response
    if (!isActionOrSystem && normalized.length > 0) {
      const keywords = playbook.expectedKeywords || [];
      const hitsKeywords =
        keywords.length > 0
          ? keywords.some((kw) => normalized.includes(kw.toLowerCase()))
          : normalized.split(/\s+/).length >= 3;

      if (hitsKeywords) {
        return {
          speech: playbook.masteryCelebrationSpeech,
          stage: nextStage,
          visualAction: playbook.masteryVisualAction,
          celebrate: playbook.masteryCelebrate,
          coachNote: playbook.masteryCoachNote,
        };
      }

      // Gentle Socratic nudge rotating with trapCards if available
      const trapHint = playbook.trapCards[attemptCount % Math.max(1, playbook.trapCards.length)];
      return {
        speech:
          attemptCount > 0 && trapHint
            ? trapHint.teacherMove
            : `Interesting thought! ${playbook.onBoardSolvedSpeech}`,
        stage: stage.stageNumber,
        visualAction: playbook.onBoardSolvedVisualAction,
        coachNote: "Socratic Verbal Follow-Up",
      };
    }

    // Board just solved or checked while solved -> ask the Socratic verbal question
    return {
      speech: playbook.onBoardSolvedSpeech,
      stage: stage.stageNumber,
      visualAction: playbook.onBoardSolvedVisualAction,
      coachNote: playbook.onBoardSolvedCoachNote || playbook.coachNote,
    };
  }

  // 5. Board NOT solved yet (e.g. student tapped "Check My Board" or typed a question)
  const trapCard =
    playbook.trapCards[attemptCount % Math.max(1, playbook.trapCards.length)];
  if (attemptCount >= 1 && trapCard) {
    return {
      speech: trapCard.teacherMove,
      stage: stage.stageNumber,
      visualAction: trapCard.visualAction,
      coachNote: "Playbook Trap Card Hint",
    };
  }

  return {
    speech: playbook.hookAndAnalogy,
    stage: stage.stageNumber,
    visualAction: "NONE",
    coachNote: playbook.coachNote,
  };
}

/**
 * Offline / No-API-Key fallback for Stage 0 ("Pause & Ask Coach") questions.
 */
export function evaluateIntroScriptedFallback(
  cartridge: TutorCartridge,
  introContext: IntroTurnContext
): TutorTurnResponse {
  const firstStage = cartridge.stages[0]?.stageNumber ?? 1;
  const snippet =
    introContext.mode === "AI_STORYBOARD" || introContext.mode === "THEATER_BUNDLE"
      ? introContext.beatNarration ||
        introContext.visualSummary ||
        introContext.keyTakeaways?.[0] ||
        introContext.coachPrompt
      : introContext.keyTakeaways?.[0] || introContext.coachPrompt;

  return {
    speech: snippet
      ? `Great question! Here is the key idea for this part: ${snippet} Whenever you're ready, tap Resume or Start Practice!`
      : `Great question! Think about our main idea—${cartridge.vibe.themeAnchor}—and tap Resume or Start Practice when you're ready!`,
    stage: firstStage,
    visualAction: "NONE",
    celebrate: false,
    coachNote: "Stage 0 Concept Helper",
  };
}

/**
 * Offline / No-API-Key fallback for Track PAPER_CHECKPOINT debriefs & hints.
 */
export function evaluatePaperCheckpointScriptedFallback(
  step: PaperCheckpointStep,
  lastUserMessage: string,
  paperReady: boolean,
  attemptCount: number = 0
): TutorTurnResponse {
  const normalized = lastUserMessage.trim().toLowerCase();
  const isSystemTrigger =
    normalized.startsWith("[help / hint") ||
    normalized.startsWith("[paper checkpoint");

  if (!paperReady) {
    const tip = step.exampleTip || step.instructions[0];
    return {
      speech: tip
        ? `Take your time with your pencil! Here's a hint: ${tip} Tap "I Finished My Paper Work" when you're ready to share!`
        : `Take your time sketching on paper, then tap "I Finished My Paper Work" when you're ready!`,
      stage: 1,
      visualAction: "NONE",
      celebrate: false,
      coachNote: "Paper Work Hint",
    };
  }

  if (!isSystemTrigger && normalized.split(/\s+/).filter(Boolean).length >= 3) {
    return {
      speech: step.masteryCelebrationSpeech,
      stage: 1,
      visualAction: "ADVANCE_STAGE",
      celebrate: true,
      coachNote: "Paper Checkpoint Mastered!",
    };
  }

  const trap =
    step.trapCards.length > 0
      ? step.trapCards[attemptCount % step.trapCards.length]
      : undefined;
  return {
    speech:
      attemptCount > 0 && trap
        ? trap.teacherMove
        : step.debriefPrompt,
    stage: 1,
    visualAction: "NONE",
    celebrate: false,
    coachNote: step.coachNote || "Paper Debrief",
  };
}
