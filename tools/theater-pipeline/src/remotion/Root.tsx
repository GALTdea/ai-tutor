import React from "react";
import { Composition } from "remotion";
import { LessonComposition } from "./LessonComposition";
import { LessonCompositionProps } from "../types";

const DEFAULT_PROPS: LessonCompositionProps = {
  moduleId: "nb-00-number-sense-superpower",
  title: "Number Sense Superpower",
  fps: 30,
  width: 1280,
  height: 720,
  beats: [],
};

export function RemotionRoot() {
  return (
    <Composition
      id="WonderMathLesson"
      component={LessonComposition}
      durationInFrames={900}
      fps={30}
      width={1280}
      height={720}
      defaultProps={DEFAULT_PROPS}
      calculateMetadata={({ props }) => {
        const totalFrames = props.beats.reduce(
          (acc, b) => Math.max(acc, b.startFrame + b.durationInFrames),
          90
        );
        return {
          durationInFrames: totalFrames,
          fps: props.fps,
          width: props.width,
          height: props.height,
        };
      }}
    />
  );
}
