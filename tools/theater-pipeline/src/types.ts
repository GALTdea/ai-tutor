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
  assetSlots?: LayerAssetSlots;
  chimeStaticPath?: string;
  beats: TimedBeatRenderSpec[];
}
