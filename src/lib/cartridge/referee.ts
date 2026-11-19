import {
  BossWhiteboardBoardState,
  BossWhiteboardStage,
  BucketClassifierBoardState,
  BucketClassifierStage,
  FractionBarBoardState,
  FractionBarStage,
  PrimitiveBoardState,
  RadialPiece,
  RadialSortingStage,
  RadialTableBoardState,
  SequenceTrackBoardState,
  SequenceTrackStage,
  StageSpec,
  VisualActionType,
} from "./schema";

export interface MisconceptionMatch {
  id: string;
  fallbackSpeech: string;
  coachNote: string;
  visualAction: VisualActionType;
}

export interface BonusNudgeMatch {
  speech: string;
  coachNote: string;
}

export interface RefereeResult {
  boardGoalReached: boolean;
  requiresBoardGoal: boolean;
  activeMisconception: MisconceptionMatch | null;
  bonusNudge: BonusNudgeMatch | null;
  isAsymmetricSolved: boolean;
  statusLabel: string;
}

// ============================================================================
// Radial Sorting Table Helpers
// ============================================================================

export function getContainerSum(pieces: RadialPiece[], locationId: string): number {
  return pieces
    .filter((p) => p.location === locationId)
    .reduce((sum, p) => sum + 1 / p.denominator, 0);
}

export function getContainerDenomCounts(
  pieces: RadialPiece[],
  locationId: string
): Record<number, number> {
  const counts: Record<number, number> = {};
  for (const piece of pieces) {
    if (piece.location !== locationId) continue;
    counts[piece.denominator] = (counts[piece.denominator] || 0) + 1;
  }
  return counts;
}

function areDenomMapsEqual(
  a: Record<number, number>,
  b: Record<number, number>
): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) {
    const denom = Number(key);
    if ((a[denom] || 0) !== (b[denom] || 0)) return false;
  }
  return true;
}

function evaluateRadialReferee(
  stage: RadialSortingStage,
  board: RadialTableBoardState
): RefereeResult {
  const pieces = board.pieces || [];
  let activeMisconception: MisconceptionMatch | null = null;

  for (const trigger of stage.referee.misconceptionTriggers) {
    if (trigger.when.type === "CONTAINER_HAS_DENOMINATOR") {
      const hit = pieces.some(
        (p) =>
          trigger.when.type === "CONTAINER_HAS_DENOMINATOR" &&
          trigger.when.containerIds.includes(p.location) &&
          p.denominator === trigger.when.denominator
      );
      if (hit) {
        activeMisconception = {
          id: trigger.id,
          fallbackSpeech: trigger.fallbackSpeech,
          coachNote: trigger.coachNote,
          visualAction: trigger.visualAction,
        };
        break;
      }
    } else if (trigger.when.type === "CONTAINER_SUM_EXCEEDS") {
      const sum = getContainerSum(pieces, trigger.when.containerId);
      if (sum > trigger.when.maxValue + 0.001) {
        activeMisconception = {
          id: trigger.id,
          fallbackSpeech: trigger.fallbackSpeech,
          coachNote: trigger.coachNote,
          visualAction: trigger.visualAction,
        };
        break;
      }
    }
  }

  let boardGoalReached = false;
  let bonusNudge: BonusNudgeMatch | null = null;
  let isAsymmetricSolved = false;
  const goal = stage.referee.boardGoal;

  if (goal.type === "EXACT_CONTAINER_COUNTS") {
    boardGoalReached = Object.entries(goal.counts).every(
      ([locationId, expectedMap]) => {
        const actualMap = getContainerDenomCounts(pieces, locationId);
        const allDenoms = new Set([
          ...Object.keys(expectedMap),
          ...Object.keys(actualMap),
        ]);
        for (const denomKey of allDenoms) {
          const denom = Number(denomKey);
          const expectedCount = expectedMap[denomKey] ?? 0;
          const actualCount = actualMap[denom] ?? 0;
          if (actualCount !== expectedCount) return false;
        }
        return true;
      }
    );
  } else if (goal.type === "EQUAL_CONTAINER_SUMS") {
    const centerCount = pieces.filter((p) => p.location === "center").length;
    const sums = goal.containerIds.map((id) => getContainerSum(pieces, id));
    const allPositive = sums.every((s) => s > 0.001);
    const allEqual = sums.every((s) => Math.abs(s - sums[0]) < 0.001);
    const centerOk = !goal.requireCenterEmpty || centerCount === 0;

    boardGoalReached = allPositive && allEqual && centerOk;

    if (boardGoalReached && goal.asymmetricBonus) {
      const countMaps = goal.containerIds.map((id) =>
        getContainerDenomCounts(pieces, id)
      );
      const allIdenticalMix = countMaps.every((m) =>
        areDenomMapsEqual(m, countMaps[0])
      );
      if (allIdenticalMix) {
        bonusNudge = {
          speech: goal.asymmetricBonus.promptSpeech,
          coachNote: goal.asymmetricBonus.coachNote,
        };
      } else {
        isAsymmetricSolved = true;
      }
    }
  } else if (goal.type === "TARGET_CONTAINER_SUM") {
    const sum = getContainerSum(pieces, goal.containerId);
    boardGoalReached = Math.abs(sum - goal.targetValue) < 0.001;

    if (boardGoalReached && goal.singleDenomNudge) {
      const counts = getContainerDenomCounts(pieces, goal.containerId);
      const presentDenoms = Object.entries(counts)
        .filter(([, count]) => count > 0)
        .map(([denom]) => Number(denom));
      if (
        presentDenoms.length === 1 &&
        presentDenoms[0] === goal.singleDenomNudge.denominator
      ) {
        bonusNudge = {
          speech: goal.singleDenomNudge.promptSpeech,
          coachNote: goal.singleDenomNudge.coachNote,
        };
      }
    }
  }

  return {
    boardGoalReached,
    requiresBoardGoal: stage.referee.requiresBoardGoal,
    activeMisconception,
    bonusNudge,
    isAsymmetricSolved,
    statusLabel: activeMisconception
      ? `MISCONCEPTION_ACTIVE (${activeMisconception.id})`
      : boardGoalReached
      ? bonusNudge
        ? "BOARD_SOLVED_BONUS_AVAILABLE"
        : "BOARD_SOLVED"
      : "BOARD_INCOMPLETE",
  };
}

// ============================================================================
// Fraction Bar Slicer Referee
// ============================================================================

function evaluateFractionBarReferee(
  stage: FractionBarStage,
  board: FractionBarBoardState,
  lastUserInput: string = ""
): RefereeResult {
  const normalizedInput = lastUserInput.trim().toLowerCase();
  const topParts = stage.config.barA.baseDenominator * board.barASubdivisions;
  const botParts = stage.config.barB.baseDenominator * board.barBSubdivisions;
  const matched = topParts === botParts;

  let activeMisconception: MisconceptionMatch | null = null;
  for (const trigger of stage.referee.misconceptionTriggers) {
    if (trigger.when.type === "STUDENT_KEYWORDS") {
      if (
        normalizedInput &&
        !normalizedInput.startsWith("[student action") &&
        trigger.when.keywords.some((kw) =>
          normalizedInput.includes(kw.toLowerCase())
        )
      ) {
        activeMisconception = {
          id: trigger.id,
          fallbackSpeech: trigger.fallbackSpeech,
          coachNote: trigger.coachNote,
          visualAction: trigger.visualAction,
        };
        break;
      }
    } else if (trigger.when.type === "BARS_MISMATCHED_ON_ACTION") {
      if (!matched && normalizedInput.startsWith("[student action")) {
        activeMisconception = {
          id: trigger.id,
          fallbackSpeech: trigger.fallbackSpeech,
          coachNote: trigger.coachNote,
          visualAction: trigger.visualAction,
        };
        break;
      }
    }
  }

  let boardGoalReached = false;
  const goal = stage.referee.boardGoal;
  if (goal.type === "CONCEPTUAL_CHECK_ONLY") {
    boardGoalReached = true;
  } else if (goal.type === "BARS_ALIGNED") {
    const alignedToTarget =
      topParts === goal.targetCommonDenominator &&
      botParts === goal.targetCommonDenominator;
    boardGoalReached =
      alignedToTarget && (!goal.requireCombined || board.combinedInTarget);
  }

  return {
    boardGoalReached,
    requiresBoardGoal: stage.referee.requiresBoardGoal,
    activeMisconception,
    bonusNudge: null,
    isAsymmetricSolved: false,
    statusLabel: activeMisconception
      ? `MISCONCEPTION_ACTIVE (${activeMisconception.id})`
      : boardGoalReached
      ? "BOARD_SOLVED"
      : "BOARD_INCOMPLETE",
  };
}

// ============================================================================
// Boss Error Whiteboard Referee
// ============================================================================

function evaluateBossReferee(
  stage: BossWhiteboardStage,
  board: BossWhiteboardBoardState
): RefereeResult {
  const goal = stage.referee.boardGoal;
  const boardGoalReached =
    goal.requirePieceSliced && Boolean(stage.config.pieceA)
      ? board.pieceSliced || board.fixed
      : true;

  return {
    boardGoalReached,
    requiresBoardGoal: stage.referee.requiresBoardGoal,
    activeMisconception: null,
    bonusNudge: null,
    isAsymmetricSolved: false,
    statusLabel: board.fixed
      ? "BOARD_FIXED"
      : board.pieceSliced
      ? "PIECE_SLICED_READY_FOR_EXPLANATION"
      : "AWAITING_EXPLANATION",
  };
}

// ============================================================================
// Bucket Classifier Referee
// ============================================================================

function evaluateBucketClassifierReferee(
  stage: BucketClassifierStage,
  board: BucketClassifierBoardState
): RefereeResult {
  let activeMisconception: MisconceptionMatch | null = null;
  for (const trigger of stage.referee.misconceptionTriggers) {
    if (board.placements[trigger.when.itemId] === trigger.when.bucketId) {
      activeMisconception = {
        id: trigger.id,
        fallbackSpeech: trigger.fallbackSpeech,
        coachNote: trigger.coachNote,
        visualAction: trigger.visualAction,
      };
      break;
    }
  }

  const expectedByItem: Record<string, string> = {};
  for (const [bucketId, itemIds] of Object.entries(stage.referee.boardGoal.mapping)) {
    for (const itemId of itemIds) {
      expectedByItem[itemId] = bucketId;
    }
  }

  const allMappedCorrect = Object.entries(expectedByItem).every(
    ([itemId, expectedBucket]) => board.placements[itemId] === expectedBucket
  );
  const noExtraInBuckets = stage.config.items.every((item) => {
    const loc = board.placements[item.id] ?? "deck";
    if (expectedByItem[item.id]) {
      return loc === expectedByItem[item.id];
    }
    return loc === "deck";
  });

  const boardGoalReached = allMappedCorrect && noExtraInBuckets;

  return {
    boardGoalReached,
    requiresBoardGoal: stage.referee.requiresBoardGoal,
    activeMisconception,
    bonusNudge: null,
    isAsymmetricSolved: false,
    statusLabel: activeMisconception
      ? `MISCONCEPTION_ACTIVE (${activeMisconception.id})`
      : boardGoalReached
      ? "BOARD_SOLVED"
      : "BOARD_INCOMPLETE",
  };
}

// ============================================================================
// Sequence Track Referee (TIMELINE_RAIL & NUMBER_LINE)
// ============================================================================

const LINE_TOLERANCE = 1e-4;

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

/** Formats a numeric number-line value as a clean decimal or simplified fraction string. */
export function formatNumberLineValue(
  value: number,
  tickFormat: "decimal" | "fraction" = "decimal"
): string {
  if (Math.abs(value) < LINE_TOLERANCE) return "0";
  const roundedInt = Math.round(value);
  if (Math.abs(value - roundedInt) < LINE_TOLERANCE) {
    return String(roundedInt);
  }

  if (tickFormat === "fraction") {
    const sign = value < 0 ? "-" : "";
    const absVal = Math.abs(value);
    const candidateDenoms = [2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24];
    for (const d of candidateDenoms) {
      const n = Math.round(absVal * d);
      if (Math.abs(absVal - n / d) < LINE_TOLERANCE) {
        const g = gcd(n, d);
        const sn = n / g;
        const sd = d / g;
        if (sd === 1) return `${sign}${sn}`;
        if (sn > sd) {
          const whole = Math.floor(sn / sd);
          const rem = sn % sd;
          return `${sign}${whole} ${rem}/${sd}`;
        }
        return `${sign}${sn}/${sd}`;
      }
    }
  }

  return String(Number(value.toFixed(4)));
}

function evaluateSequenceTrackReferee(
  stage: SequenceTrackStage,
  board: SequenceTrackBoardState
): RefereeResult {
  let activeMisconception: MisconceptionMatch | null = null;

  for (const trigger of stage.referee.misconceptionTriggers) {
    if (
      trigger.when.type === "ITEM_BEFORE_ITEM" &&
      stage.config.layoutMode === "TIMELINE_RAIL"
    ) {
      const firstIdx = board.orderedIds.indexOf(trigger.when.firstId);
      const secondIdx = board.orderedIds.indexOf(trigger.when.secondId);
      if (firstIdx !== -1 && secondIdx !== -1 && firstIdx < secondIdx) {
        activeMisconception = {
          id: trigger.id,
          fallbackSpeech: trigger.fallbackSpeech,
          coachNote: trigger.coachNote,
          visualAction: trigger.visualAction,
        };
        break;
      }
    } else if (
      trigger.when.type === "PIN_AT_VALUE" &&
      stage.config.layoutMode === "NUMBER_LINE"
    ) {
      const currentVal = board.pinValues[trigger.when.pinId];
      if (
        typeof currentVal === "number" &&
        Math.abs(currentVal - trigger.when.value) <= LINE_TOLERANCE
      ) {
        activeMisconception = {
          id: trigger.id,
          fallbackSpeech: trigger.fallbackSpeech,
          coachNote: trigger.coachNote,
          visualAction: trigger.visualAction,
        };
        break;
      }
    }
  }

  let boardGoalReached = false;
  const goal = stage.referee.boardGoal;
  if (
    stage.config.layoutMode === "TIMELINE_RAIL" &&
    goal.type === "EXACT_SEQUENCE_ORDER"
  ) {
    boardGoalReached =
      board.orderedIds.length === goal.orderedIds.length &&
      goal.orderedIds.every((id, idx) => board.orderedIds[idx] === id);
  } else if (
    stage.config.layoutMode === "NUMBER_LINE" &&
    goal.type === "TARGET_LINE_POSITIONS"
  ) {
    boardGoalReached = Object.entries(goal.targets).every(([pinId, targetVal]) => {
      const currentVal = board.pinValues[pinId];
      return (
        typeof currentVal === "number" &&
        Math.abs(currentVal - targetVal) <= LINE_TOLERANCE
      );
    });
  }

  return {
    boardGoalReached,
    requiresBoardGoal: stage.referee.requiresBoardGoal,
    activeMisconception,
    bonusNudge: null,
    isAsymmetricSolved: false,
    statusLabel: activeMisconception
      ? `MISCONCEPTION_ACTIVE (${activeMisconception.id})`
      : boardGoalReached
      ? "BOARD_SOLVED"
      : "BOARD_INCOMPLETE",
  };
}

// ============================================================================
// Unified Public Entrypoints
// ============================================================================

export function evaluateReferee(
  stage: StageSpec,
  boardState: PrimitiveBoardState,
  lastUserInput: string = ""
): RefereeResult {
  if (
    stage.primitive === "RADIAL_SORTING_TABLE" &&
    boardState.primitive === "RADIAL_SORTING_TABLE"
  ) {
    return evaluateRadialReferee(stage, boardState);
  }
  if (
    stage.primitive === "FRACTION_BAR_SLICER" &&
    boardState.primitive === "FRACTION_BAR_SLICER"
  ) {
    return evaluateFractionBarReferee(stage, boardState, lastUserInput);
  }
  if (
    stage.primitive === "BOSS_ERROR_WHITEBOARD" &&
    boardState.primitive === "BOSS_ERROR_WHITEBOARD"
  ) {
    return evaluateBossReferee(stage, boardState);
  }
  if (
    stage.primitive === "BUCKET_CLASSIFIER" &&
    boardState.primitive === "BUCKET_CLASSIFIER"
  ) {
    return evaluateBucketClassifierReferee(stage, boardState);
  }
  if (
    stage.primitive === "SEQUENCE_TRACK" &&
    boardState.primitive === "SEQUENCE_TRACK"
  ) {
    return evaluateSequenceTrackReferee(stage, boardState);
  }

  return {
    boardGoalReached: false,
    requiresBoardGoal: true,
    activeMisconception: null,
    bonusNudge: null,
    isAsymmetricSolved: false,
    statusLabel: "STATE_MISMATCH",
  };
}

function formatDenomBreakdown(
  pieces: RadialPiece[],
  locationId: string,
  itemPlural: string
): string {
  const counts = getContainerDenomCounts(pieces, locationId);
  const entries = Object.entries(counts)
    .filter(([, count]) => count > 0)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([denom, count]) => `${count}x 1/${denom}`);
  if (entries.length === 0) return `empty (0 ${itemPlural})`;
  const total = getContainerSum(pieces, locationId);
  return `${entries.join(", ")} (total = ${Number(total.toFixed(4))})`;
}

/**
 * Primitive-owned state-to-English serializer.
 * Guarantees 100% pure-JSON cartridges with zero executable code inside .tutor.json.
 */
export function serializeStageStateForAI(
  stage: StageSpec,
  boardState: PrimitiveBoardState
): string {
  if (
    stage.primitive === "RADIAL_SORTING_TABLE" &&
    boardState.primitive === "RADIAL_SORTING_TABLE"
  ) {
    const lines = [
      `- ${stage.config.tableLabel}: ${formatDenomBreakdown(
        boardState.pieces,
        "center",
        stage.theme.itemPlural
      )}`,
    ];
    for (const container of stage.config.containers) {
      const targetSuffix = container.targetValue
        ? ` [Target = ${container.targetValue}]`
        : "";
      lines.push(
        `- ${container.label}${targetSuffix}: ${formatDenomBreakdown(
          boardState.pieces,
          container.id,
          stage.theme.itemPlural
        )}`
      );
    }
    return lines.join("\n");
  }

  if (
    stage.primitive === "FRACTION_BAR_SLICER" &&
    boardState.primitive === "FRACTION_BAR_SLICER"
  ) {
    const aParts = stage.config.barA.baseDenominator * boardState.barASubdivisions;
    const bParts = stage.config.barB.baseDenominator * boardState.barBSubdivisions;
    const aligned = aParts === bParts;
    return [
      `- ${stage.config.barA.label} (1/${stage.config.barA.baseDenominator}): currently sliced into ${aParts} total parts (${boardState.barASubdivisions}/${aParts} shaded)`,
      `- ${stage.config.barB.label} (1/${stage.config.barB.baseDenominator}): currently sliced into ${bParts} total parts (${boardState.barBSubdivisions}/${bParts} shaded)`,
      `- Do grid lines match right now?: ${aligned ? `YES! Both have ${aParts} parts!` : `NO (${aParts} vs ${bParts})`}`,
      `- Pieces combined into ${stage.config.targetCombinedLabel}: ${boardState.combinedInTarget}`,
      `- Misconception comparison visible: ${boardState.showMisconceptionComparison}`,
      `- Red alignment guide wire visible: ${boardState.showAlignmentWire}`,
    ].join("\n");
  }

  if (
    stage.primitive === "BOSS_ERROR_WHITEBOARD" &&
    boardState.primitive === "BOSS_ERROR_WHITEBOARD"
  ) {
    const lines = [
      `- Boss Challenge: ${stage.config.bossName} wrote "${stage.config.flawedEquation}"`,
      `- Target Fix: "${stage.config.fixedEquation}"`,
      `- Clue/Hint Visible: ${boardState.showSliceHint}`,
    ];
    if (stage.config.pieceA) {
      lines.push(
        `- Student sliced ${stage.config.pieceA.label} into ${stage.config.pieceA.slicedCount}/${stage.config.pieceA.slicedDenominator} on screen: ${boardState.pieceSliced}`
      );
    }
    lines.push(`- Whiteboard Fixed: ${boardState.fixed}`);
    return lines.join("\n");
  }

  if (
    stage.primitive === "BUCKET_CLASSIFIER" &&
    boardState.primitive === "BUCKET_CLASSIFIER"
  ) {
    const itemById = new Map(stage.config.items.map((i) => [i.id, i]));
    const deckItems = stage.config.items
      .filter((i) => (boardState.placements[i.id] ?? "deck") === "deck")
      .map((i) => i.label);
    const lines = [
      `- ${stage.config.deckLabel}: ${
        deckItems.length > 0 ? deckItems.join(", ") : "empty"
      }`,
    ];
    for (const bucket of stage.config.buckets) {
      const inBucket = Object.entries(boardState.placements)
        .filter(([, loc]) => loc === bucket.id)
        .map(([itemId]) => itemById.get(itemId)?.label || itemId);
      lines.push(
        `- ${bucket.label}: ${inBucket.length > 0 ? inBucket.join(", ") : "empty"}`
      );
    }
    return lines.join("\n");
  }

  if (
    stage.primitive === "SEQUENCE_TRACK" &&
    boardState.primitive === "SEQUENCE_TRACK"
  ) {
    if (stage.config.layoutMode === "TIMELINE_RAIL") {
      const itemById = new Map(stage.config.items.map((i) => [i.id, i]));
      const orderedLabels = boardState.orderedIds.map(
        (id, idx) => `${idx + 1}. ${itemById.get(id)?.label || id}`
      );
      return [
        `- ${stage.config.trackLabel} (left to right): ${orderedLabels.join(" -> ")}`,
      ].join("\n");
    }
    const lines = [
      `- ${stage.config.trackLabel} (range ${stage.config.min} to ${stage.config.max}, step ${stage.config.step}):`,
    ];
    for (const pin of stage.config.pins) {
      const val = boardState.pinValues[pin.id] ?? pin.initialValue;
      lines.push(
        `  - Pin "${pin.label}" is at ${formatNumberLineValue(
          val,
          stage.config.tickFormat
        )}`
      );
    }
    return lines.join("\n");
  }

  return "- Board state unavailable";
}
