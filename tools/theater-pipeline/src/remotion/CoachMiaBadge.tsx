import React from "react";
import { Img, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { CoachPose, LayerAssetSlots } from "../types";

const POSE_STYLES: Record<
  CoachPose,
  { bg: string; border: string; badge: string; mouthPath: string; eyeStyle: "happy" | "think" | "cheer" | "focus" }
> = {
  encouraging: {
    bg: "#EEF2FF",
    border: "#6366F1",
    badge: "Coach Mia",
    mouthPath: "M 22 36 Q 30 43 38 36",
    eyeStyle: "happy",
  },
  thinking: {
    bg: "#FEF3C7",
    border: "#F59E0B",
    badge: "Coach Mia · Hmm?",
    mouthPath: "M 25 37 Q 30 35 35 37",
    eyeStyle: "think",
  },
  celebrating: {
    bg: "#D1FAE5",
    border: "#10B981",
    badge: "Coach Mia · Nice!",
    mouthPath: "M 21 34 Q 30 45 39 34",
    eyeStyle: "cheer",
  },
  pointing: {
    bg: "#E0F2FE",
    border: "#0EA5E9",
    badge: "Coach Mia · Look!",
    mouthPath: "M 23 36 Q 30 41 37 36",
    eyeStyle: "focus",
  },
};

export function CoachMiaBadge({
  pose,
  assetSlots,
}: {
  pose: CoachPose;
  assetSlots?: LayerAssetSlots;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 16, stiffness: 160 } });
  const bob = Math.sin(frame / 18) * 2.5;
  const style = POSE_STYLES[pose];
  const customPoseUrl = assetSlots?.coachPoses?.[pose];

  return (
    <div
      style={{
        position: "absolute",
        left: 24,
        bottom: 20,
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "8px 14px 8px 8px",
        borderRadius: 22,
        backgroundColor: "rgba(255, 255, 255, 0.96)",
        border: `2.5px solid ${style.border}`,
        boxShadow: "0 10px 24px rgba(15, 23, 42, 0.08)",
        transform: `scale(${0.84 + 0.06 * pop}) translateY(${bob}px)`,
        transformOrigin: "bottom left",
      }}
    >
      {customPoseUrl ? (
        <Img
          src={
            customPoseUrl.startsWith("http")
              ? customPoseUrl
              : staticFile(customPoseUrl)
          }
          style={{ width: 58, height: 58, objectFit: "contain", borderRadius: 16 }}
        />
      ) : (
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 18,
            backgroundColor: style.bg,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <svg width="56" height="56" viewBox="0 0 60 60">
            {/* Warm hair */}
            <circle cx="30" cy="28" r="19" fill="#4338CA" />
            {/* Face */}
            <circle cx="30" cy="30" r="15" fill="#FDE68A" />
            {/* Hair swoop */}
            <path d="M 15 26 Q 26 12 45 24 Q 36 17 15 26 Z" fill="#312E81" />
            {/* Eyes */}
            {style.eyeStyle === "cheer" ? (
              <>
                <path d="M 21 28 Q 24 24 27 28" stroke="#1E293B" strokeWidth="2.4" fill="none" strokeLinecap="round" />
                <path d="M 33 28 Q 36 24 39 28" stroke="#1E293B" strokeWidth="2.4" fill="none" strokeLinecap="round" />
              </>
            ) : (
              <>
                <circle cx="24" cy="28" r="2.3" fill="#1E293B" />
                <circle cx="36" cy="28" r="2.3" fill="#1E293B" />
              </>
            )}
            {/* Rosy cheeks */}
            <circle cx="20" cy="33" r="2.3" fill="#FB7185" opacity="0.45" />
            <circle cx="40" cy="33" r="2.3" fill="#FB7185" opacity="0.45" />
            {/* Smile */}
            <path
              d={style.mouthPath}
              stroke="#1E293B"
              strokeWidth="2.4"
              fill="none"
              strokeLinecap="round"
            />
          </svg>
        </div>
      )}

      <div>
        <div
          style={{
            fontSize: 13,
            fontWeight: 900,
            letterSpacing: "0.04em",
            textTransform: "uppercase",
            color: style.border,
          }}
        >
          {style.badge}
        </div>
        <div
          style={{
            fontSize: 15,
            fontWeight: 800,
            color: "#334155",
            marginTop: 2,
          }}
        >
          WonderMath Studio
        </div>
      </div>
    </div>
  );
}
