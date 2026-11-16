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
  version: z.string().min(1).default("1.0.0"),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  author: z.string().min(1),
  gradeLevel: z.string().min(1),
  subject: z.string().min(1),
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
// Sub-Milestones & Pedagogy Schema
// ============================================================================

export const SubMilestoneSchema = z.object({
  id: z.string().min(1),
  triggerType: z.enum(["BOARD_PROGRESS", "STUDENT_KEYWORDS"]),
  keywords: z.array(z.string()).optional(),
  /** Optional exact match on student text (trimmed, lowercase) before keyword checks */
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

export const PedagogySpecSchema = z.object({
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
  expectedKeywords: z.array(z.string().min(1)).min(1),
  /** Optional sub-milestones evaluated in order during scripted mode */
  subMilestones: z.array(SubMilestoneSchema).optional(),
  /** Rich rubric injected into the Live LLM system prompt */
  llmRubric: z.string().min(1),
});

export type PedagogySpec = z.infer<typeof PedagogySpecSchema>;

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
    /** Map of locationId -> { [denominator]: count } */
    counts: z.record(z.string(), z.record(z.string(), z.number().int().min(0))),
  }),
  z.object({
    type: z.literal("EQUAL_CONTAINER_SUMS"),
    containerIds: z.array(z.string().min(1)).min(2),
    requireCenterEmpty: z.boolean().default(true),
    /** Optional bonus challenge when containers have identical piece sets */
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
    /** Optional nudge if solved using only a single denominator (e.g. three 1/4s instead of 1/2 + 1/4) */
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
  }),
  pedagogy: PedagogySpecSchema,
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
  }),
  pedagogy: PedagogySpecSchema,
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
  }),
  pedagogy: PedagogySpecSchema,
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
  schemaVersion: z.literal("1.0"),
  manifest: CartridgeManifestSchema,
  tutorPersona: TutorPersonaSchema,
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

export interface TutorTurnResponse {
  speech: string;
  stage: number;
  visualAction: VisualActionType;
  celebrate?: boolean;
  coachNote?: string;
}

/**
 * Validates raw JSON into a TutorCartridge with friendly, readable errors.
 */
export function parseCartridge(raw: unknown):
  | { success: true; data: TutorCartridge }
  | { success: false; errors: string[] } {
  const result = TutorCartridgeSchema.safeParse(raw);
  if (result.success) {
    return { success: true, data: result.data };
  }
  const errors = result.error.issues.map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join(".") : "root";
    return `${path}: ${issue.message}`;
  });
  return { success: false, errors };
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
