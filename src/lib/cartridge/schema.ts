import { z } from "zod";

/**
 * Visual actions that the Host Console / Tier-1 Primitives can execute
 * in response to a tutor turn or deterministic referee event.
 */
export const VisualActionTypeSchema = z.enum([
  "NONE",
  "SHOW_TWO_SIXTHS_COMPARISON",
  "HIGHLIGHT_SLICE_TOOL",
  "SLICE_BAR_A_TO_FOURTHS",
  "COMBINE_INTO_TARGET",
  "SHOW_RED_GUIDE_WIRE",
  "ALIGN_BOWLS_TO_SIXTHS",
  "COMBINE_BOWLS",
  "SHOW_MATH_BOT_KNIFE_HINT",
  "FIX_MATH_BOT_WHITEBOARD",
  "ADVANCE_STAGE",
]);

export type VisualActionType = z.infer<typeof VisualActionTypeSchema>;

/**
 * Theme tokens allow creators and AI to customize story, icons, colors,
 * and labels while keeping each primitive's math geometry intact.
 */
export const ThemeTokensSchema = z.object({
  badgeEmoji: z.string().min(1),
  badgeLabel: z.string().min(1),
  accentColor: z.enum(["amber", "indigo", "emerald", "rose", "violet", "sky"]),
  itemSingular: z.string().min(1),
  itemPlural: z.string().min(1),
  visualVariant: z.string().min(1).optional(),
});

export type ThemeTokens = z.infer<typeof ThemeTokensSchema>;

export const CartridgeManifestSchema = z.object({
  id: z.string().min(1),
  version: z.string().min(1).default("2.0.0"),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  author: z.string().min(1),
  gradeLevel: z.string().min(1),
  subject: z.string().min(1),
  chapter: z.string().min(1).optional(),
  order: z.number().int().min(1).optional(),
  skills: z.array(z.string().min(1)).optional(),
  description: z.string().min(1),
  icon: z.string().min(1),
  forkedFrom: z.string().nullable().optional(),
});

export type CartridgeManifest = z.infer<typeof CartridgeManifestSchema>;

export const TutorPersonaSchema = z.object({
  name: z.string().min(1),
  voice: z.string().min(1).default("coral"),
  language: z.string().min(1).default("en-US"),
  systemInstructions: z.string().min(1),
});

export type TutorPersona = z.infer<typeof TutorPersonaSchema>;

// ============================================================================
// Director's Playbook & Vibe Metadata (schemaVersion 2.0)
// ============================================================================

export const VibeSpecSchema = z.object({
  themeAnchor: z
    .string()
    .min(1)
    .default("Exploring visual math concepts together"),
  hintPatience: z.enum(["high", "balanced", "proactive"]).default("high"),
  explanationLength: z.enum(["bite_sized", "standard"]).default("bite_sized"),
  celebrationStyle: z
    .enum(["warm_understated", "high_energy"])
    .default("warm_understated"),
});

export type VibeSpec = z.infer<typeof VibeSpecSchema>;

export const TrapCardSchema = z.object({
  id: z.string().min(1).optional(),
  trap: z.string().min(1),
  teacherMove: z.string().min(1),
  visualAction: VisualActionTypeSchema.default("NONE"),
});

export type TrapCard = z.infer<typeof TrapCardSchema>;

export const StagePlaybookSchema = z.object({
  initialSpeech: z.string().min(1),
  coachNote: z.string().min(1).default("Socratic Coaching"),
  /** Bucket 1: How to introduce and frame the concept via metaphor */
  hookAndAnalogy: z.string().min(1),
  /** Bucket 2: Tone and pacing guidance for this stage */
  toneAndPacing: z.string().min(1).default("Warm, curious, and unhurried."),
  /** Bucket 3: Hard pedagogical boundaries ("Never Do This" list) */
  neverDoList: z.array(z.string().min(1)).default([]),
  /** Socratic prompt spoken when Key 1 (Board Goal) is achieved */
  onBoardSolvedSpeech: z.string().min(1),
  onBoardSolvedVisualAction: VisualActionTypeSchema.default("NONE"),
  onBoardSolvedCoachNote: z.string().optional(),
  /** Bucket 4: What true conceptual understanding sounds like */
  masteryVibe: z.string().min(1),
  masteryCelebrationSpeech: z.string().min(1),
  masteryVisualAction: VisualActionTypeSchema.default("ADVANCE_STAGE"),
  masteryAdvanceStage: z.boolean().default(true),
  masteryCelebrate: z.boolean().default(true),
  masteryCoachNote: z.string().min(1).default("Stage Mastered!"),
  /** Plain-English misconceptions & Socratic moves */
  trapCards: z.array(TrapCardSchema).default([]),
  /** Optional lightweight offline keywords for No-API-Key fallback */
  expectedKeywords: z.array(z.string().min(1)).optional(),
});

export type StagePlaybook = z.infer<typeof StagePlaybookSchema>;

// ============================================================================
// Legacy 1.0 Pedagogy Schema (Normalized automatically to 2.0 on parse)
// ============================================================================

export const SubMilestoneSchema = z.object({
  id: z.string().min(1),
  triggerType: z.enum(["BOARD_PROGRESS", "STUDENT_KEYWORDS"]),
  keywords: z.array(z.string()).optional(),
  exactMatches: z.array(z.string()).optional(),
  barSubdivisionMatch: z
    .object({
      barA: z.number().int().min(1).optional(),
      barB: z.number().int().min(1).optional(),
      alignedTotalParts: z.number().int().min(2).optional(),
      combined: z.boolean().optional(),
    })
    .optional(),
  speech: z.string().min(1),
  visualAction: VisualActionTypeSchema.default("NONE"),
  coachNote: z.string().min(1),
});

export type SubMilestone = z.infer<typeof SubMilestoneSchema>;

export const LegacyPedagogySpecSchema = z.object({
  initialSpeech: z.string().min(1),
  coachNote: z.string().min(1),
  onBoardSolvedSpeech: z.string().min(1),
  onBoardSolvedVisualAction: VisualActionTypeSchema.default("NONE"),
  onBoardSolvedCoachNote: z.string().optional(),
  boardIncompleteSpeech: z.string().min(1),
  boardIncompleteVisualAction: VisualActionTypeSchema.default("NONE"),
  verbalNudgeSpeech: z.string().min(1),
  verbalNudgeVisualAction: VisualActionTypeSchema.default("NONE"),
  verbalNudgeCoachNote: z.string().optional(),
  masteryCelebrationSpeech: z.string().min(1),
  masteryVisualAction: VisualActionTypeSchema.default("ADVANCE_STAGE"),
  masteryAdvanceStage: z.boolean().default(true),
  masteryCelebrate: z.boolean().default(true),
  masteryCoachNote: z.string().min(1),
  expectedKeywords: z.array(z.string().min(1)).optional(),
  subMilestones: z.array(SubMilestoneSchema).optional(),
  llmRubric: z.string().min(1),
});

// ============================================================================
// Primitive 1: RADIAL_SORTING_TABLE
// ============================================================================

export const RadialPieceSchema = z.object({
  id: z.string().min(1),
  denominator: z.number().int().min(2).max(24),
  location: z.string().min(1),
});

export type RadialPiece = z.infer<typeof RadialPieceSchema>;

export const RadialContainerConfigSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  subtitle: z.string().optional(),
  icon: z.string().optional(),
  acceptedDenominator: z.number().int().min(2).max(24).optional(),
  targetValue: z.number().positive().optional(),
});

export type RadialContainerConfig = z.infer<typeof RadialContainerConfigSchema>;

export const RadialMisconceptionTriggerSchema = z.object({
  id: z.string().min(1),
  when: z.discriminatedUnion("type", [
    z.object({
      type: z.literal("CONTAINER_HAS_DENOMINATOR"),
      containerIds: z.array(z.string().min(1)).min(1),
      denominator: z.number().int().min(2).max(24),
    }),
    z.object({
      type: z.literal("CONTAINER_SUM_EXCEEDS"),
      containerId: z.string().min(1),
      maxValue: z.number().positive(),
    }),
  ]),
  fallbackSpeech: z.string().min(1),
  coachNote: z.string().min(1),
  visualAction: VisualActionTypeSchema.default("NONE"),
});

export const RadialBoardGoalSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("EXACT_CONTAINER_COUNTS"),
    counts: z.record(z.string(), z.record(z.string(), z.number().int().min(0))),
  }),
  z.object({
    type: z.literal("EQUAL_CONTAINER_SUMS"),
    containerIds: z.array(z.string().min(1)).min(2),
    requireCenterEmpty: z.boolean().default(true),
    asymmetricBonus: z
      .object({
        promptSpeech: z.string().min(1),
        asymmetricSolvedSpeech: z.string().min(1),
        coachNote: z.string().min(1),
        asymmetricCoachNote: z.string().min(1),
      })
      .optional(),
  }),
  z.object({
    type: z.literal("TARGET_CONTAINER_SUM"),
    containerId: z.string().min(1),
    targetValue: z.number().positive(),
    singleDenomNudge: z
      .object({
        denominator: z.number().int().min(2).max(24),
        promptSpeech: z.string().min(1),
        coachNote: z.string().min(1),
      })
      .optional(),
  }),
]);

export const RadialSortingStageSchema = z.object({
  id: z.string().min(1),
  stageNumber: z.number().int().min(1),
  tabLabel: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  primitive: z.literal("RADIAL_SORTING_TABLE"),
  theme: ThemeTokensSchema,
  config: z.object({
    tableLabel: z.string().min(1).default("Cutting Board"),
    containers: z.array(RadialContainerConfigSchema).min(1).max(4),
    initialPieces: z.array(RadialPieceSchema).min(1),
  }),
  referee: z.object({
    requiresBoardGoal: z.boolean().default(true),
    misconceptionTriggers: z.array(RadialMisconceptionTriggerSchema).default([]),
    boardGoal: RadialBoardGoalSchema,
    strikeScaffoldAction: VisualActionTypeSchema.default("NONE"),
  }),
  playbook: StagePlaybookSchema,
});

export type RadialSortingStage = z.infer<typeof RadialSortingStageSchema>;

// ============================================================================
// Primitive 2: FRACTION_BAR_SLICER
// ============================================================================

export const BarDefinitionSchema = z.object({
  label: z.string().min(1),
  icon: z.string().optional(),
  baseDenominator: z.number().int().min(2).max(12),
  color: z.enum(["blue", "orange", "green", "purple", "rose"]),
  maxSubdivisions: z.number().int().min(1).max(8).default(4),
  unitLabel: z.string().optional(),
});

export const BarMisconceptionTriggerSchema = z.object({
  id: z.string().min(1),
  when: z.discriminatedUnion("type", [
    z.object({
      type: z.literal("STUDENT_KEYWORDS"),
      keywords: z.array(z.string().min(1)).min(1),
    }),
    z.object({
      type: z.literal("BARS_MISMATCHED_ON_ACTION"),
    }),
  ]),
  fallbackSpeech: z.string().min(1),
  coachNote: z.string().min(1),
  visualAction: VisualActionTypeSchema.default("NONE"),
});

export const BarBoardGoalSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("CONCEPTUAL_CHECK_ONLY"),
  }),
  z.object({
    type: z.literal("BARS_ALIGNED"),
    targetCommonDenominator: z.number().int().min(2).max(24),
    requireCombined: z.boolean().default(false),
  }),
]);

export const FractionBarStageSchema = z.object({
  id: z.string().min(1),
  stageNumber: z.number().int().min(1),
  tabLabel: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  primitive: z.literal("FRACTION_BAR_SLICER"),
  theme: ThemeTokensSchema,
  config: z.object({
    mode: z.enum(["SINGLE_BAR_MATCH", "DUAL_BAR_ALIGN"]),
    barA: BarDefinitionSchema,
    barB: BarDefinitionSchema,
    targetCombinedLabel: z.string().min(1),
    misconceptionComparisonFraction: z.string().optional(),
  }),
  referee: z.object({
    requiresBoardGoal: z.boolean().default(true),
    misconceptionTriggers: z.array(BarMisconceptionTriggerSchema).default([]),
    boardGoal: BarBoardGoalSchema,
    strikeScaffoldAction: VisualActionTypeSchema.default("NONE"),
  }),
  playbook: StagePlaybookSchema,
});

export type FractionBarStage = z.infer<typeof FractionBarStageSchema>;

// ============================================================================
// Primitive 3: BOSS_ERROR_WHITEBOARD
// ============================================================================

export const BossWhiteboardStageSchema = z.object({
  id: z.string().min(1),
  stageNumber: z.number().int().min(1),
  tabLabel: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  primitive: z.literal("BOSS_ERROR_WHITEBOARD"),
  theme: ThemeTokensSchema,
  config: z.object({
    bossName: z.string().min(1).default("Math Bot"),
    bossEmoji: z.string().min(1).default("🤖"),
    flawedEquation: z.string().min(1),
    fixedEquation: z.string().min(1),
    pieceA: z.object({
      label: z.string().min(1),
      denominator: z.number().int().min(2).max(12),
      slicedDenominator: z.number().int().min(2).max(24),
      slicedCount: z.number().int().min(1).max(12),
      color: z.enum(["blue", "orange", "green", "purple", "rose"]).default("purple"),
    }),
    pieceB: z.object({
      label: z.string().min(1),
      denominator: z.number().int().min(2).max(12),
      color: z.enum(["blue", "orange", "green", "purple", "rose"]).default("orange"),
    }),
  }),
  referee: z.object({
    requiresBoardGoal: z.boolean().default(false),
    misconceptionTriggers: z.array(z.never()).default([]),
    boardGoal: z.object({
      type: z.literal("ERROR_WHITEBOARD_FIXED"),
      requirePieceSliced: z.boolean().default(false),
    }),
    strikeScaffoldAction: VisualActionTypeSchema.default("SHOW_MATH_BOT_KNIFE_HINT"),
  }),
  playbook: StagePlaybookSchema,
});

export type BossWhiteboardStage = z.infer<typeof BossWhiteboardStageSchema>;

// ============================================================================
// Unified Stage & Cartridge Schemas
// ============================================================================

export const StageSpecSchema = z.discriminatedUnion("primitive", [
  RadialSortingStageSchema,
  FractionBarStageSchema,
  BossWhiteboardStageSchema,
]);

export type StageSpec = z.infer<typeof StageSpecSchema>;

export const TutorCartridgeSchema = z.object({
  schemaVersion: z.literal("2.0"),
  manifest: CartridgeManifestSchema,
  tutorPersona: TutorPersonaSchema,
  vibe: VibeSpecSchema,
  stages: z.array(StageSpecSchema).min(1),
});

export type TutorCartridge = z.infer<typeof TutorCartridgeSchema>;

// ============================================================================
// Runtime Board States per Primitive
// ============================================================================

export interface RadialTableBoardState {
  primitive: "RADIAL_SORTING_TABLE";
  pieces: RadialPiece[];
  selectedPieceId: string | null;
}

export interface FractionBarBoardState {
  primitive: "FRACTION_BAR_SLICER";
  barASubdivisions: number;
  barBSubdivisions: number;
  combinedInTarget: boolean;
  showMisconceptionComparison: boolean;
  showAlignmentWire: boolean;
}

export interface BossWhiteboardBoardState {
  primitive: "BOSS_ERROR_WHITEBOARD";
  pieceSliced: boolean;
  showSliceHint: boolean;
  fixed: boolean;
}

export type PrimitiveBoardState =
  | RadialTableBoardState
  | FractionBarBoardState
  | BossWhiteboardBoardState;

export type CircuitBreakerEvent =
  | "NONE"
  | "BOARD_SOLVED"
  | "EXPLICIT_CHECK"
  | "THREE_STRIKES"
  | "STALL_TIMER";

export interface TutorTurnResponse {
  speech: string;
  stage: number;
  visualAction: VisualActionType;
  celebrate?: boolean;
  coachNote?: string;
}

/**
 * Normalizes legacy schemaVersion "1.0" cartridges (which used `pedagogy`)
 * into schemaVersion "2.0" Director's Playbook format so older .tutor.json files
 * remain 100% compatible without breaking.
 */
function normalizeRawCartridge(raw: unknown): unknown {
  if (!raw || typeof raw !== "object") return raw;
  const obj = raw as Record<string, unknown>;
  const stagesRaw = Array.isArray(obj.stages) ? obj.stages : [];
  const manifestObj =
    obj.manifest && typeof obj.manifest === "object"
      ? (obj.manifest as Record<string, unknown>)
      : {};

  const normalizedStages = stagesRaw.map((stageItem) => {
    if (!stageItem || typeof stageItem !== "object") return stageItem;
    const stageObj = stageItem as Record<string, unknown>;
    if (stageObj.playbook) return stageObj;

    const legacy = stageObj.pedagogy as Record<string, unknown> | undefined;
    if (!legacy || typeof legacy !== "object") return stageObj;

    const triggers = Array.isArray(
      (stageObj.referee as Record<string, unknown> | undefined)
        ?.misconceptionTriggers
    )
      ? ((stageObj.referee as Record<string, unknown>)
          .misconceptionTriggers as Array<Record<string, unknown>>)
      : [];

    const trapCards = triggers.map((t) => ({
      id: typeof t.id === "string" ? t.id : undefined,
      trap:
        typeof t.coachNote === "string"
          ? t.coachNote
          : "Student triggers a common misconception on the board.",
      teacherMove:
        typeof t.fallbackSpeech === "string"
          ? t.fallbackSpeech
          : "Ask a gentle question to help her notice the mismatch.",
      visualAction:
        typeof t.visualAction === "string" ? t.visualAction : "NONE",
    }));

    return {
      ...stageObj,
      playbook: {
        initialSpeech: legacy.initialSpeech,
        coachNote: legacy.coachNote ?? "Socratic Coaching",
        hookAndAnalogy:
          typeof legacy.boardIncompleteSpeech === "string"
            ? legacy.boardIncompleteSpeech
            : typeof legacy.initialSpeech === "string"
            ? legacy.initialSpeech
            : "Guide the student visually.",
        toneAndPacing: "Warm, curious, and unhurried.",
        neverDoList: [],
        onBoardSolvedSpeech: legacy.onBoardSolvedSpeech,
        onBoardSolvedVisualAction: legacy.onBoardSolvedVisualAction ?? "NONE",
        onBoardSolvedCoachNote: legacy.onBoardSolvedCoachNote,
        masteryVibe:
          typeof legacy.llmRubric === "string"
            ? legacy.llmRubric
            : "Student explains the concept in her own words.",
        masteryCelebrationSpeech: legacy.masteryCelebrationSpeech,
        masteryVisualAction: legacy.masteryVisualAction ?? "ADVANCE_STAGE",
        masteryAdvanceStage: legacy.masteryAdvanceStage ?? true,
        masteryCelebrate: legacy.masteryCelebrate ?? true,
        masteryCoachNote: legacy.masteryCoachNote ?? "Stage Mastered!",
        trapCards,
        expectedKeywords: Array.isArray(legacy.expectedKeywords)
          ? legacy.expectedKeywords
          : undefined,
      },
    };
  });

  return {
    ...obj,
    schemaVersion: "2.0",
    vibe: obj.vibe ?? {
      themeAnchor:
        typeof manifestObj.subtitle === "string"
          ? manifestObj.subtitle
          : "Exploring math visually",
      hintPatience: "high",
      explanationLength: "bite_sized",
      celebrationStyle: "warm_understated",
    },
    stages: normalizedStages,
  };
}

const MATH_EPSILON = 1e-5;

function canSubsetSum(values: number[], target: number): boolean {
  const sorted = [...values].sort((a, b) => b - a);
  const dfs = (idx: number, remaining: number): boolean => {
    if (Math.abs(remaining) < MATH_EPSILON) return true;
    if (remaining < -MATH_EPSILON || idx >= sorted.length) return false;
    if (dfs(idx + 1, remaining - sorted[idx])) return true;
    return dfs(idx + 1, remaining);
  };
  return dfs(0, target);
}

function canPartitionEqual(values: number[], numBuckets: number): boolean {
  if (numBuckets < 2 || values.length < numBuckets) return false;
  const total = values.reduce((s, v) => s + v, 0);
  if (total <= MATH_EPSILON) return false;
  const target = total / numBuckets;
  if (values.some((v) => v > target + MATH_EPSILON)) return false;

  const sorted = [...values].sort((a, b) => b - a);
  const buckets = new Array<number>(numBuckets).fill(0);

  const dfs = (idx: number): boolean => {
    if (idx === sorted.length) {
      return buckets.every((b) => Math.abs(b - target) < MATH_EPSILON);
    }
    const val = sorted[idx];
    for (let i = 0; i < numBuckets; i++) {
      if (buckets[i] + val <= target + MATH_EPSILON) {
        buckets[i] += val;
        if (dfs(idx + 1)) return true;
        buckets[i] -= val;
      }
      if (buckets[i] < MATH_EPSILON) break; // Symmetry pruning
    }
    return false;
  };

  return dfs(0);
}

/**
 * Deterministic 4-Point Math Self-Check:
 * Catches unsolvable puzzles or scaffold-to-denominator mismatches on import.
 */
function validateCartridgeMath(cartridge: TutorCartridge): string[] {
  const errors: string[] = [];

  cartridge.stages.forEach((stage, idx) => {
    const prefix = `stages[${idx}] (${stage.id})`;

    if (stage.primitive === "RADIAL_SORTING_TABLE") {
      const pieces = stage.config.initialPieces;
      const pieceValues = pieces.map((p) => 1 / p.denominator);
      const containerIds = new Set(stage.config.containers.map((c) => c.id));
      const goal = stage.referee.boardGoal;

      if (goal.type === "EXACT_CONTAINER_COUNTS") {
        const availableCounts: Record<number, number> = {};
        for (const p of pieces) {
          availableCounts[p.denominator] =
            (availableCounts[p.denominator] || 0) + 1;
        }
        const requiredCounts: Record<number, number> = {};
        for (const [loc, denomMap] of Object.entries(goal.counts)) {
          if (loc !== "center" && !containerIds.has(loc)) {
            errors.push(
              `${prefix}: EXACT_CONTAINER_COUNTS references unknown container "${loc}".`
            );
          }
          for (const [denomStr, count] of Object.entries(denomMap)) {
            const denom = Number(denomStr);
            requiredCounts[denom] = (requiredCounts[denom] || 0) + count;
          }
        }
        for (const [denomStr, req] of Object.entries(requiredCounts)) {
          const denom = Number(denomStr);
          const avail = availableCounts[denom] || 0;
          if (req > avail) {
            errors.push(
              `${prefix}: boardGoal requires ${req}x 1/${denom} pieces, but initialPieces only provides ${avail}.`
            );
          }
        }
      } else if (goal.type === "EQUAL_CONTAINER_SUMS") {
        for (const cid of goal.containerIds) {
          if (!containerIds.has(cid)) {
            errors.push(
              `${prefix}: EQUAL_CONTAINER_SUMS references unknown container "${cid}".`
            );
          }
        }
        if (goal.requireCenterEmpty && pieces.length <= 20) {
          if (!canPartitionEqual(pieceValues, goal.containerIds.length)) {
            errors.push(
              `${prefix}: initialPieces cannot partition into ${goal.containerIds.length} equal container sums.`
            );
          }
        }
      } else if (goal.type === "TARGET_CONTAINER_SUM") {
        if (!containerIds.has(goal.containerId)) {
          errors.push(
            `${prefix}: TARGET_CONTAINER_SUM references unknown container "${goal.containerId}".`
          );
        }
        if (pieces.length <= 20 && !canSubsetSum(pieceValues, goal.targetValue)) {
          errors.push(
            `${prefix}: targetValue (${goal.targetValue}) cannot be reached by any subset of initialPieces.`
          );
        }
      }
    } else if (stage.primitive === "FRACTION_BAR_SLICER") {
      const goal = stage.referee.boardGoal;
      if (goal.type === "BARS_ALIGNED") {
        const { barA, barB } = stage.config;
        const target = goal.targetCommonDenominator;
        if (
          target % barA.baseDenominator !== 0 ||
          target / barA.baseDenominator > barA.maxSubdivisions
        ) {
          errors.push(
            `${prefix}: barA (1/${barA.baseDenominator}, maxSubdivisions=${barA.maxSubdivisions}) cannot slice into targetCommonDenominator=${target}.`
          );
        }
        if (
          target % barB.baseDenominator !== 0 ||
          target / barB.baseDenominator > barB.maxSubdivisions
        ) {
          errors.push(
            `${prefix}: barB (1/${barB.baseDenominator}, maxSubdivisions=${barB.maxSubdivisions}) cannot slice into targetCommonDenominator=${target}.`
          );
        }

        const scaffold = stage.referee.strikeScaffoldAction;
        if (scaffold === "SLICE_BAR_A_TO_FOURTHS" && target !== 4) {
          errors.push(
            `${prefix}: strikeScaffoldAction "SLICE_BAR_A_TO_FOURTHS" requires targetCommonDenominator=4 (got ${target}).`
          );
        }
        if (scaffold === "ALIGN_BOWLS_TO_SIXTHS" && target !== 6) {
          errors.push(
            `${prefix}: strikeScaffoldAction "ALIGN_BOWLS_TO_SIXTHS" requires targetCommonDenominator=6 (got ${target}).`
          );
        }
      }
    }
  });

  return errors;
}

/**
 * Validates raw JSON into a TutorCartridge with schema + mathematical self-checks.
 */
export function parseCartridge(raw: unknown):
  | { success: true; data: TutorCartridge }
  | { success: false; errors: string[] } {
  const normalized = normalizeRawCartridge(raw);
  const result = TutorCartridgeSchema.safeParse(normalized);
  if (!result.success) {
    const errors = result.error.issues.map((issue) => {
      const path = issue.path.length > 0 ? issue.path.join(".") : "root";
      return `${path}: ${issue.message}`;
    });
    return { success: false, errors };
  }

  const mathErrors = validateCartridgeMath(result.data);
  if (mathErrors.length > 0) {
    return { success: false, errors: mathErrors };
  }

  return { success: true, data: result.data };
}

/**
 * Creates a fresh initial PrimitiveBoardState for a given StageSpec.
 */
export function createInitialPrimitiveState(stage: StageSpec): PrimitiveBoardState {
  switch (stage.primitive) {
    case "RADIAL_SORTING_TABLE":
      return {
        primitive: "RADIAL_SORTING_TABLE",
        pieces: stage.config.initialPieces.map((p) => ({ ...p })),
        selectedPieceId: null,
      };
    case "FRACTION_BAR_SLICER":
      return {
        primitive: "FRACTION_BAR_SLICER",
        barASubdivisions: 1,
        barBSubdivisions: 1,
        combinedInTarget: false,
        showMisconceptionComparison: false,
        showAlignmentWire: false,
      };
    case "BOSS_ERROR_WHITEBOARD":
      return {
        primitive: "BOSS_ERROR_WHITEBOARD",
        pieceSliced: false,
        showSliceHint: false,
        fixed: false,
      };
  }
}
