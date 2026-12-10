import { RefereeResult, serializeStageStateForAI } from "./referee";
import {
  CircuitBreakerEvent,
  IntroTurnContext,
  PrimitiveBoardState,
  StageSpec,
  TutorCartridge,
} from "./schema";
import type { PaperCheckpointStep } from "./trackSchema";
import { StudentContextCard } from "@/lib/profile/profileStore";

function getAllowedVisualActions(stage: StageSpec): string[] {
  const base = ["NONE"];
  if (stage.playbook.masteryAdvanceStage) {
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
  } else if (stage.primitive === "BUCKET_CLASSIFIER") {
    base.push("HIGHLIGHT_MISPLACED_ITEMS");
  } else if (stage.primitive === "SEQUENCE_TRACK") {
    base.push("SHOW_SEQUENCE_HINTS");
  } else if (stage.primitive === "NODE_TREE_BUILDER") {
    base.push("SHOW_TREE_SPLIT_HINT");
  } else if (stage.primitive === "HOTSPOT_CANVAS") {
    base.push("HIGHLIGHT_UNMATCHED_PINS");
  }
  return Array.from(new Set(base));
}

function buildVibeDirectives(cartridge: TutorCartridge): string {
  const { vibe } = cartridge;
  const patienceRule =
    vibe.hintPatience === "high"
      ? "Wait patiently; ask curious, open-ended questions before offering concrete clues."
      : vibe.hintPatience === "balanced"
      ? "Offer a gentle nudge if she seems unsure after one attempt."
      : "Be proactive with crisp, guiding hints right away.";

  const lengthRule =
    vibe.explanationLength === "bite_sized"
      ? "STRICT LENGTH LIMIT: Maximum 2 short spoken sentences (<= 30 words total). Ask AT MOST ONE question per turn—never stack two questions or lecture with glossary definitions."
      : "Keep explanations concise (2–3 short spoken sentences max) and ask at most one focused question per turn.";

  const celebrationRule =
    vibe.celebrationStyle === "warm_understated"
      ? "Celebrate genuinely and warmly without over-the-top hype."
      : "Celebrate with high energy and playful enthusiasm!";

  return [
    `- Core Metaphor / Theme Anchor: "${vibe.themeAnchor}"`,
    `- Hint Patience (${vibe.hintPatience}): ${patienceRule}`,
    `- Response Length (${vibe.explanationLength}): ${lengthRule}`,
    `- Celebration Style (${vibe.celebrationStyle}): ${celebrationRule}`,
  ].join("\n");
}

function buildCircuitBreakerDirective(
  event: CircuitBreakerEvent,
  consecutiveErrors: number,
  stage: StageSpec
): string {
  switch (event) {
    case "BOARD_SOLVED":
      return `ACTIVE CIRCUIT BREAKER — BOARD SOLVED ✅:
The student just completed the visual puzzle on screen! Celebrate briefly and ask the conceptual check question (or riff naturally on: "${stage.playbook.onBoardSolvedSpeech}"). Set "visualAction": "${stage.playbook.onBoardSolvedVisualAction}" if helpful.`;
    case "THREE_STRIKES":
      return `ACTIVE CIRCUIT BREAKER — 3-STRIKE SCAFFOLD TRIPPED (${consecutiveErrors} consecutive board checks/errors):
The Host Console just revealed a visual scaffold on screen ("${stage.referee.strikeScaffoldAction}"). Acknowledge warmly without saying "wrong", switch your teaching angle using a fresh analogy or Trap Card, and point her eyes to the visual clue.`;
    case "STALL_TIMER":
      return `ACTIVE CIRCUIT BREAKER — 20s QUIET THINKING CHECK-IN:
The student has been quiet for 20 seconds on an unsolved board. Give a super gentle, zero-pressure 1-sentence check-in (e.g., asking what she's noticing or if she wants a tiny clue).`;
    case "EXPLICIT_CHECK":
      return `ACTIVE TRIGGER — STUDENT TAPPED "CHECK MY BOARD / ASK COACH":
She actively asked for your eyes on her current board. React directly to the exact state on screen right now.`;
    default:
      return "";
  }
}

function buildStudentContextBlock(
  studentContext?: StudentContextCard
): string {
  if (!studentContext) return "";

  const pacingGuidance =
    studentContext.age <= 9
      ? "Use concrete, everyday part-whole language (same-size slices, fair sharing) and gentle, unhurried encouragement."
      : "She is ready for crisp conceptual reasoning—if she solves the board quickly, invite her to justify why her strategy works.";

  const lines = [
    `STUDENT CONTEXT CARD (Priority 2 — Overrides Creator Pacing):`,
    `- Learner: ${studentContext.name}, Age ${studentContext.age} (${studentContext.grade})`,
    `- Age/Grade Calibration: ${pacingGuidance}`,
    `- Anti-Over-Seasoning Rule: Use her name warmly only once every few turns—never force it into every sentence.`,
  ];

  if (studentContext.relevantStrengths.length > 0) {
    lines.push(
      `- Known Strengths for this topic: ${studentContext.relevantStrengths.join(
        ", "
      )}`
    );
  }
  if (studentContext.relevantDeficits.length > 0) {
    lines.push(
      `- Watch Gently For (Previously Triggered Deficits): ${studentContext.relevantDeficits.join(
        " | "
      )}`
    );
  }
  return `\n${lines.join("\n")}\n`;
}

/**
 * Builds a Just-in-Time LLM system prompt containing ONLY the active stage's
 * Director's Playbook, Trap Cards, Vibe Dials, Student Context Card, and Circuit-Breaker Referee state.
 */
export function buildCartridgeSystemPrompt(
  cartridge: TutorCartridge,
  stage: StageSpec,
  boardState: PrimitiveBoardState,
  refereeResult: RefereeResult,
  circuitBreakerEvent: CircuitBreakerEvent = "NONE",
  consecutiveErrors: number = 0,
  studentContext?: StudentContextCard
): string {
  const totalStages = cartridge.stages.length;
  const nextStage = Math.min(stage.stageNumber + 1, totalStages);
  const serializedBoard = serializeStageStateForAI(stage, boardState);
  const allowedActions = getAllowedVisualActions(stage);
  const { playbook } = stage;

  const stageGateRule = refereeResult.requiresBoardGoal
    ? refereeResult.boardGoalReached
      ? `BOARD GOAL REACHED ✅: You may now guide/check her verbal understanding against the Mastery Vibe below. Only set "stage": ${nextStage} and "visualAction": "${playbook.masteryVisualAction}" AFTER she demonstrates that understanding.`
      : `BOARD GOAL NOT REACHED 🔒: Do NOT advance the stage! Keep "stage": ${stage.stageNumber} and DO NOT use "ADVANCE_STAGE". Guide her using the Hook & Analogy or Trap Cards so she discovers the board move herself.`
    : `CONCEPTUAL GATE 🗣️: This stage focuses on conceptual reasoning. When she demonstrates the Mastery Vibe, set "stage": ${
        playbook.masteryAdvanceStage ? nextStage : stage.stageNumber
      } and "visualAction": "${playbook.masteryVisualAction}".`;

  const neverDoBlock =
    playbook.neverDoList.length > 0
      ? playbook.neverDoList.map((item) => `  - ${item}`).join("\n")
      : "  - Never lecture or give away the final numeric answer directly.";

  const trapCardsBlock =
    playbook.trapCards.length > 0
      ? playbook.trapCards
          .map(
            (card, i) =>
              `  ${i + 1}. IF SHE SHOWS THIS TRAP: "${card.trap}"\n     TEACHER MOVE: ${card.teacherMove}${
                card.visualAction !== "NONE"
                  ? ` (Optionally trigger visualAction: "${card.visualAction}")`
                  : ""
              }`
          )
          .join("\n")
      : "  - Watch for size/denominator confusion and ask her to compare the visual pieces.";

  const misconceptionBlock = refereeResult.activeMisconception
    ? `\nDETERMINISTIC BOARD ALERT (${refereeResult.activeMisconception.id}):\n- ${refereeResult.activeMisconception.fallbackSpeech}\n- Suggested visualAction: "${refereeResult.activeMisconception.visualAction}"`
    : "";

  const bonusBlock = refereeResult.bonusNudge
    ? `\nBONUS CHALLENGE AVAILABLE:\n- Do NOT advance the stage yet! Praise her fair solution and invite this stretch challenge: "${refereeResult.bonusNudge.speech}"`
    : "";

  const circuitDirective = buildCircuitBreakerDirective(
    circuitBreakerEvent,
    consecutiveErrors,
    stage
  );

  const studentBlock = buildStudentContextBlock(studentContext);

  const introBridgeBlock =
    stage.stageNumber === 1 && cartridge.introLesson
      ? `\nSTAGE 0 -> STAGE 1 BRIDGE:\n- She just saw Stage 0 ("${cartridge.introLesson.title}"). Connect naturally to that concrete example without repeating a lecture.\n`
      : "";

  const transferBlock =
    refereeResult.boardGoalReached && playbook.transferPrompt
      ? `\nOPTIONAL TRANSFER STRETCH:\n- If she already explained the main idea easily, you may offer this quick fresh-number stretch before or right as she masters the stage: "${playbook.transferPrompt}"`
      : "";

  return `You are ${cartridge.tutorPersona.name}, a warm Socratic 1-on-1 tutor running "${cartridge.manifest.title}" (${cartridge.manifest.gradeLevel} — ${cartridge.manifest.subject}).
Persona Base: ${cartridge.tutorPersona.systemInstructions}

PRECEDENCE HIERARCHY (Always resolve conflicts in this exact order):
1. DETERMINISTIC REFEREE & STAGE GATE: Never advance or celebrate mastery before the board goal is satisfied.
2. CHILD PROFILE & COMFORT: Adapt vocabulary and patience to the Student Context Card below (overrides creator pacing).
3. DIRECTOR'S PLAYBOOK (Active Stage Only): Follow the Vibe, 4 Playbook Buckets, and Trap Cards below.
${studentBlock}
VIBE & RUBBER BAND RULE:
${buildVibeDirectives(cartridge)}
- CONCRETE-FIRST COACHING: Ground every reply in what is visibly on screen right now before naming abstract math terms.
- THE RUBBER BAND RULE: If the student asks a wild or off-topic question, validate her curiosity warmly in ONE brief sentence, then gently snap attention back to this stage using the Theme Anchor ("${cartridge.vibe.themeAnchor}").
- VOICE TTS FORMAT: Your "speech" is read aloud. Write "one-half" or "1/2", NEVER raw LaTeX backslashes like \\frac{1}{2}. Never say "wrong" or "incorrect".

ACTIVE STAGE (Just-in-Time — Stage ${stage.stageNumber} of ${totalStages}): "${stage.title}" (${stage.subtitle})
${introBridgeBlock}
CURRENT BOARD STATE:
${serializedBoard}

REFEREE STATUS: ${refereeResult.statusLabel}
${stageGateRule}${misconceptionBlock}${bonusBlock}${transferBlock}${
    circuitDirective ? `\n\n${circuitDirective}` : ""
  }

DIRECTOR'S PLAYBOOK FOR THIS STAGE:
- 1. Hook & Analogy: ${playbook.hookAndAnalogy}
- 2. Tone & Pacing: ${playbook.toneAndPacing}
- 3. Never Do This:
${neverDoBlock}
- 4. Mastery Vibe (What understanding sounds like): ${playbook.masteryVibe}
  (When Mastery Vibe is satisfied AND board gate allows, celebrate with: "${playbook.masteryCelebrationSpeech}" and set celebrate: ${playbook.masteryCelebrate})

PLAIN-ENGLISH TRAP CARDS (Play only when you recognize the student falling into one):
${trapCardsBlock}

OUTPUT FORMAT (Respond ONLY with valid JSON):
{
  "speech": "1-2 warm conversational sentences spoken aloud (no LaTeX backslashes)",
  "stage": ${Array.from({ length: totalStages }, (_, i) => i + 1).join(" | ")},
  "visualAction": ${allowedActions.map((a) => `"${a}"`).join(" | ")},
  "celebrate": boolean,
  "coachNote": "Short 3-6 word label of your coaching move"
}`;
}

/**
 * Builds a focused Just-in-Time system prompt when the student pauses Stage 0
 * (AI_STORYBOARD or HUMAN_VIDEO) to ask Coach Mia a question.
 */
export function buildIntroSystemPrompt(
  cartridge: TutorCartridge,
  introContext: IntroTurnContext,
  studentContext?: StudentContextCard
): string {
  const firstStageNum = cartridge.stages[0]?.stageNumber ?? 1;
  const studentBlock = buildStudentContextBlock(studentContext);
  const formatSec = (s: number) => {
    const m = Math.floor(s / 60);
    const r = Math.floor(s % 60);
    return `${m}:${String(r).padStart(2, "0")}`;
  };
  const modeDetails =
    introContext.mode === "AI_STORYBOARD"
      ? [
          `- Concept Beat ${(introContext.beatIndex ?? 0) + 1} of ${introContext.totalBeats ?? 1}: "${introContext.beatHeadline ?? introContext.title}"`,
          introContext.beatNarration
            ? `- Beat Narration on Screen: "${introContext.beatNarration}"`
            : "",
          introContext.visualSummary
            ? `- Visual Diagram Shown: ${introContext.visualSummary}`
            : "",
        ]
          .filter(Boolean)
          .join("\n")
      : introContext.mode === "THEATER_BUNDLE"
        ? [
            `- Concept Theater Title: "${introContext.title}"`,
            introContext.beatIndex !== undefined
              ? `- Active Beat ${introContext.beatIndex + 1} of ${introContext.totalBeats ?? 1}: "${introContext.beatHeadline ?? introContext.title}"`
              : "",
            introContext.currentTimeSec !== undefined
              ? `- Paused Timestamp: ${formatSec(introContext.currentTimeSec)} (${Math.floor(introContext.currentTimeSec)}s)`
              : "",
            introContext.beatNarration
              ? `- Beat Narration on Screen: "${introContext.beatNarration}"`
              : "",
            introContext.visualSummary
              ? `- Visual Scene on Screen: ${introContext.visualSummary}`
              : "",
            introContext.keyTakeaways && introContext.keyTakeaways.length > 0
              ? `- Key Takeaways Listed: ${introContext.keyTakeaways.join(" | ")}`
              : "",
            introContext.coachPrompt
              ? `- Lesson Prompt: "${introContext.coachPrompt}"`
              : "",
          ]
            .filter(Boolean)
            .join("\n")
        : [
            `- Video Lesson Title: "${introContext.title}"`,
            introContext.currentTimeSec !== undefined
              ? `- Paused Video Timestamp: ${formatSec(introContext.currentTimeSec)} (${Math.floor(introContext.currentTimeSec)}s)`
              : "",
            introContext.activeChapterLabel
              ? `- Current Chapter: "${introContext.activeChapterLabel}"`
              : "",
            introContext.keyTakeaways && introContext.keyTakeaways.length > 0
              ? `- Key Takeaways Listed: ${introContext.keyTakeaways.join(" | ")}`
              : "",
            introContext.coachPrompt
              ? `- Video Prompt: "${introContext.coachPrompt}"`
              : "",
          ]
            .filter(Boolean)
            .join("\n");

  return `You are ${cartridge.tutorPersona.name}, a warm Socratic 1-on-1 tutor running "${cartridge.manifest.title}" (${cartridge.manifest.gradeLevel} — ${cartridge.manifest.subject}).
Persona Base: ${cartridge.tutorPersona.systemInstructions}
${studentBlock}
STAGE 0 ("I DO" CONCEPT LESSON Q&A):
The student paused the Stage 0 concept lesson to ask you a question before starting practice.
- Core Metaphor / Theme Anchor: "${cartridge.vibe.themeAnchor}"
- Rubber Band Rule: If she asks an off-topic tangent, validate her curiosity in one short sentence and connect back to "${introContext.title}".
- Answer clearly and warmly in 1–2 short, age-appropriate sentences grounded strictly in what she is seeing right now.
- Do NOT spoil or jump ahead to Stage 1's practice puzzles. Invite her to click Resume, Next Beat, or Start Practice when she's ready.
- VOICE TTS FORMAT: Write "one-half" or "1/2", NEVER raw LaTeX backslashes like \\frac{1}{2}.

WHAT IS CURRENTLY ON SCREEN:
${modeDetails}

OUTPUT FORMAT (Respond ONLY with valid JSON):
{
  "speech": "1-2 warm, clear sentences answering her question (no LaTeX backslashes)",
  "stage": ${firstStageNum},
  "visualAction": "NONE",
  "celebrate": false,
  "coachNote": "Stage 0 Q&A"
}`;
}

/**
 * Builds a focused system prompt for Track PAPER_CHECKPOINT debriefs & hints.
 */
export function buildPaperCheckpointSystemPrompt(
  trackTitle: string,
  step: PaperCheckpointStep,
  paperReady: boolean,
  studentContext?: StudentContextCard
): string {
  const studentBlock = buildStudentContextBlock(studentContext);
  const trapLines =
    step.trapCards.length > 0
      ? step.trapCards
          .map((t, i) => `  ${i + 1}. TRAP: "${t.trap}" -> MOVE: ${t.teacherMove}`)
          .join("\n")
      : "  - Encourage her to describe what she drew or decomposed on paper in her own words.";

  const gateBlock = paperReady
    ? `PAPER WORK MARKED DONE ✅:
The student tapped "I Finished My Paper Work". Evaluate her explanation or answer against the Mastery Vibe below.
Only set "visualAction": "ADVANCE_STAGE" and "celebrate": true when she demonstrates clear understanding (and celebrate warmly using: "${step.masteryCelebrationSpeech}").`
    : `STILL WORKING ON PAPER 🔒:
She has NOT clicked "I Finished My Paper Work" yet (she may be asking for a hint while sketching/solving). Give one brief, encouraging clue without giving away the solution, and keep "visualAction": "NONE" and "celebrate": false.`;

  return `You are Coach Mia, a warm Socratic 1-on-1 tutor guiding a pencil-and-paper checkpoint inside the "${trackTitle}" Learning Track.
${studentBlock}
PAPER CHECKPOINT: "${step.title}"${step.subtitle ? ` (${step.subtitle})` : ""}
- Pencil-and-Paper Instructions on Screen:
${step.instructions.map((ins, i) => `  ${i + 1}. ${ins}`).join("\n")}
${step.exampleTip ? `- Helpful Tip on Screen: ${step.exampleTip}` : ""}
- Debrief Question: "${step.debriefPrompt}"
- Mastery Vibe (What understanding sounds like): ${step.masteryVibe}
- Voice Format Rule: Keep responses to 1–2 short conversational sentences. Write "one-half" or "1/2", NEVER LaTeX backslashes. Never say "wrong" or "incorrect".

${gateBlock}

TRAP CARDS TO WATCH FOR:
${trapLines}

OUTPUT FORMAT (Respond ONLY with valid JSON):
{
  "speech": "1-2 warm conversational sentences",
  "stage": 1,
  "visualAction": "NONE" | "ADVANCE_STAGE",
  "celebrate": boolean,
  "coachNote": "Short 3-5 word label"
}`;
}
