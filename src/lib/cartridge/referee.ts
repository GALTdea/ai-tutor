import { HOTSPOT_TEMPLATES } from "./hotspotTemplates";
import {
  BossWhiteboardBoardState,
  BossWhiteboardStage,
  BucketClassifierBoardState,
  BucketClassifierStage,
  FluencyRep,
  FractionBarBoardState,
  FractionBarStage,
  HotspotCanvasBoardState,
  HotspotCanvasStage,
  IntroBeatVisual,
  isPrimeNumber,
  MasteryCheck,
  NodeTreeBoardState,
  NodeTreeBuilderStage,
  PrimitiveBoardState,
  RadialPiece,
  RadialSortingStage,
  RadialTableBoardState,
  SequenceTrackBoardState,
  SequenceTrackStage,
  StageSpec,
  TrapCard,
  VisualActionType,
} from "./schema";
import type { PaperCheckpointStep } from "./trackSchema";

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
  if (
    stage.primitive === "NODE_TREE_BUILDER" &&
    boardState.primitive === "NODE_TREE_BUILDER"
  ) {
    return evaluateNodeTreeReferee(stage, boardState);
  }
  if (
    stage.primitive === "HOTSPOT_CANVAS" &&
    boardState.primitive === "HOTSPOT_CANVAS"
  ) {
    return evaluateHotspotCanvasReferee(stage, boardState);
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

// ============================================================================
// Node Tree Builder Referee (FACTOR_TREE & CONCEPT_TREE)
// ============================================================================

function getCanonicalPrimeFactors(n: number): number[] {
  const factors: number[] = [];
  let rem = n;
  let d = 2;
  while (d * d <= rem) {
    while (rem % d === 0) {
      factors.push(d);
      rem /= d;
    }
    d += d === 2 ? 1 : 2;
  }
  if (rem > 1) factors.push(rem);
  return factors;
}

export function inspectFactorTree(board: NodeTreeBoardState): {
  leaves: number[];
  allProductsValid: boolean;
  hasCompositeLeaf: boolean;
  splits: string[];
} {
  const leaves: number[] = [];
  const splits: string[] = [];
  let allProductsValid = true;
  const visited = new Set<string>();

  const walk = (nodeId: string) => {
    if (visited.has(nodeId)) {
      allProductsValid = false;
      return;
    }
    visited.add(nodeId);
    const node = board.nodes[nodeId];
    if (!node) {
      allProductsValid = false;
      return;
    }
    if (!node.children) {
      leaves.push(node.value);
      return;
    }
    const [leftId, rightId] = node.children;
    const left = board.nodes[leftId];
    const right = board.nodes[rightId];
    if (
      !left ||
      !right ||
      left.value < 2 ||
      right.value < 2 ||
      left.value * right.value !== node.value
    ) {
      allProductsValid = false;
    } else {
      splits.push(`${node.value} -> ${left.value} x ${right.value}`);
    }
    walk(leftId);
    walk(rightId);
  };

  walk(board.rootId);
  const hasCompositeLeaf = leaves.some((v) => !isPrimeNumber(v));
  return { leaves, allProductsValid, hasCompositeLeaf, splits };
}

function evaluateNodeTreeReferee(
  stage: NodeTreeBuilderStage,
  board: NodeTreeBoardState
): RefereeResult {
  let activeMisconception: MisconceptionMatch | null = null;
  let boardGoalReached = false;

  if (
    stage.config.layoutMode === "FACTOR_TREE" &&
    stage.referee.boardGoal.type === "VALID_PRIME_FACTORIZATION"
  ) {
    const { leaves, allProductsValid, hasCompositeLeaf } =
      inspectFactorTree(board);
    const hasStartedSplitting = Object.keys(board.nodes).length > 1;

    for (const trigger of stage.referee.misconceptionTriggers) {
      if (
        trigger.when.type === "COMPOSITE_LEAF_LEFT" &&
        hasStartedSplitting &&
        hasCompositeLeaf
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

    const expected = getCanonicalPrimeFactors(stage.config.rootValue);
    const sortedLeaves = [...leaves].sort((a, b) => a - b);
    boardGoalReached =
      allProductsValid &&
      !hasCompositeLeaf &&
      sortedLeaves.length === expected.length &&
      sortedLeaves.every((v, idx) => v === expected[idx]);
  } else if (
    stage.config.layoutMode === "CONCEPT_TREE" &&
    stage.referee.boardGoal.type === "TARGET_LEAF_SET"
  ) {
    const placedIds = Object.keys(board.conceptParents);
    const parentIds = new Set(Object.values(board.conceptParents));
    const leafIds = placedIds.filter((id) => !parentIds.has(id));
    const leafSet = new Set(leafIds);

    for (const trigger of stage.referee.misconceptionTriggers) {
      if (
        trigger.when.type === "CONCEPT_LEAF_MISSING" &&
        placedIds.length > 0 &&
        !leafSet.has(trigger.when.nodeId)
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

    const expected = stage.referee.boardGoal.expectedLeafIds;
    const expectedSet = new Set(expected);
    boardGoalReached =
      leafSet.size === expectedSet.size &&
      expected.every((id) => leafSet.has(id));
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
// Hotspot Canvas Referee
// ============================================================================

function evaluateHotspotCanvasReferee(
  stage: HotspotCanvasStage,
  board: HotspotCanvasBoardState
): RefereeResult {
  let activeMisconception: MisconceptionMatch | null = null;
  for (const trigger of stage.referee.misconceptionTriggers) {
    if (
      board.placements[trigger.when.anchorId] === trigger.when.labelId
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

  const matches = stage.referee.boardGoal.matches;
  const allTargetsMatched = Object.entries(matches).every(
    ([anchorId, labelId]) => board.placements[anchorId] === labelId
  );
  const noUnexpectedExtras = Object.entries(board.placements).every(
    ([anchorId, labelId]) => !labelId || matches[anchorId] === labelId
  );
  const boardGoalReached = allTargetsMatched && noUnexpectedExtras;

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
    } else if (!stage.config.pieceB) {
      lines.push(
        `[Screen Visuals: Text/equation whiteboard only. No fraction bars or pie slices are displayed on this board—refer only to the text and equations shown.]`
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
    lines.push(
      `[Screen Visuals: Text-only category cards. No shaded bars, grids, or pie slices are displayed on this board—refer only to the numbers and labels printed on the cards.]`
    );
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

  if (
    stage.primitive === "NODE_TREE_BUILDER" &&
    boardState.primitive === "NODE_TREE_BUILDER"
  ) {
    if (stage.config.layoutMode === "FACTOR_TREE") {
      const { leaves, splits } = inspectFactorTree(boardState);
      return [
        `- ${stage.config.treeLabel} (root = ${stage.config.rootValue})`,
        `- Current splits: ${splits.length > 0 ? splits.join("; ") : "none yet (only root node)"}`,
        `- Current bottom leaves: ${leaves.join(", ")}`,
        `[Screen Visuals: Branching number factor tree. Refer to the node numbers and bottom leaves shown.]`,
      ].join("\n");
    }

    const conceptConfig = stage.config;
    const nodeById = new Map(conceptConfig.availableNodes.map((n) => [n.id, n]));
    const placed = Object.entries(boardState.conceptParents).map(
      ([childId, parentId]) => {
        const childLabel = nodeById.get(childId)?.label || childId;
        const parentLabel =
          parentId === "root"
            ? conceptConfig.rootLabel
            : nodeById.get(parentId)?.label || parentId;
        return `${parentLabel} -> ${childLabel}`;
      }
    );
    return [
      `- ${conceptConfig.treeLabel} (root = "${conceptConfig.rootLabel}")`,
      `- Attached branches: ${placed.length > 0 ? placed.join("; ") : "none yet"}`,
      `[Screen Visuals: Concept branching tree with labeled cards. Refer only to the node labels and branches shown.]`,
    ].join("\n");
  }

  if (
    stage.primitive === "HOTSPOT_CANVAS" &&
    boardState.primitive === "HOTSPOT_CANVAS"
  ) {
    const template = HOTSPOT_TEMPLATES[stage.config.templateId];
    const labelById = new Map(stage.config.labels.map((l) => [l.id, l.text]));
    const activeAnchors = Array.from(
      new Set([
        ...Object.keys(stage.referee.boardGoal.matches),
        ...(stage.config.extraAnchorIds ?? []),
      ])
    );
    const lines = [
      `- ${stage.config.canvasLabel} (template: ${template.title}):`,
    ];
    for (const anchorId of activeAnchors) {
      const anchor = template.anchors[anchorId];
      const placedLabelId = boardState.placements[anchorId];
      const placedText = placedLabelId
        ? labelById.get(placedLabelId) || placedLabelId
        : "empty";
      lines.push(
        `  - Pin "${anchor?.description || anchorId}": ${placedText}`
      );
    }
    lines.push(
      `[Screen Visuals: Interactive vector diagram with drop pins and label chips. No pre-printed text labels appear on the diagram itself.]`
    );
    return lines.join("\n");
  }

  return "- Board state unavailable";
}

// ============================================================================
// Key 2 Deterministic Mastery Evaluator (MULTIPLE_CHOICE & SHORT_INPUT)
// ============================================================================

export interface Key2EvaluationResult {
  handled: boolean;
  passed: boolean;
  speech: string;
  visualAction: VisualActionType;
  coachNote: string;
  celebrate?: boolean;
  advanceStage?: boolean;
  triggeredTrapId?: string;
}

function normalizeShortAnswer(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s*\/\s*/g, "/")
    .replace(/\s+/g, " ");
}

/**
 * Parses decimals ("1", "0.75", "-1.5"), fractions ("4/4", "-1 / 2"),
 * or mixed numbers ("1 1/4") safely without eval().
 */
export function parseNumericFractionOrDecimal(raw: string): number | null {
  const cleaned = normalizeShortAnswer(raw);
  if (!cleaned) return null;

  // Mixed number: e.g. "1 1/4" or "-1 1/4"
  const mixedMatch = cleaned.match(/^([+-]?\d+)\s+(\d+)\/(\d+)$/);
  if (mixedMatch) {
    const whole = Number(mixedMatch[1]);
    const num = Number(mixedMatch[2]);
    const den = Number(mixedMatch[3]);
    if (den === 0 || Number.isNaN(whole) || Number.isNaN(num) || Number.isNaN(den)) {
      return null;
    }
    const sign = whole < 0 || mixedMatch[1].startsWith("-") ? -1 : 1;
    return sign * (Math.abs(whole) + num / den);
  }

  // Simple fraction: e.g. "4/4", "-3/4"
  const fracMatch = cleaned.match(/^([+-]?\d+(?:\.\d+)?)\/([+-]?\d+(?:\.\d+)?)$/);
  if (fracMatch) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    if (den === 0 || !Number.isFinite(num) || !Number.isFinite(den)) {
      return null;
    }
    return num / den;
  }

  // Plain decimal / integer
  if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(cleaned)) {
    const val = Number(cleaned);
    return Number.isFinite(val) ? val : null;
  }

  return null;
}

interface MasteryCheckCoreParams {
  check: MasteryCheck;
  trapCards: TrapCard[];
  celebrationSpeech: string;
  celebrationVisualAction: VisualActionType;
  celebrationCoachNote: string;
  celebrate: boolean;
  advanceStage: boolean;
  shortMissFallback: string;
}

function evaluateMasteryCheckCore(
  params: MasteryCheckCoreParams,
  input: { optionId?: string; text?: string },
  missCount: number = 0
): Key2EvaluationResult {
  const { check, trapCards } = params;

  if (check.type === "OPEN_SOCRATIC") {
    return {
      handled: false,
      passed: false,
      speech: "",
      visualAction: "NONE",
      coachNote: "",
    };
  }

  if (check.type === "MULTIPLE_CHOICE") {
    const byId = input.optionId
      ? check.options.find((o) => o.id === input.optionId)
      : undefined;
    const normalizedText = input.text ? normalizeShortAnswer(input.text) : "";
    const byLabel =
      !byId && normalizedText
        ? check.options.find(
            (o) => normalizeShortAnswer(o.label) === normalizedText
          )
        : undefined;
    const chosen = byId ?? byLabel;

    if (!input.optionId && !chosen) {
      return {
        handled: false,
        passed: false,
        speech: "",
        visualAction: "NONE",
        coachNote: "",
      };
    }

    if (chosen?.isCorrect) {
      return {
        handled: true,
        passed: true,
        speech: params.celebrationSpeech,
        visualAction: params.celebrationVisualAction,
        coachNote: params.celebrationCoachNote,
        celebrate: params.celebrate,
        advanceStage: params.advanceStage,
      };
    }

    const matchedTrap =
      (chosen?.trapId
        ? trapCards.find((t) => t.id === chosen.trapId)
        : undefined) ?? trapCards[0];

    return {
      handled: true,
      passed: false,
      speech:
        matchedTrap?.teacherMove ??
        "Not quite! Take another look and try a different choice.",
      visualAction: matchedTrap?.visualAction ?? "NONE",
      coachNote: matchedTrap ? "Diagnostic Trap Hint" : "Try Another Choice",
      triggeredTrapId: matchedTrap?.id ?? chosen?.trapId,
    };
  }

  const rawText = (input.text ?? "").trim();
  const normalized = normalizeShortAnswer(rawText);
  if (!normalized) {
    return {
      handled: false,
      passed: false,
      speech: "",
      visualAction: "NONE",
      coachNote: "",
    };
  }

  const matchesAccepted = check.acceptedValues.some(
    (v) => normalizeShortAnswer(v) === normalized
  );
  const parsedNumeric = parseNumericFractionOrDecimal(rawText);
  const matchesNumeric =
    check.numericEquivalent !== undefined &&
    parsedNumeric !== null &&
    Math.abs(parsedNumeric - check.numericEquivalent) <= LINE_TOLERANCE;

  if (matchesAccepted || matchesNumeric) {
    return {
      handled: true,
      passed: true,
      speech: params.celebrationSpeech,
      visualAction: params.celebrationVisualAction,
      coachNote: params.celebrationCoachNote,
      celebrate: params.celebrate,
      advanceStage: params.advanceStage,
    };
  }

  const wordCount = normalized.split(/\s+/).filter(Boolean).length;
  const looksLikeQuestionOrThought = rawText.includes("?") || wordCount > 3;
  if (
    check.escalateToLLMOnMiss &&
    (looksLikeQuestionOrThought || missCount >= 1)
  ) {
    return {
      handled: false,
      passed: false,
      speech: "",
      visualAction: "NONE",
      coachNote: "",
    };
  }

  const fallbackTrap =
    trapCards.length > 0
      ? trapCards[missCount % trapCards.length]
      : undefined;

  return {
    handled: true,
    passed: false,
    speech: fallbackTrap?.teacherMove ?? params.shortMissFallback,
    visualAction: fallbackTrap?.visualAction ?? "NONE",
    coachNote: fallbackTrap ? "Diagnostic Hint" : "Try Again",
    triggeredTrapId: fallbackTrap?.id,
  };
}

/**
 * Evaluates Key 2 student responses deterministically when the active stage
 * uses MULTIPLE_CHOICE or SHORT_INPUT.
 */
export function evaluateKey2Deterministic(
  stage: StageSpec,
  input: { optionId?: string; text?: string },
  missCount: number = 0
): Key2EvaluationResult {
  const { playbook } = stage;
  return evaluateMasteryCheckCore(
    {
      check: playbook.masteryCheck,
      trapCards: playbook.trapCards,
      celebrationSpeech: playbook.masteryCelebrationSpeech,
      celebrationVisualAction: playbook.masteryVisualAction,
      celebrationCoachNote: playbook.masteryCoachNote,
      celebrate: playbook.masteryCelebrate,
      advanceStage: playbook.masteryAdvanceStage,
      shortMissFallback:
        "Not quite! Double-check the numbers on your board and try once more.",
    },
    input,
    missCount
  );
}

export function fluencyRepToMasteryCheck(rep: FluencyRep): MasteryCheck {
  if (rep.type === "MULTIPLE_CHOICE") {
    return {
      type: "MULTIPLE_CHOICE",
      question: rep.prompt,
      options: rep.options,
    };
  }
  return {
    type: "SHORT_INPUT",
    question: rep.prompt,
    placeholder: rep.placeholder,
    acceptedValues: rep.acceptedValues,
    numericEquivalent: rep.numericEquivalent,
    escalateToLLMOnMiss: false,
  };
}

export interface FluencyRepEvaluationResult extends Key2EvaluationResult {
  nextRepIndex?: number;
  finishedFluencyBurst?: boolean;
}

/**
 * Evaluates a single quick-check fluency rep inside StagePlaybook.fluencyReps[].
 * Steps sequentially through 1..4 reps and then either completes Key 2
 * (when masteryCheck is OPEN_SOCRATIC) or hands off to deterministic masteryCheck.
 */
export function evaluateFluencyRepDeterministic(
  stage: StageSpec,
  repIndex: number,
  input: { optionId?: string; text?: string },
  missCount: number = 0
): FluencyRepEvaluationResult {
  const reps = stage.playbook.fluencyReps;
  if (!reps || repIndex < 0 || repIndex >= reps.length) {
    return {
      handled: false,
      passed: false,
      speech: "",
      visualAction: "NONE",
      coachNote: "",
    };
  }

  const rep = reps[repIndex];
  const hasMoreReps = repIndex + 1 < reps.length;
  const { playbook } = stage;

  let celebrationSpeech = playbook.masteryCelebrationSpeech;
  let celebrationVisualAction = playbook.masteryVisualAction;
  let celebrationCoachNote = playbook.masteryCoachNote;
  let celebrate = playbook.masteryCelebrate;
  let advanceStage = playbook.masteryAdvanceStage;

  if (hasMoreReps) {
    const nextRep = reps[repIndex + 1];
    celebrationSpeech = `${rep.successSpeech ?? "Nice!"} ${nextRep.prompt}`;
    celebrationVisualAction = "NONE";
    celebrationCoachNote = `Quick Check ${repIndex + 2} of ${reps.length}`;
    celebrate = false;
    advanceStage = false;
  } else if (playbook.masteryCheck.type !== "OPEN_SOCRATIC") {
    celebrationSpeech = `${rep.successSpeech ?? "Great fluency!"} ${playbook.onBoardSolvedSpeech}`;
    celebrationVisualAction = playbook.onBoardSolvedVisualAction;
    celebrationCoachNote = playbook.onBoardSolvedCoachNote || "Final Mastery Check";
    celebrate = false;
    advanceStage = false;
  }

  const res = evaluateMasteryCheckCore(
    {
      check: fluencyRepToMasteryCheck(rep),
      trapCards: playbook.trapCards,
      celebrationSpeech,
      celebrationVisualAction,
      celebrationCoachNote,
      celebrate,
      advanceStage,
      shortMissFallback:
        "Close! Take one more quick look and try that number again.",
    },
    input,
    missCount
  );

  if (!res.handled || !res.passed) {
    return res;
  }

  return {
    ...res,
    nextRepIndex: hasMoreReps ? repIndex + 1 : undefined,
    finishedFluencyBurst: !hasMoreReps,
  };
}

/**
 * Evaluates deterministic MULTIPLE_CHOICE / SHORT_INPUT debrief answers
 * on a Track PAPER_CHECKPOINT step.
 */
export function evaluatePaperCheckpointDeterministic(
  step: PaperCheckpointStep,
  input: { optionId?: string; text?: string },
  missCount: number = 0
): Key2EvaluationResult {
  return evaluateMasteryCheckCore(
    {
      check: step.masteryCheck,
      trapCards: step.trapCards,
      celebrationSpeech: step.masteryCelebrationSpeech,
      celebrationVisualAction: "ADVANCE_STAGE",
      celebrationCoachNote: "Paper Checkpoint Mastered!",
      celebrate: true,
      advanceStage: true,
      shortMissFallback:
        "Check your pencil work on paper again and give it another try!",
    },
    input,
    missCount
  );
}

/**
 * Deterministic evaluator for optional Stage 0 HUMAN_VIDEO comprehension checks.
 */
export function evaluateComprehensionCheck(
  check: MasteryCheck,
  input: { optionId?: string; text?: string }
): { handled: boolean; passed: boolean; speech: string; coachNote: string } {
  if (check.type === "OPEN_SOCRATIC") {
    return { handled: false, passed: false, speech: "", coachNote: "" };
  }

  if (check.type === "MULTIPLE_CHOICE") {
    const byId = input.optionId
      ? check.options.find((o) => o.id === input.optionId)
      : undefined;
    const normalizedText = input.text ? normalizeShortAnswer(input.text) : "";
    const chosen =
      byId ??
      (normalizedText
        ? check.options.find(
            (o) => normalizeShortAnswer(o.label) === normalizedText
          )
        : undefined);

    if (!input.optionId && !chosen) {
      return { handled: false, passed: false, speech: "", coachNote: "" };
    }

    if (chosen?.isCorrect) {
      return {
        handled: true,
        passed: true,
        speech: "Spot on! You caught the big idea—click Start Practice whenever you're ready!",
        coachNote: "Quick Check Passed!",
      };
    }

    return {
      handled: true,
      passed: false,
      speech: "Not quite that one—re-check the video takeaways or try another choice!",
      coachNote: "Try Another Choice",
    };
  }

  // SHORT_INPUT
  const rawText = (input.text ?? "").trim();
  const normalized = normalizeShortAnswer(rawText);
  if (!normalized || rawText.includes("?") || normalized.split(/\s+/).length > 3) {
    return { handled: false, passed: false, speech: "", coachNote: "" };
  }

  const matchesAccepted = check.acceptedValues.some(
    (v) => normalizeShortAnswer(v) === normalized
  );
  const parsedNumeric = parseNumericFractionOrDecimal(rawText);
  const matchesNumeric =
    check.numericEquivalent !== undefined &&
    parsedNumeric !== null &&
    Math.abs(parsedNumeric - check.numericEquivalent) <= LINE_TOLERANCE;

  if (matchesAccepted || matchesNumeric) {
    return {
      handled: true,
      passed: true,
      speech: "Nice job! You've got the main idea—click Start Practice whenever you're ready!",
      coachNote: "Quick Check Passed!",
    };
  }

  return {
    handled: !check.escalateToLLMOnMiss,
    passed: false,
    speech: "Hmm, check the video example again—or ask me a question if you want a hint!",
    coachNote: "Try Again",
  };
}

/**
 * Summarizes an AI_STORYBOARD beat's visual template into plain English so
 * Coach Mia can answer Stage 0 questions with exact visual grounding.
 */
export function serializeIntroBeatVisual(visual: IntroBeatVisual): string {
  switch (visual.type) {
    case "CONCEPT_CALLOUT":
      return `Concept card "${visual.heroText}" with callouts: ${visual.callouts
        .map((c) => `${c.title} (${c.detail})`)
        .join("; ")}.`;
    case "COMPARE_CARDS":
      return `Comparison (${visual.variant}): "${visual.left.title}: ${visual.left.heroValue}" vs "${visual.right.title}: ${visual.right.heroValue}"${
        visual.takeaway ? `. Takeaway: ${visual.takeaway}` : ""
      }.`;
    case "FRACTION_SLICE_DEMO":
      return `Fraction ${visual.shape} demo showing ${visual.models
        .map((m) => `${m.label} (${m.numerator}/${m.denominator})`)
        .join(", ")}${visual.equalityNote ? `. Note: ${visual.equalityNote}` : ""}.`;
    case "TREE_SPLIT_DEMO":
      return `${visual.mode} starting from "${visual.rootLabel}" with nodes: ${visual.nodes
        .map((n) => n.label)
        .join(", ")}.`;
    case "NUMBER_LINE_DEMO":
      return `Number line from ${visual.min} to ${visual.max} (step ${visual.step}), markers: ${visual.markers
        .map((m) => `${m.label} at ${m.value}`)
        .join(", ")}.`;
    case "COORDINATE_WALK":
      return `Coordinate grid (0..${visual.maxGrid}) walking ${visual.point.x} across X then ${visual.point.y} up Y to ${visual.point.label}.`;
    case "TIMELINE_STEP_DEMO":
      return `Step sequence: ${visual.steps
        .map((s) => `${s.badge}: ${s.title} (${s.detail})`)
        .join(" -> ")}.`;
    case "DIAGRAM_SPOTLIGHT":
      return `Diagram "${visual.templateId}" spotlighting: ${visual.spotlights
        .map((s) => `${s.label}${s.detail ? ` (${s.detail})` : ""}`)
        .join("; ")}.`;
  }
}
