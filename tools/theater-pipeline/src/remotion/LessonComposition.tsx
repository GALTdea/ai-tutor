import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import { LessonCompositionProps } from "../types";
import { BeatScene } from "./BeatScene";
import { CoachMiaBadge } from "./CoachMiaBadge";
import { GridPaperBackground } from "./GridPaperBackground";

export function LessonComposition({
  hideCoachBadge = false,
  assetSlots,
  chimeStaticPath,
  beats,
  fps,
}: LessonCompositionProps) {
  return (
    <AbsoluteFill>
      <GridPaperBackground backgroundPlateUrl={assetSlots?.backgroundPlateUrl} />

      {beats.map((beat, idx) => {
        const holdFrames = Math.round((beat.holdAfterSec ?? 1.2) * fps);
        return (
          <Sequence
            key={beat.id}
            from={beat.startFrame}
            durationInFrames={beat.durationInFrames}
            name={beat.headline}
          >
            <AbsoluteFill style={{ padding: "24px 48px" }}>
              <BeatScene
                visual={beat.visual}
                beatDurationFrames={beat.durationInFrames}
                holdFrames={holdFrames}
                assetSlots={assetSlots}
              />
              {!hideCoachBadge && (
                <CoachMiaBadge pose={beat.coachPose} assetSlots={assetSlots} />
              )}
            </AbsoluteFill>
            <Audio src={staticFile(beat.audioStaticPath)} />
            {idx > 0 && chimeStaticPath && (
              <Audio src={staticFile(chimeStaticPath)} volume={0.3} />
            )}
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
}
