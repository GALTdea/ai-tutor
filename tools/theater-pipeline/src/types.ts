export type CoachPose = "encouraging" | "thinking" | "celebrating" | "pointing";

/**
 * Named asset slots allow swapping procedural SVG layers for
 * Nano Banana 3 layer-decomposed PNGs or SVGs without editing Remotion scene code.
 */
export interface LayerAssetSlots {
  backgroundPlateUrl?: string;
  coachPoses?: Partial<Record<CoachPose, string>>;
  leftCubeSpriteUrl?: string;
  rightCubeSpriteUrl?: string;
  badgeIconUrl?: string;
  traySpriteUrl?: string;
  cobaltTileSpriteUrl?: string;
  amberTileSpriteUrl?: string;
}

export interface FractionCardMetric {
  label: string;
  fraction: string;
  detail: string;
  tone: "cobalt" | "amber" | "emerald";
}

export type BeatVisualScene =
  | {
      type: "CONCRETE_HOOK";
      eyebrow: string;
      headline: string;
      leftCard: { label: string; value: string; sublabel: string; tone: "indigo" | "amber" };
      rightCard: { label: string; value: string; sublabel: string; tone: "indigo" | "amber" };
      questionBanner: string;
    }
  | {
      type: "SNAP_CUBE_TRANSFER";
      headline: string;
      leftCount: number;
      rightCount: number;
      transferCount: number;
      leftLabel: string;
      rightLabel: string;
      equationBefore: string;
      equationAfter: string;
      calloutNote?: string;
    }
  | {
      type: "TEN_FRAME_BUILDER";
      headline: string;
      frameACount: number;
      frameBCount: number;
      transferCount: number;
      equationBefore: string;
      equationAfter: string;
      calloutNote?: string;
    }
  | {
      type: "NUMBER_JUMP_BRIDGE";
      headline: string;
      startValue: number;
      targetEquation: string;
      jumps: Array<{
        from: number;
        to: number;
        deltaLabel: string;
        note: string;
        tone: "amber" | "indigo" | "emerald";
      }>;
    }
  | {
      type: "SUMMARY_BADGE_CARD";
      eyebrow: string;
      superpowerTitle: string;
      ruleLine: string;
      examples: string[];
      bridgePrompt: string;
    }
  | {
      type: "FRACTION_TRAY_COMPARE";
      eyebrow: string;
      headline: string;
      leftTrayTitle: string;
      leftNumerator: number;
      leftDenominator: number;
      leftTag: string;
      rightTrayTitle: string;
      rightNumerator: number;
      rightDenominator: number;
      rightTag: string;
      showFractions?: boolean;
      footerNote: string;
    }
  | {
      type: "FRACTION_MISMATCH_PUZZLE";
      eyebrow: string;
      headline: string;
      leftNumerator: number;
      leftDenominator: number;
      rightNumerator: number;
      rightDenominator: number;
      targetLabel: string;
      questionBadge: string;
    }
  | {
      type: "FRACTION_SUPERPOWER_CARDS";
      eyebrow: string;
      headline: string;
      cards: [
        { title: string; badge: string; visualType: "MEASURING_CUPS" | "PERCENT_GRID" | "RATIO_SCALE"; caption: string },
        { title: string; badge: string; visualType: "MEASURING_CUPS" | "PERCENT_GRID" | "RATIO_SCALE"; caption: string },
        { title: string; badge: string; visualType: "MEASURING_CUPS" | "PERCENT_GRID" | "RATIO_SCALE"; caption: string },
      ];
    }
  | {
      type: "FRACTION_LASER_SLICER";
      eyebrow: string;
      headline: string;
      baseNumerator: number;
      baseDenominator: number;
      cutStages: Array<{ multiplier: number; label: string }>;
      rulerNote: string;
      predictionBanner?: string;
    }
  | {
      type: "FRACTION_CROSS_GRID";
      eyebrow: string;
      headline: string;
      leftNumerator: number;
      leftDenominator: number;
      rightNumerator: number;
      rightDenominator: number;
      combinedEquation: string;
      gridNote: string;
    }
  | {
      type: "FRACTION_BENCHMARK_TRAP";
      eyebrow: string;
      headline: string;
      flawedEquation: string;
      benchmarkValue: string;
      leftCompareLabel: string;
      trapCompareLabel: string;
      questionBanner: string;
    }
  | {
      type: "FRACTION_SYMBOLIC_BRIDGE";
      eyebrow: string;
      headline: string;
      baseFraction: string;
      scaleFraction: string;
      resultFraction: string;
      wholeNote: string;
      gridRows: number;
      gridCols: number;
      shadedCols: number;
    }
  | {
      type: "FRACTION_PRACTICE_PREVIEW";
      eyebrow: string;
      headline: string;
      leftFraction: string;
      rightFraction: string;
      promptLine: string;
      stageChips: string[];
    };

export interface LessonBeatSpec {
  id: string;
  headline: string;
  narration: string;
  visualSummary: string;
  coachPose: CoachPose;
  holdAfterSec?: number;
  visual: BeatVisualScene;
}

export interface LessonCheckpointDraft {
  id: string;
  afterBeatId: string;
  offsetFromBeatEndSec?: number;
  question: string;
  options: Array<{
    id: string;
    label: string;
    isCorrect: boolean;
    trapId?: string;
  }>;
}

export interface LessonScriptSpec {
  moduleId: string;
  title: string;
  hideCoachBadge?: boolean;
  sharedAssetFolder?: "fraction-engine";
  assetSlots?: LayerAssetSlots;
  beats: LessonBeatSpec[];
  checkpoints: LessonCheckpointDraft[];
}

export interface TimedBeatRenderSpec extends LessonBeatSpec {
  audioStaticPath: string;
  startSec: number;
  endSec: number;
  startFrame: number;
  durationInFrames: number;
  audioDurationSec: number;
}

export interface LessonCompositionProps extends Record<string, unknown> {
  moduleId: string;
  title: string;
  fps: number;
  width: number;
  height: number;
  hideCoachBadge?: boolean;
  assetSlots?: LayerAssetSlots;
  chimeStaticPath?: string;
  beats: TimedBeatRenderSpec[];
}
