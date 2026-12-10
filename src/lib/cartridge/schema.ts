import { z } from "zod";
import {
  HOTSPOT_TEMPLATE_IDS,
  HOTSPOT_TEMPLATES,
  isValidAnchorForTemplate,
} from "./hotspotTemplates";
import { parseIntroVideoUrl } from "./videoUrl";
import { isSafeTheaterAssetUrl } from "./theaterManifest";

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
  "HIGHLIGHT_MISPLACED_ITEMS",
  "SHOW_SEQUENCE_HINTS",
  "SHOW_TREE_SPLIT_HINT",
  "HIGHLIGHT_UNMATCHED_PINS",
  "ADVANCE_STAGE",
]);

export type VisualActionType = z.infer<typeof VisualActionTypeSchema>;

/**
 * Curated, contrast-verified visual universe presets.
 */
export const VisualPackSchema = z.enum([
  "default",
  "space-station",
  "alchemist-lab",
  "bakery-kitchen",
  "ancient-atlas",
  "nature-field",
  "cyber-circuit",
  "dojo-arena",
  "ocean-reef",
]);

export type VisualPack = z.infer<typeof VisualPackSchema>;

/**
 * Theme tokens allow creators and AI to customize story, icons, colors,
 * visual pack universes, and labels while keeping geometry & contrast safe.
 */
export const ThemeTokensSchema = z.object({
  badgeEmoji: z.string().min(1),
  badgeLabel: z.string().min(1),
  accentColor: z.enum(["amber", "indigo", "emerald", "rose", "violet", "sky"]),
  itemSingular: z.string().min(1),
  itemPlural: z.string().min(1),
  visualPack: VisualPackSchema.optional(),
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
  videoPeekSec: z.number().int().min(0).max(36000).optional(),
});

export type TrapCard = z.infer<typeof TrapCardSchema>;

export const MasteryCheckOptionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  isCorrect: z.boolean(),
  trapId: z.string().min(1).optional(),
});

export type MasteryCheckOption = z.infer<typeof MasteryCheckOptionSchema>;

export const MasteryCheckSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("OPEN_SOCRATIC"),
  }),
  z.object({
    type: z.literal("MULTIPLE_CHOICE"),
    question: z.string().min(1).optional(),
    options: z.array(MasteryCheckOptionSchema).min(2).max(4),
  }),
  z.object({
    type: z.literal("SHORT_INPUT"),
    question: z.string().min(1).optional(),
    placeholder: z.string().optional(),
    acceptedValues: z.array(z.string().min(1)).min(1),
    numericEquivalent: z.number().optional(),
    escalateToLLMOnMiss: z.boolean().default(true),
  }),
]);

export type MasteryCheck = z.infer<typeof MasteryCheckSchema>;

export const FluencyRepSchema = z.discriminatedUnion("type", [
  z.object({
    id: z.string().min(1),
    type: z.literal("MULTIPLE_CHOICE"),
    prompt: z.string().min(1),
    options: z.array(MasteryCheckOptionSchema).min(2).max(4),
    successSpeech: z.string().min(1).optional(),
  }),
  z.object({
    id: z.string().min(1),
    type: z.literal("SHORT_INPUT"),
    prompt: z.string().min(1),
    placeholder: z.string().optional(),
    acceptedValues: z.array(z.string().min(1)).min(1),
    numericEquivalent: z.number().optional(),
    successSpeech: z.string().min(1).optional(),
  }),
]);

export type FluencyRep = z.infer<typeof FluencyRepSchema>;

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
  /** Optional deterministic Key 2 mode (defaults to OPEN_SOCRATIC) */
  masteryCheck: MasteryCheckSchema.default({ type: "OPEN_SOCRATIC" }),
  /** Optional 1..4 rapid-fire deterministic fluency reps run after Key 1 */
  fluencyReps: z.array(FluencyRepSchema).max(4).optional(),
  /** Optional fresh-number transfer stretch question for OPEN_SOCRATIC mastery */
  transferPrompt: z.string().min(1).optional(),
  masteryCelebrationSpeech: z.string().min(1),
  masteryVisualAction: VisualActionTypeSchema.default("ADVANCE_STAGE"),
  masteryAdvanceStage: z.boolean().default(true),
  masteryCelebrate: z.boolean().default(true),
  masteryCoachNote: z.string().min(1).default("Stage Mastered!"),
  /** Plain-English misconceptions & Socratic moves */
  trapCards: z.array(TrapCardSchema).default([]),
  /** Optional timestamp (in seconds) inside a HUMAN_VIDEO intro to peek at on hints */
  videoPeekSec: z.number().int().min(0).max(36000).optional(),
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
    hintClueText: z.string().min(1).optional(),
    pieceA: z
      .object({
        label: z.string().min(1),
        denominator: z.number().int().min(2).max(12),
        slicedDenominator: z.number().int().min(2).max(24),
        slicedCount: z.number().int().min(1).max(12),
        color: z.enum(["blue", "orange", "green", "purple", "rose"]).default("purple"),
      })
      .optional(),
    pieceB: z
      .object({
        label: z.string().min(1),
        denominator: z.number().int().min(2).max(12),
        color: z.enum(["blue", "orange", "green", "purple", "rose"]).default("orange"),
      })
      .optional(),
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
// Primitive 4: BUCKET_CLASSIFIER
// ============================================================================

export const BucketConfigSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  subtitle: z.string().optional(),
  icon: z.string().optional(),
});

export type BucketConfig = z.infer<typeof BucketConfigSchema>;

export const BucketItemConfigSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  emoji: z.string().optional(),
  subtitle: z.string().optional(),
});

export type BucketItemConfig = z.infer<typeof BucketItemConfigSchema>;

export const BucketMisconceptionTriggerSchema = z.object({
  id: z.string().min(1),
  when: z.object({
    type: z.literal("ITEM_IN_BUCKET"),
    itemId: z.string().min(1),
    bucketId: z.string().min(1),
  }),
  fallbackSpeech: z.string().min(1),
  coachNote: z.string().min(1),
  visualAction: VisualActionTypeSchema.default("NONE"),
});

export const BucketClassifierStageSchema = z.object({
  id: z.string().min(1),
  stageNumber: z.number().int().min(1),
  tabLabel: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  primitive: z.literal("BUCKET_CLASSIFIER"),
  theme: ThemeTokensSchema,
  config: z.object({
    deckLabel: z.string().min(1).default("Card Deck"),
    buckets: z.array(BucketConfigSchema).min(2).max(4),
    items: z.array(BucketItemConfigSchema).min(1),
  }),
  referee: z.object({
    requiresBoardGoal: z.boolean().default(true),
    misconceptionTriggers: z.array(BucketMisconceptionTriggerSchema).default([]),
    boardGoal: z.object({
      type: z.literal("EXACT_BUCKET_ITEMS"),
      mapping: z.record(z.string(), z.array(z.string().min(1))),
    }),
    strikeScaffoldAction: VisualActionTypeSchema.default("HIGHLIGHT_MISPLACED_ITEMS"),
  }),
  playbook: StagePlaybookSchema,
});

export type BucketClassifierStage = z.infer<typeof BucketClassifierStageSchema>;

// ============================================================================
// Primitive 5: SEQUENCE_TRACK (TIMELINE_RAIL & NUMBER_LINE)
// ============================================================================

export const SequenceItemSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  emoji: z.string().optional(),
  subtitle: z.string().optional(),
});

export type SequenceItem = z.infer<typeof SequenceItemSchema>;

export const SequencePinSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  emoji: z.string().optional(),
  initialValue: z.number(),
});

export type SequencePin = z.infer<typeof SequencePinSchema>;

export const SequenceMisconceptionTriggerSchema = z.object({
  id: z.string().min(1),
  when: z.discriminatedUnion("type", [
    z.object({
      type: z.literal("ITEM_BEFORE_ITEM"),
      firstId: z.string().min(1),
      secondId: z.string().min(1),
    }),
    z.object({
      type: z.literal("PIN_AT_VALUE"),
      pinId: z.string().min(1),
      value: z.number(),
    }),
  ]),
  fallbackSpeech: z.string().min(1),
  coachNote: z.string().min(1),
  visualAction: VisualActionTypeSchema.default("NONE"),
});

export const SequenceTrackConfigSchema = z.discriminatedUnion("layoutMode", [
  z.object({
    layoutMode: z.literal("TIMELINE_RAIL"),
    trackLabel: z.string().min(1).default("Sequence Track"),
    items: z.array(SequenceItemSchema).min(2).max(10),
  }),
  z.object({
    layoutMode: z.literal("NUMBER_LINE"),
    trackLabel: z.string().min(1).default("Number Line"),
    min: z.number(),
    max: z.number(),
    step: z.number().positive(),
    tickFormat: z.enum(["decimal", "fraction"]).optional(),
    pins: z.array(SequencePinSchema).min(1).max(8),
  }),
]);

export const SequenceBoardGoalSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("EXACT_SEQUENCE_ORDER"),
    orderedIds: z.array(z.string().min(1)).min(2),
  }),
  z.object({
    type: z.literal("TARGET_LINE_POSITIONS"),
    targets: z.record(z.string(), z.number()),
  }),
]);

export const SequenceTrackStageSchema = z.object({
  id: z.string().min(1),
  stageNumber: z.number().int().min(1),
  tabLabel: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  primitive: z.literal("SEQUENCE_TRACK"),
  theme: ThemeTokensSchema,
  config: SequenceTrackConfigSchema,
  referee: z.object({
    requiresBoardGoal: z.boolean().default(true),
    misconceptionTriggers: z.array(SequenceMisconceptionTriggerSchema).default([]),
    boardGoal: SequenceBoardGoalSchema,
    strikeScaffoldAction: VisualActionTypeSchema.default("SHOW_SEQUENCE_HINTS"),
  }),
  playbook: StagePlaybookSchema,
});

export type SequenceTrackStage = z.infer<typeof SequenceTrackStageSchema>;

// ============================================================================
// Primitive 6: NODE_TREE_BUILDER (FACTOR_TREE & CONCEPT_TREE)
// ============================================================================

export const NodeTreeConceptItemSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  emoji: z.string().optional(),
  subtitle: z.string().optional(),
});

export type NodeTreeConceptItem = z.infer<typeof NodeTreeConceptItemSchema>;

export const NodeTreeConfigSchema = z.discriminatedUnion("layoutMode", [
  z.object({
    layoutMode: z.literal("FACTOR_TREE"),
    treeLabel: z.string().min(1).default("Prime Factor Tree"),
    rootValue: z.number().int().min(4).max(999),
  }),
  z.object({
    layoutMode: z.literal("CONCEPT_TREE"),
    treeLabel: z.string().min(1).default("Concept Tree"),
    rootLabel: z.string().min(1),
    rootEmoji: z.string().optional(),
    availableNodes: z.array(NodeTreeConceptItemSchema).min(2).max(16),
  }),
]);

export const NodeTreeMisconceptionTriggerSchema = z.object({
  id: z.string().min(1),
  when: z.discriminatedUnion("type", [
    z.object({
      type: z.literal("COMPOSITE_LEAF_LEFT"),
    }),
    z.object({
      type: z.literal("CONCEPT_LEAF_MISSING"),
      nodeId: z.string().min(1),
    }),
  ]),
  fallbackSpeech: z.string().min(1),
  coachNote: z.string().min(1),
  visualAction: VisualActionTypeSchema.default("NONE"),
});

export const NodeTreeBoardGoalSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("VALID_PRIME_FACTORIZATION"),
  }),
  z.object({
    type: z.literal("TARGET_LEAF_SET"),
    expectedLeafIds: z.array(z.string().min(1)).min(1),
  }),
]);

export const NodeTreeBuilderStageSchema = z.object({
  id: z.string().min(1),
  stageNumber: z.number().int().min(1),
  tabLabel: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  primitive: z.literal("NODE_TREE_BUILDER"),
  theme: ThemeTokensSchema,
  config: NodeTreeConfigSchema,
  referee: z.object({
    requiresBoardGoal: z.boolean().default(true),
    misconceptionTriggers: z
      .array(NodeTreeMisconceptionTriggerSchema)
      .default([]),
    boardGoal: NodeTreeBoardGoalSchema,
    strikeScaffoldAction: VisualActionTypeSchema.default("SHOW_TREE_SPLIT_HINT"),
  }),
  playbook: StagePlaybookSchema,
});

export type NodeTreeBuilderStage = z.infer<typeof NodeTreeBuilderStageSchema>;

// ============================================================================
// Primitive 7: HOTSPOT_CANVAS (Curated Built-In Diagram Templates)
// ============================================================================

export const HotspotLabelSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  emoji: z.string().optional(),
});

export type HotspotLabel = z.infer<typeof HotspotLabelSchema>;

export const HotspotMisconceptionTriggerSchema = z.object({
  id: z.string().min(1),
  when: z.object({
    type: z.literal("LABEL_ON_ANCHOR"),
    labelId: z.string().min(1),
    anchorId: z.string().min(1),
  }),
  fallbackSpeech: z.string().min(1),
  coachNote: z.string().min(1),
  visualAction: VisualActionTypeSchema.default("NONE"),
});

export const HotspotCanvasStageSchema = z.object({
  id: z.string().min(1),
  stageNumber: z.number().int().min(1),
  tabLabel: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  primitive: z.literal("HOTSPOT_CANVAS"),
  theme: ThemeTokensSchema,
  config: z.object({
    templateId: z.enum(HOTSPOT_TEMPLATE_IDS),
    canvasLabel: z.string().min(1).default("Interactive Diagram"),
    labels: z.array(HotspotLabelSchema).min(1).max(12),
    extraAnchorIds: z.array(z.string().min(1)).optional(),
  }),
  referee: z.object({
    requiresBoardGoal: z.boolean().default(true),
    misconceptionTriggers: z
      .array(HotspotMisconceptionTriggerSchema)
      .default([]),
    boardGoal: z.object({
      type: z.literal("ALL_PINS_MATCHED"),
      matches: z.record(z.string(), z.string().min(1)),
    }),
    strikeScaffoldAction: VisualActionTypeSchema.default("HIGHLIGHT_UNMATCHED_PINS"),
  }),
  playbook: StagePlaybookSchema,
});

export type HotspotCanvasStage = z.infer<typeof HotspotCanvasStageSchema>;

// ============================================================================
// Stage 0: Concept Theater (Optional Intro Lesson)
// ============================================================================

export const ConceptCalloutVisualSchema = z.object({
  type: z.literal("CONCEPT_CALLOUT"),
  heroText: z.string().min(1),
  heroSubtext: z.string().optional(),
  heroEmoji: z.string().optional(),
  callouts: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().min(1),
        detail: z.string().min(1),
        emoji: z.string().optional(),
        tone: z.enum(["accent", "info", "success", "warning"]).default("info"),
      })
    )
    .min(1)
    .max(4),
});

export const CompareCardsVisualSchema = z.object({
  type: z.literal("COMPARE_CARDS"),
  variant: z.enum(["neutral", "myth-vs-fact"]).default("neutral"),
  left: z.object({
    title: z.string().min(1),
    badge: z.string().optional(),
    heroValue: z.string().min(1),
    emoji: z.string().optional(),
    points: z.array(z.string().min(1)).min(1).max(4),
  }),
  right: z.object({
    title: z.string().min(1),
    badge: z.string().optional(),
    heroValue: z.string().min(1),
    emoji: z.string().optional(),
    points: z.array(z.string().min(1)).min(1).max(4),
  }),
  takeaway: z.string().optional(),
});

export const FractionSliceDemoVisualSchema = z.object({
  type: z.literal("FRACTION_SLICE_DEMO"),
  shape: z.enum(["bar", "circle"]).default("bar"),
  models: z
    .array(
      z.object({
        label: z.string().min(1),
        numerator: z.number().int().min(0).max(24),
        denominator: z.number().int().min(1).max(24),
        color: z
          .enum(["amber", "indigo", "emerald", "rose", "violet", "sky"])
          .default("indigo"),
        highlightSplitFrom: z.number().int().min(1).max(24).optional(),
      })
    )
    .min(1)
    .max(3),
  equalityNote: z.string().optional(),
});

export const TreeSplitDemoNodeSchema = z.object({
  id: z.string().min(1),
  parentId: z.string().min(1).nullable(),
  label: z.string().min(1),
  value: z.number().int().min(2).max(999).optional(),
  isLeafHighlight: z.boolean().default(false),
  stepOrder: z.number().int().min(0).max(10).default(0),
});

export const TreeSplitDemoVisualSchema = z.object({
  type: z.literal("TREE_SPLIT_DEMO"),
  mode: z.enum(["FACTOR_TREE", "CONCEPT_TREE"]).default("FACTOR_TREE"),
  rootLabel: z.string().min(1),
  rootValue: z.number().int().min(2).max(999).optional(),
  nodes: z.array(TreeSplitDemoNodeSchema).min(3).max(15),
});

export const NumberLineDemoVisualSchema = z.object({
  type: z.literal("NUMBER_LINE_DEMO"),
  min: z.number(),
  max: z.number(),
  step: z.number().positive(),
  tickFormat: z.enum(["decimal", "fraction"]).default("decimal"),
  markers: z
    .array(
      z.object({
        value: z.number(),
        label: z.string().min(1),
        emoji: z.string().optional(),
      })
    )
    .min(1)
    .max(6),
  hops: z
    .array(
      z.object({
        from: z.number(),
        to: z.number(),
        label: z.string().min(1),
      })
    )
    .max(6)
    .default([]),
});

export const CoordinateWalkVisualSchema = z.object({
  type: z.literal("COORDINATE_WALK"),
  maxGrid: z.number().int().min(3).max(10).default(5),
  point: z.object({
    x: z.number().int().min(0).max(10),
    y: z.number().int().min(0).max(10),
    label: z.string().min(1),
    emoji: z.string().optional(),
  }),
  xStepLabel: z.string().default("Over along X"),
  yStepLabel: z.string().default("Up along Y"),
});

export const TimelineStepDemoVisualSchema = z.object({
  type: z.literal("TIMELINE_STEP_DEMO"),
  steps: z
    .array(
      z.object({
        id: z.string().min(1),
        badge: z.string().min(1),
        title: z.string().min(1),
        detail: z.string().min(1),
        emoji: z.string().optional(),
      })
    )
    .min(2)
    .max(5),
});

export const DiagramSpotlightVisualSchema = z.object({
  type: z.literal("DIAGRAM_SPOTLIGHT"),
  templateId: z.enum(HOTSPOT_TEMPLATE_IDS),
  spotlights: z
    .array(
      z.object({
        anchorId: z.string().min(1),
        label: z.string().min(1),
        detail: z.string().optional(),
        emoji: z.string().optional(),
      })
    )
    .min(1)
    .max(4),
});

export const IntroBeatVisualSchema = z.discriminatedUnion("type", [
  ConceptCalloutVisualSchema,
  CompareCardsVisualSchema,
  FractionSliceDemoVisualSchema,
  TreeSplitDemoVisualSchema,
  NumberLineDemoVisualSchema,
  CoordinateWalkVisualSchema,
  TimelineStepDemoVisualSchema,
  DiagramSpotlightVisualSchema,
]);

export type IntroBeatVisual = z.infer<typeof IntroBeatVisualSchema>;

export const IntroBeatSchema = z.object({
  id: z.string().min(1),
  headline: z.string().min(1),
  narration: z.string().min(1).max(500),
  durationSec: z.number().min(6).max(30).default(15),
  visual: IntroBeatVisualSchema,
});

export type IntroBeat = z.infer<typeof IntroBeatSchema>;

export const AiStoryboardIntroSchema = z.object({
  type: z.literal("AI_STORYBOARD"),
  title: z.string().min(1),
  estimatedSeconds: z.number().int().min(30).max(300).default(120),
  visualPack: VisualPackSchema.optional(),
  beats: z.array(IntroBeatSchema).min(3).max(15),
});

export type AiStoryboardIntro = z.infer<typeof AiStoryboardIntroSchema>;

export const VideoChapterSchema = z.object({
  label: z.string().min(1),
  timeSec: z.number().int().min(0).max(36000),
});

export type VideoChapter = z.infer<typeof VideoChapterSchema>;

export const VideoCheckpointSchema = z.object({
  id: z.string().min(1),
  timeSec: z.number().int().min(0).max(36000),
  question: z.string().min(1),
  options: z.array(MasteryCheckOptionSchema).min(2).max(4),
});

export type VideoCheckpoint = z.infer<typeof VideoCheckpointSchema>;

export const HumanVideoIntroSchema = z.object({
  type: z.literal("HUMAN_VIDEO"),
  title: z.string().min(1),
  estimatedSeconds: z.number().int().min(15).max(300).default(120),
  visualPack: VisualPackSchema.optional(),
  videoUrl: z.string().min(1),
  startSec: z.number().int().min(0).max(36000).optional(),
  endSec: z.number().int().min(1).max(36000).optional(),
  coachPrompt: z.string().max(300).optional(),
  keyTakeaways: z.array(z.string().min(1)).max(4).optional(),
  chapters: z.array(VideoChapterSchema).max(8).optional(),
  checkpoints: z.array(VideoCheckpointSchema).max(3).optional(),
  comprehensionCheck: MasteryCheckSchema.optional(),
});

export type HumanVideoIntro = z.infer<typeof HumanVideoIntroSchema>;

export const TheaterBundleIntroSchema = z.object({
  type: z.literal("THEATER_BUNDLE"),
  title: z.string().min(1),
  estimatedSeconds: z.number().int().min(15).max(600).default(180),
  visualPack: VisualPackSchema.optional(),
  manifestUrl: z.string().min(1),
  coachPrompt: z.string().max(300).optional(),
  keyTakeaways: z.array(z.string().min(1)).max(4).optional(),
  comprehensionCheck: MasteryCheckSchema.optional(),
});

export type TheaterBundleIntro = z.infer<typeof TheaterBundleIntroSchema>;

export interface IntroTurnContext {
  mode: "AI_STORYBOARD" | "HUMAN_VIDEO" | "THEATER_BUNDLE";
  title: string;
  beatIndex?: number;
  totalBeats?: number;
  beatHeadline?: string;
  beatNarration?: string;
  visualSummary?: string;
  currentTimeSec?: number;
  activeChapterLabel?: string;
  keyTakeaways?: string[];
  coachPrompt?: string;
}

export const IntroLessonSchema = z.discriminatedUnion("type", [
  AiStoryboardIntroSchema,
  HumanVideoIntroSchema,
  TheaterBundleIntroSchema,
]);

export type IntroLesson = z.infer<typeof IntroLessonSchema>;

// ============================================================================
// Unified Stage & Cartridge Schemas
// ============================================================================

export const StageSpecSchema = z.discriminatedUnion("primitive", [
  RadialSortingStageSchema,
  FractionBarStageSchema,
  BossWhiteboardStageSchema,
  BucketClassifierStageSchema,
  SequenceTrackStageSchema,
  NodeTreeBuilderStageSchema,
  HotspotCanvasStageSchema,
]);

export type StageSpec = z.infer<typeof StageSpecSchema>;

export const TutorCartridgeSchema = z.object({
  schemaVersion: z.literal("2.0"),
  manifest: CartridgeManifestSchema,
  tutorPersona: TutorPersonaSchema,
  vibe: VibeSpecSchema,
  introLesson: IntroLessonSchema.optional(),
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

export interface BucketClassifierBoardState {
  primitive: "BUCKET_CLASSIFIER";
  placements: Record<string, string>;
  selectedItemId: string | null;
  showMisplacedHints: boolean;
}

export interface SequenceTrackBoardState {
  primitive: "SEQUENCE_TRACK";
  orderedIds: string[];
  pinValues: Record<string, number>;
  selectedItemId: string | null;
  showSequenceHints: boolean;
}

export interface FactorTreeNode {
  id: string;
  value: number;
  children?: [string, string];
}

export interface NodeTreeBoardState {
  primitive: "NODE_TREE_BUILDER";
  nodes: Record<string, FactorTreeNode>;
  rootId: string;
  conceptParents: Record<string, string>;
  selectedNodeId: string | null;
  showTreeHint: boolean;
}

export interface HotspotCanvasBoardState {
  primitive: "HOTSPOT_CANVAS";
  placements: Record<string, string>;
  selectedLabelId: string | null;
  highlightUnmatched: boolean;
}

export type PrimitiveBoardState =
  | RadialTableBoardState
  | FractionBarBoardState
  | BossWhiteboardBoardState
  | BucketClassifierBoardState
  | SequenceTrackBoardState
  | NodeTreeBoardState
  | HotspotCanvasBoardState;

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

export function isPrimeNumber(n: number): boolean {
  if (!Number.isInteger(n) || n < 2) return false;
  if (n === 2) return true;
  if (n % 2 === 0) return false;
  for (let i = 3; i * i <= n; i += 2) {
    if (n % i === 0) return false;
  }
  return true;
}

function validateMultipleChoiceOptions(
  options: MasteryCheckOption[],
  prefix: string,
  errors: string[],
  trapIds?: Set<string>
): void {
  const optIds = new Set<string>();
  if (!options.some((o) => o.isCorrect)) {
    errors.push(
      `${prefix}: MULTIPLE_CHOICE must include at least one option with isCorrect=true.`
    );
  }
  for (const opt of options) {
    if (optIds.has(opt.id)) {
      errors.push(`${prefix}: duplicate option id "${opt.id}".`);
    }
    optIds.add(opt.id);
    if (trapIds && opt.trapId && !trapIds.has(opt.trapId)) {
      errors.push(
        `${prefix}: option "${opt.id}" references unknown trapId "${opt.trapId}".`
      );
    }
  }
}

function validateVideoTimeBound(
  sec: number,
  intro: HumanVideoIntro,
  label: string,
  errors: string[]
): void {
  const minStart = intro.startSec ?? 0;
  if (sec < minStart) {
    errors.push(`${label} (${sec}s) is before clip startSec (${minStart}s).`);
  }
  if (intro.endSec !== undefined && sec >= intro.endSec) {
    errors.push(
      `${label} (${sec}s) must be less than clip endSec (${intro.endSec}s).`
    );
  }
}

function validateIntroLesson(
  intro: IntroLesson,
  errors: string[]
): void {
  if (intro.type === "HUMAN_VIDEO") {
    const parsedVideo = parseIntroVideoUrl(intro.videoUrl, {
      startSec: intro.startSec,
      endSec: intro.endSec,
    });
    if (!parsedVideo.ok) {
      errors.push(`introLesson.videoUrl: ${parsedVideo.error}`);
    }
    if (
      intro.startSec !== undefined &&
      intro.endSec !== undefined &&
      intro.endSec <= intro.startSec
    ) {
      errors.push(
        `introLesson: endSec (${intro.endSec}) must be greater than startSec (${intro.startSec}).`
      );
    }
    if (intro.chapters) {
      intro.chapters.forEach((ch, idx) => {
        validateVideoTimeBound(
          ch.timeSec,
          intro,
          `introLesson.chapters[${idx}] (${ch.label}) timeSec`,
          errors
        );
      });
    }
    if (intro.checkpoints) {
      const cpIds = new Set<string>();
      intro.checkpoints.forEach((cp, idx) => {
        const cpPrefix = `introLesson.checkpoints[${idx}] (${cp.id})`;
        if (cpIds.has(cp.id)) {
          errors.push(`${cpPrefix}: duplicate checkpoint id "${cp.id}".`);
        }
        cpIds.add(cp.id);
        validateVideoTimeBound(cp.timeSec, intro, `${cpPrefix} timeSec`, errors);
        validateMultipleChoiceOptions(cp.options, cpPrefix, errors);
      });
    }
    if (intro.comprehensionCheck?.type === "MULTIPLE_CHOICE") {
      validateMultipleChoiceOptions(
        intro.comprehensionCheck.options,
        "introLesson.comprehensionCheck",
        errors
      );
    }
    return;
  }

  if (intro.type === "THEATER_BUNDLE") {
    const manifestCheck = isSafeTheaterAssetUrl(intro.manifestUrl, [".json"]);
    if (!manifestCheck.ok) {
      errors.push(`introLesson.manifestUrl: ${manifestCheck.error}`);
    }
    if (intro.comprehensionCheck?.type === "MULTIPLE_CHOICE") {
      validateMultipleChoiceOptions(
        intro.comprehensionCheck.options,
        "introLesson.comprehensionCheck",
        errors
      );
    }
    return;
  }

  if (intro.type !== "AI_STORYBOARD") return;

  const beatIds = new Set<string>();
  intro.beats.forEach((beat, idx) => {
    const prefix = `introLesson.beats[${idx}] (${beat.id})`;
    if (beatIds.has(beat.id)) {
      errors.push(`${prefix}: duplicate beat id "${beat.id}".`);
    }
    beatIds.add(beat.id);

    const v = beat.visual;
    if (v.type === "FRACTION_SLICE_DEMO") {
      for (const m of v.models) {
        if (m.numerator > m.denominator) {
          errors.push(
            `${prefix}: FRACTION_SLICE_DEMO model "${m.label}" has numerator (${m.numerator}) > denominator (${m.denominator}).`
          );
        }
        if (m.highlightSplitFrom && m.denominator % m.highlightSplitFrom !== 0) {
          errors.push(
            `${prefix}: FRACTION_SLICE_DEMO model "${m.label}" denominator (${m.denominator}) is not divisible by highlightSplitFrom (${m.highlightSplitFrom}).`
          );
        }
      }
    } else if (v.type === "TREE_SPLIT_DEMO") {
      const nodeMap = new Map<string, (typeof v.nodes)[number]>();
      const childrenByParent = new Map<string, (typeof v.nodes)[number][]>();
      const roots: (typeof v.nodes)[number][] = [];

      for (const n of v.nodes) {
        if (nodeMap.has(n.id)) {
          errors.push(`${prefix}: TREE_SPLIT_DEMO has duplicate node id "${n.id}".`);
        }
        nodeMap.set(n.id, n);
        if (n.parentId === null) {
          roots.push(n);
        } else {
          const list = childrenByParent.get(n.parentId) ?? [];
          list.push(n);
          childrenByParent.set(n.parentId, list);
        }
      }

      if (roots.length !== 1) {
        errors.push(
          `${prefix}: TREE_SPLIT_DEMO must have exactly 1 root node (parentId: null), found ${roots.length}.`
        );
      }
      for (const n of v.nodes) {
        if (n.parentId !== null && !nodeMap.has(n.parentId)) {
          errors.push(
            `${prefix}: TREE_SPLIT_DEMO node "${n.id}" references unknown parentId "${n.parentId}".`
          );
        }
      }

      if (roots.length === 1) {
        const visited = new Set<string>();
        const queue = [roots[0].id];
        while (queue.length > 0) {
          const curr = queue.shift()!;
          if (visited.has(curr)) continue;
          visited.add(curr);
          for (const child of childrenByParent.get(curr) ?? []) {
            queue.push(child.id);
          }
        }
        if (visited.size !== v.nodes.length) {
          errors.push(
            `${prefix}: TREE_SPLIT_DEMO contains disconnected or cyclic nodes.`
          );
        }
      }

      if (v.mode === "FACTOR_TREE") {
        for (const n of v.nodes) {
          const children = childrenByParent.get(n.id) ?? [];
          if (children.length === 0) continue;
          const parentVal =
            n.value ?? (n.parentId === null ? v.rootValue : undefined);
          if (
            parentVal !== undefined &&
            children.every((c) => typeof c.value === "number")
          ) {
            const product = children.reduce((acc, c) => acc * (c.value ?? 1), 1);
            if (product !== parentVal) {
              errors.push(
                `${prefix}: FACTOR_TREE node "${n.id}" (${parentVal}) children multiply to ${product}, expected ${parentVal}.`
              );
            }
          }
        }
      }
    } else if (v.type === "NUMBER_LINE_DEMO") {
      const EPS = 1e-4;
      if (v.max <= v.min) {
        errors.push(
          `${prefix}: NUMBER_LINE_DEMO requires max (${v.max}) > min (${v.min}).`
        );
      }
      for (const m of v.markers) {
        if (m.value < v.min - EPS || m.value > v.max + EPS) {
          errors.push(
            `${prefix}: NUMBER_LINE_DEMO marker "${m.label}" (${m.value}) is outside [${v.min}, ${v.max}].`
          );
        }
      }
      for (const hop of v.hops) {
        if (
          hop.from < v.min - EPS ||
          hop.from > v.max + EPS ||
          hop.to < v.min - EPS ||
          hop.to > v.max + EPS
        ) {
          errors.push(
            `${prefix}: NUMBER_LINE_DEMO hop "${hop.label}" (${hop.from} -> ${hop.to}) is outside [${v.min}, ${v.max}].`
          );
        }
      }
    } else if (v.type === "COORDINATE_WALK") {
      if (v.point.x > v.maxGrid || v.point.y > v.maxGrid) {
        errors.push(
          `${prefix}: COORDINATE_WALK point (${v.point.x}, ${v.point.y}) exceeds maxGrid=${v.maxGrid}.`
        );
      }
    } else if (v.type === "DIAGRAM_SPOTLIGHT") {
      const validList = HOTSPOT_TEMPLATES[v.templateId].anchorIds.join(", ");
      for (const sp of v.spotlights) {
        if (!isValidAnchorForTemplate(v.templateId, sp.anchorId)) {
          errors.push(
            `${prefix}: DIAGRAM_SPOTLIGHT anchorId "${sp.anchorId}" is not valid for template "${v.templateId}" (allowed: ${validList}).`
          );
        }
      }
    }
  });
}

/**
 * Deterministic 4-Point Math Self-Check:
 * Catches unsolvable puzzles or scaffold-to-denominator mismatches on import.
 */
function validateCartridgeMath(cartridge: TutorCartridge): string[] {
  const errors: string[] = [];

  if (cartridge.introLesson) {
    validateIntroLesson(cartridge.introLesson, errors);
  }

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
    } else if (stage.primitive === "BOSS_ERROR_WHITEBOARD") {
      if (stage.referee.boardGoal.requirePieceSliced && !stage.config.pieceA) {
        errors.push(
          `${prefix}: boardGoal.requirePieceSliced=true requires config.pieceA to be defined.`
        );
      }
    } else if (stage.primitive === "BUCKET_CLASSIFIER") {
      const bucketIds = new Set(stage.config.buckets.map((b) => b.id));
      const itemIds = new Set(stage.config.items.map((i) => i.id));
      const assignedItems = new Set<string>();

      for (const [bucketId, reqItems] of Object.entries(stage.referee.boardGoal.mapping)) {
        if (!bucketIds.has(bucketId)) {
          errors.push(
            `${prefix}: EXACT_BUCKET_ITEMS references unknown bucket "${bucketId}".`
          );
        }
        for (const itemId of reqItems) {
          if (!itemIds.has(itemId)) {
            errors.push(
              `${prefix}: EXACT_BUCKET_ITEMS references unknown item "${itemId}".`
            );
          }
          if (assignedItems.has(itemId)) {
            errors.push(
              `${prefix}: item "${itemId}" is assigned to multiple buckets in boardGoal.mapping.`
            );
          }
          assignedItems.add(itemId);
        }
      }

      for (const trigger of stage.referee.misconceptionTriggers) {
        if (!itemIds.has(trigger.when.itemId)) {
          errors.push(
            `${prefix}: misconceptionTrigger "${trigger.id}" references unknown item "${trigger.when.itemId}".`
          );
        }
        if (!bucketIds.has(trigger.when.bucketId)) {
          errors.push(
            `${prefix}: misconceptionTrigger "${trigger.id}" references unknown bucket "${trigger.when.bucketId}".`
          );
        }
      }
    } else if (stage.primitive === "SEQUENCE_TRACK") {
      const goal = stage.referee.boardGoal;
      if (stage.config.layoutMode === "TIMELINE_RAIL") {
        if (goal.type !== "EXACT_SEQUENCE_ORDER") {
          errors.push(
            `${prefix}: layoutMode "TIMELINE_RAIL" requires boardGoal.type="EXACT_SEQUENCE_ORDER".`
          );
        } else {
          const itemIds = stage.config.items.map((i) => i.id);
          const itemSet = new Set(itemIds);
          const goalSet = new Set(goal.orderedIds);
          if (
            goal.orderedIds.length !== itemIds.length ||
            goalSet.size !== itemSet.size ||
            itemIds.some((id) => !goalSet.has(id))
          ) {
            errors.push(
              `${prefix}: EXACT_SEQUENCE_ORDER.orderedIds must be an exact permutation of config.items IDs.`
            );
          }
        }
      } else if (stage.config.layoutMode === "NUMBER_LINE") {
        const NUMBER_LINE_EPSILON = 1e-4;
        const { min, max, step, pins } = stage.config;
        if (max <= min) {
          errors.push(
            `${prefix}: NUMBER_LINE requires max (${max}) > min (${min}).`
          );
        }
        if (goal.type !== "TARGET_LINE_POSITIONS") {
          errors.push(
            `${prefix}: layoutMode "NUMBER_LINE" requires boardGoal.type="TARGET_LINE_POSITIONS".`
          );
        } else {
          const pinIds = new Set(pins.map((p) => p.id));
          for (const pin of pins) {
            if (
              pin.initialValue < min - NUMBER_LINE_EPSILON ||
              pin.initialValue > max + NUMBER_LINE_EPSILON
            ) {
              errors.push(
                `${prefix}: pin "${pin.id}" initialValue (${pin.initialValue}) is outside [${min}, ${max}].`
              );
            }
          }
          for (const [pinId, targetVal] of Object.entries(goal.targets)) {
            if (!pinIds.has(pinId)) {
              errors.push(
                `${prefix}: TARGET_LINE_POSITIONS references unknown pin "${pinId}".`
              );
              continue;
            }
            if (
              targetVal < min - NUMBER_LINE_EPSILON ||
              targetVal > max + NUMBER_LINE_EPSILON
            ) {
              errors.push(
                `${prefix}: target value (${targetVal}) for pin "${pinId}" is outside [${min}, ${max}].`
              );
              continue;
            }
            const stepsFromMin = (targetVal - min) / step;
            if (Math.abs(stepsFromMin - Math.round(stepsFromMin)) > NUMBER_LINE_EPSILON) {
              errors.push(
                `${prefix}: target value (${targetVal}) for pin "${pinId}" does not align with step=${step} from min=${min}.`
              );
            }
          }
        }
      }
    } else if (stage.primitive === "NODE_TREE_BUILDER") {
      const goal = stage.referee.boardGoal;
      if (stage.config.layoutMode === "FACTOR_TREE") {
        if (goal.type !== "VALID_PRIME_FACTORIZATION") {
          errors.push(
            `${prefix}: layoutMode "FACTOR_TREE" requires boardGoal.type="VALID_PRIME_FACTORIZATION".`
          );
        }
        if (isPrimeNumber(stage.config.rootValue)) {
          errors.push(
            `${prefix}: FACTOR_TREE rootValue (${stage.config.rootValue}) must be a composite number (>= 4) so it can be factored.`
          );
        }
      } else if (stage.config.layoutMode === "CONCEPT_TREE") {
        if (goal.type !== "TARGET_LEAF_SET") {
          errors.push(
            `${prefix}: layoutMode "CONCEPT_TREE" requires boardGoal.type="TARGET_LEAF_SET".`
          );
        } else {
          const nodeIds = new Set(stage.config.availableNodes.map((n) => n.id));
          for (const leafId of goal.expectedLeafIds) {
            if (!nodeIds.has(leafId)) {
              errors.push(
                `${prefix}: TARGET_LEAF_SET references unknown concept node "${leafId}".`
              );
            }
          }
        }
      }
    } else if (stage.primitive === "HOTSPOT_CANVAS") {
      const { templateId, labels, extraAnchorIds = [] } = stage.config;
      const validList = HOTSPOT_TEMPLATES[templateId].anchorIds.join(", ");
      const labelIds = new Set(labels.map((l) => l.id));
      const matchEntries = Object.entries(stage.referee.boardGoal.matches);

      if (matchEntries.length === 0) {
        errors.push(
          `${prefix}: HOTSPOT_CANVAS boardGoal.matches must map at least 1 anchorId to a labelId.`
        );
      }

      const usedLabelIds = new Set<string>();
      for (const [anchorId, labelId] of matchEntries) {
        if (!isValidAnchorForTemplate(templateId, anchorId)) {
          errors.push(
            `${prefix}: anchorId "${anchorId}" is not valid for template "${templateId}" (allowed: ${validList}).`
          );
        }
        if (!labelIds.has(labelId)) {
          errors.push(
            `${prefix}: boardGoal.matches references unknown labelId "${labelId}".`
          );
        }
        if (usedLabelIds.has(labelId)) {
          errors.push(
            `${prefix}: labelId "${labelId}" is assigned to multiple anchors in boardGoal.matches.`
          );
        }
        usedLabelIds.add(labelId);
      }

      for (const extraAnchor of extraAnchorIds) {
        if (!isValidAnchorForTemplate(templateId, extraAnchor)) {
          errors.push(
            `${prefix}: extraAnchorIds contains "${extraAnchor}", which is not valid for template "${templateId}" (allowed: ${validList}).`
          );
        }
      }

      for (const trigger of stage.referee.misconceptionTriggers) {
        if (!isValidAnchorForTemplate(templateId, trigger.when.anchorId)) {
          errors.push(
            `${prefix}: misconceptionTrigger "${trigger.id}" references invalid anchorId "${trigger.when.anchorId}" for template "${templateId}".`
          );
        }
        if (!labelIds.has(trigger.when.labelId)) {
          errors.push(
            `${prefix}: misconceptionTrigger "${trigger.id}" references unknown labelId "${trigger.when.labelId}".`
          );
        }
      }
    }

    // Key 2 deterministic masteryCheck validation
    const trapIds = new Set(
      stage.playbook.trapCards
        .map((t) => t.id)
        .filter((id): id is string => Boolean(id))
    );
    const masteryCheck = stage.playbook.masteryCheck;
    if (masteryCheck.type === "MULTIPLE_CHOICE") {
      validateMultipleChoiceOptions(
        masteryCheck.options,
        `${prefix}: playbook.masteryCheck`,
        errors,
        trapIds
      );
    }

    if (stage.playbook.fluencyReps && stage.playbook.fluencyReps.length > 0) {
      const seenRepIds = new Set<string>();
      stage.playbook.fluencyReps.forEach((rep, rIdx) => {
        if (seenRepIds.has(rep.id)) {
          errors.push(
            `${prefix}: playbook.fluencyReps[${rIdx}] has duplicate id "${rep.id}".`
          );
        }
        seenRepIds.add(rep.id);
        if (rep.type === "MULTIPLE_CHOICE") {
          validateMultipleChoiceOptions(
            rep.options,
            `${prefix}: playbook.fluencyReps[${rIdx}]`,
            errors,
            trapIds
          );
        }
      });
    }

    // Video Peek timestamp validation against HUMAN_VIDEO intro clip bounds
    if (cartridge.introLesson?.type === "HUMAN_VIDEO") {
      const humanIntro = cartridge.introLesson;
      if (stage.playbook.videoPeekSec !== undefined) {
        validateVideoTimeBound(
          stage.playbook.videoPeekSec,
          humanIntro,
          `${prefix}: playbook.videoPeekSec`,
          errors
        );
      }
      stage.playbook.trapCards.forEach((tc, tIdx) => {
        if (tc.videoPeekSec !== undefined) {
          validateVideoTimeBound(
            tc.videoPeekSec,
            humanIntro,
            `${prefix}: playbook.trapCards[${tIdx}].videoPeekSec`,
            errors
          );
        }
      });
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
    case "BUCKET_CLASSIFIER": {
      const placements: Record<string, string> = {};
      for (const item of stage.config.items) {
        placements[item.id] = "deck";
      }
      return {
        primitive: "BUCKET_CLASSIFIER",
        placements,
        selectedItemId: null,
        showMisplacedHints: false,
      };
    }
    case "SEQUENCE_TRACK": {
      if (stage.config.layoutMode === "TIMELINE_RAIL") {
        const ids = stage.config.items.map((i) => i.id);
        const goalOrder =
          stage.referee.boardGoal.type === "EXACT_SEQUENCE_ORDER"
            ? stage.referee.boardGoal.orderedIds
            : null;
        // Avoid starting pre-solved if author listed items in solution order
        const alreadySolved =
          goalOrder &&
          goalOrder.length === ids.length &&
          goalOrder.every((id, idx) => id === ids[idx]);
        if (alreadySolved && ids.length >= 2) {
          const rotated = [...ids.slice(1), ids[0]];
          return {
            primitive: "SEQUENCE_TRACK",
            orderedIds: rotated,
            pinValues: {},
            selectedItemId: null,
            showSequenceHints: false,
          };
        }
        return {
          primitive: "SEQUENCE_TRACK",
          orderedIds: ids,
          pinValues: {},
          selectedItemId: null,
          showSequenceHints: false,
        };
      }
      const pinValues: Record<string, number> = {};
      for (const pin of stage.config.pins) {
        pinValues[pin.id] = pin.initialValue;
      }
      return {
        primitive: "SEQUENCE_TRACK",
        orderedIds: [],
        pinValues,
        selectedItemId: null,
        showSequenceHints: false,
      };
    }
    case "NODE_TREE_BUILDER": {
      if (stage.config.layoutMode === "FACTOR_TREE") {
        return {
          primitive: "NODE_TREE_BUILDER",
          nodes: {
            root: { id: "root", value: stage.config.rootValue },
          },
          rootId: "root",
          conceptParents: {},
          selectedNodeId: "root",
          showTreeHint: false,
        };
      }
      return {
        primitive: "NODE_TREE_BUILDER",
        nodes: {},
        rootId: "root",
        conceptParents: {},
        selectedNodeId: null,
        showTreeHint: false,
      };
    }
    case "HOTSPOT_CANVAS": {
      return {
        primitive: "HOTSPOT_CANVAS",
        placements: {},
        selectedLabelId: null,
        highlightUnmatched: false,
      };
    }
  }
}
