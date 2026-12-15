import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BeatVisualScene, LayerAssetSlots } from "../types";
import { SnapCube, TenFrameGrid, TenRod } from "./MathManipulatives";
import {
  FractionBenchmarkTrapScene,
  FractionCrossGridScene,
  FractionLaserSlicerScene,
  FractionMismatchPuzzleScene,
  FractionPracticePreviewScene,
  FractionSuperpowerCardsScene,
  FractionSymbolicBridgeScene,
  FractionTrayCompareScene,
} from "./FractionEngineScenes";

export function BeatScene({
  visual,
  beatDurationFrames,
  holdFrames,
  assetSlots,
}: {
  visual: BeatVisualScene;
  beatDurationFrames: number;
  holdFrames: number;
  assetSlots?: LayerAssetSlots;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const activeMotionFrames = Math.max(30, beatDurationFrames - holdFrames);
  const progress = Math.max(0, Math.min(1, frame / activeMotionFrames));

  switch (visual.type) {
    case "CONCRETE_HOOK":
      return <ConcreteHookScene visual={visual} frame={frame} fps={fps} progress={progress} />;
    case "SNAP_CUBE_TRANSFER":
      return (
        <SnapCubeTransferScene
          visual={visual}
          frame={frame}
          fps={fps}
          progress={progress}
          assetSlots={assetSlots}
        />
      );
    case "TEN_FRAME_BUILDER":
      return (
        <TenFrameBuilderScene
          visual={visual}
          frame={frame}
          fps={fps}
          progress={progress}
        />
      );
    case "NUMBER_JUMP_BRIDGE":
      return (
        <NumberJumpBridgeScene
          visual={visual}
          frame={frame}
          fps={fps}
          progress={progress}
        />
      );
    case "SUMMARY_BADGE_CARD":
      return <SummaryBadgeScene visual={visual} frame={frame} fps={fps} progress={progress} />;
    case "FRACTION_TRAY_COMPARE":
      return (
        <FractionTrayCompareScene
          visual={visual}
          frame={frame}
          fps={fps}
          progress={progress}
          assetSlots={assetSlots}
        />
      );
    case "FRACTION_MISMATCH_PUZZLE":
      return (
        <FractionMismatchPuzzleScene
          visual={visual}
          frame={frame}
          fps={fps}
          progress={progress}
          assetSlots={assetSlots}
        />
      );
    case "FRACTION_SUPERPOWER_CARDS":
      return <FractionSuperpowerCardsScene visual={visual} frame={frame} fps={fps} />;
    case "FRACTION_LASER_SLICER":
      return (
        <FractionLaserSlicerScene
          visual={visual}
          progress={progress}
          assetSlots={assetSlots}
        />
      );
    case "FRACTION_CROSS_GRID":
      return (
        <FractionCrossGridScene
          visual={visual}
          progress={progress}
          assetSlots={assetSlots}
        />
      );
    case "FRACTION_BENCHMARK_TRAP":
      return (
        <FractionBenchmarkTrapScene
          visual={visual}
          frame={frame}
          fps={fps}
          progress={progress}
        />
      );
    case "FRACTION_SYMBOLIC_BRIDGE":
      return (
        <FractionSymbolicBridgeScene
          visual={visual}
          frame={frame}
          fps={fps}
          progress={progress}
          assetSlots={assetSlots}
        />
      );
    case "FRACTION_PRACTICE_PREVIEW":
      return (
        <FractionPracticePreviewScene
          visual={visual}
          frame={frame}
          fps={fps}
          assetSlots={assetSlots}
        />
      );
  }
}

function SceneHeader({ eyebrow, headline }: { eyebrow?: string; headline: string }) {
  return (
    <div style={{ textAlign: "center", marginBottom: 24 }}>
      {eyebrow && (
        <div
          style={{
            display: "inline-block",
            padding: "6px 16px",
            borderRadius: 999,
            backgroundColor: "#EEF2FF",
            color: "#4338CA",
            fontSize: 15,
            fontWeight: 900,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            marginBottom: 10,
          }}
        >
          {eyebrow}
        </div>
      )}
      <h1
        style={{
          margin: 0,
          fontSize: 42,
          fontWeight: 900,
          color: "#0F172A",
          letterSpacing: "-0.02em",
        }}
      >
        {headline}
      </h1>
    </div>
  );
}

function ConcreteHookScene({
  visual,
  frame,
  fps,
  progress,
}: {
  visual: Extract<BeatVisualScene, { type: "CONCRETE_HOOK" }>;
  frame: number;
  fps: number;
  progress: number;
}) {
  const cardEnter = spring({ frame, fps, config: { damping: 16, stiffness: 130 } });
  const rightEnter = spring({
    frame: Math.max(0, frame - 12),
    fps,
    config: { damping: 16, stiffness: 130 },
  });
  const qPop = spring({
    frame: Math.max(0, frame - Math.round(fps * 2.2)),
    fps,
    config: { damping: 14, stiffness: 140 },
  });

  const renderCard = (
    card: typeof visual.leftCard,
    anim: number
  ) => {
    const isIndigo = card.tone === "indigo";
    return (
      <div
        style={{
          flex: 1,
          padding: "28px 30px",
          borderRadius: 32,
          backgroundColor: "#FFFFFF",
          border: `3px solid ${isIndigo ? "#818CF8" : "#FBBF24"}`,
          boxShadow: "0 16px 36px rgba(15, 23, 42, 0.08)",
          textAlign: "center",
          transform: `translateY(${(1 - anim) * 28}px) scale(${0.94 + 0.06 * anim})`,
          opacity: anim,
        }}
      >
        <div
          style={{
            fontSize: 20,
            fontWeight: 900,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
            color: isIndigo ? "#4F46E5" : "#D97706",
          }}
        >
          {card.label}
        </div>
        <div
          style={{
            marginTop: 10,
            fontSize: 76,
            fontWeight: 900,
            color: "#0F172A",
            lineHeight: 1.05,
          }}
        >
          {card.value}
        </div>
        <div
          style={{
            marginTop: 8,
            fontSize: 22,
            fontWeight: 700,
            color: "#475569",
          }}
        >
          {card.sublabel}
        </div>
      </div>
    );
  };

  return (
    <div style={{ width: "100%", maxWidth: 1040, margin: "0 auto", paddingTop: 22 }}>
      <SceneHeader eyebrow={visual.eyebrow} headline={visual.headline} />
      <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
        {renderCard(visual.leftCard, cardEnter)}
        <div
          style={{
            fontSize: 54,
            fontWeight: 900,
            color: "#64748B",
            opacity: progress > 0.1 ? 1 : 0.3,
          }}
        >
          +
        </div>
        {renderCard(visual.rightCard, rightEnter)}
      </div>

      <div
        style={{
          marginTop: 34,
          marginInline: "auto",
          maxWidth: 780,
          padding: "18px 28px",
          borderRadius: 24,
          backgroundColor: "#FEF3C7",
          border: "2.5px solid #F59E0B",
          textAlign: "center",
          fontSize: 27,
          fontWeight: 900,
          color: "#78350F",
          boxShadow: "0 10px 24px rgba(245, 158, 11, 0.14)",
          opacity: qPop,
          transform: `translateY(${(1 - qPop) * 16}px)`,
        }}
      >
        {visual.questionBanner}
      </div>
    </div>
  );
}

function SnapCubeTransferScene({
  visual,
  frame,
  fps,
  progress,
  assetSlots,
}: {
  visual: Extract<BeatVisualScene, { type: "SNAP_CUBE_TRANSFER" }>;
  frame: number;
  fps: number;
  progress: number;
  assetSlots?: LayerAssetSlots;
}) {
  const transferDone = visual.transferCount > 0;
  // Slide happens cleanly between progress 0.34 and 0.68
  const rawSlide = interpolate(progress, [0.34, 0.68], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const slideEase = spring({
    frame: Math.max(0, Math.round(rawSlide * fps * 0.9)),
    fps,
    config: { damping: 18, stiffness: 130 },
  });
  const effectiveSlide = rawSlide > 0 ? slideEase : 0;
  const showAfter = !transferDone ? false : progress >= 0.66;

  const leftTens = Math.floor(visual.leftCount / 10);
  const leftOnes = visual.leftCount % 10;
  const rightTens = Math.floor(visual.rightCount / 10);
  const rightOnes = visual.rightCount % 10;

  const remainingRightOnes = Math.max(0, rightOnes - visual.transferCount);
  const completedLeftTen = transferDone && showAfter;

  const renderLooseColumn = (
    count: number,
    tone: "indigo" | "amber",
    fadedAfterTransfer = false
  ) => {
    const palette =
      tone === "indigo"
        ? { color: "#6366F1", border: "#3730A3", highlight: "#A5B4FC" }
        : { color: "#F59E0B", border: "#B45309", highlight: "#FDE68A" };
    return (
      <div style={{ display: "flex", flexDirection: "column-reverse", gap: 2, padding: 4 }}>
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            style={{
              opacity: fadedAfterTransfer ? 0.25 : 1,
            }}
          >
            <SnapCube
              size={20}
              color={palette.color}
              border={palette.border}
              highlight={palette.highlight}
              spriteUrl={
                tone === "indigo"
                  ? assetSlots?.leftCubeSpriteUrl
                  : assetSlots?.rightCubeSpriteUrl
              }
            />
          </div>
        ))}
      </div>
    );
  };

  return (
    <div style={{ width: "100%", maxWidth: 1080, margin: "0 auto", paddingTop: 18 }}>
      <SceneHeader headline={visual.headline} />

      <div style={{ position: "relative", display: "flex", alignItems: "stretch", gap: 36 }}>
        {/* Left Group */}
        <div
          style={{
            flex: 1,
            padding: "22px 24px",
            borderRadius: 30,
            backgroundColor: "#FFFFFF",
            border: completedLeftTen ? "3px solid #10B981" : "2.5px solid #818CF8",
            boxShadow: completedLeftTen
              ? "0 16px 34px rgba(16, 185, 129, 0.18)"
              : "0 12px 28px rgba(15, 23, 42, 0.06)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
            minHeight: 330,
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 900, color: "#1E1B4B" }}>
            {completedLeftTen
              ? `${visual.leftCount + visual.transferCount} (Friendly Ten!)`
              : visual.leftLabel}
          </div>

          <div style={{ display: "flex", alignItems: "flex-end", gap: 10 }}>
            {Array.from({ length: leftTens }).map((_, idx) => (
              <TenRod
                key={idx}
                tone={completedLeftTen ? "emerald" : "indigo"}
                glowing={completedLeftTen}
                spriteUrl={assetSlots?.leftCubeSpriteUrl}
              />
            ))}

            {/* Ones column + incoming transferred cubes */}
            {completedLeftTen && leftOnes + visual.transferCount === 10 ? (
              <TenRod tone="emerald" glowing spriteUrl={assetSlots?.rightCubeSpriteUrl} />
            ) : (
              <div style={{ display: "flex", flexDirection: "column-reverse", gap: 2, padding: 4 }}>
                {Array.from({ length: leftOnes }).map((_, idx) => (
                  <SnapCube
                    key={`l-${idx}`}
                    size={20}
                    color="#6366F1"
                    border="#3730A3"
                    highlight="#A5B4FC"
                    spriteUrl={assetSlots?.leftCubeSpriteUrl}
                  />
                ))}
                {transferDone &&
                  effectiveSlide > 0.05 &&
                  Array.from({ length: visual.transferCount }).map((_, idx) => (
                    <div
                      key={`in-${idx}`}
                      style={{
                        opacity: effectiveSlide,
                        transform: `translateX(${(1 - effectiveSlide) * 180}px) translateY(${
                          Math.sin(effectiveSlide * Math.PI) * -28
                        }px)`,
                      }}
                    >
                      <SnapCube
                        size={20}
                        color="#F59E0B"
                        border="#B45309"
                        highlight="#FDE68A"
                        spriteUrl={assetSlots?.rightCubeSpriteUrl}
                      />
                    </div>
                  ))}
              </div>
            )}
          </div>

          <div
            style={{
              fontSize: 32,
              fontWeight: 900,
              color: completedLeftTen ? "#047857" : "#4338CA",
            }}
          >
            {completedLeftTen ? visual.leftCount + visual.transferCount : visual.leftCount}
          </div>
        </div>

        {/* Center Plus / Arrow Indicator */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
          }}
        >
          {transferDone && rawSlide > 0 && rawSlide < 1 && (
            <div
              style={{
                padding: "8px 14px",
                borderRadius: 999,
                backgroundColor: "#FEF3C7",
                border: "2px solid #F59E0B",
                color: "#92400E",
                fontSize: 18,
                fontWeight: 900,
                whiteSpace: "nowrap",
              }}
            >
              ← Move {visual.transferCount}
            </div>
          )}
          <div style={{ fontSize: 52, fontWeight: 900, color: "#64748B" }}>+</div>
        </div>

        {/* Right Group */}
        <div
          style={{
            flex: 1,
            padding: "22px 24px",
            borderRadius: 30,
            backgroundColor: "#FFFFFF",
            border: "2.5px solid #FBBF24",
            boxShadow: "0 12px 28px rgba(15, 23, 42, 0.06)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
            minHeight: 330,
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 900, color: "#78350F" }}>
            {completedLeftTen
              ? `${visual.rightCount - visual.transferCount} Left`
              : visual.rightLabel}
          </div>

          <div style={{ display: "flex", alignItems: "flex-end", gap: 10 }}>
            {Array.from({ length: rightTens }).map((_, idx) => (
              <TenRod
                key={idx}
                tone="amber"
                spriteUrl={assetSlots?.rightCubeSpriteUrl}
              />
            ))}
            {renderLooseColumn(
              completedLeftTen ? remainingRightOnes : rightOnes,
              "amber"
            )}
          </div>

          <div style={{ fontSize: 32, fontWeight: 900, color: "#B45309" }}>
            {completedLeftTen
              ? visual.rightCount - visual.transferCount
              : visual.rightCount}
          </div>
        </div>
      </div>

      {/* Bottom Equation Pill */}
      <div
        style={{
          marginTop: 26,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 16,
        }}
      >
        <div
          style={{
            padding: "14px 32px",
            borderRadius: 22,
            backgroundColor: showAfter ? "#ECFDF5" : "#FFFFFF",
            border: showAfter ? "3px solid #10B981" : "2.5px solid #CBD5E1",
            fontSize: 34,
            fontWeight: 900,
            color: showAfter ? "#065F46" : "#0F172A",
            boxShadow: "0 10px 24px rgba(15, 23, 42, 0.06)",
            transform: `scale(${frame > 4 ? 1 : 0.96})`,
          }}
        >
          {showAfter ? visual.equationAfter : visual.equationBefore}
        </div>
        {visual.calloutNote && showAfter && (
          <div
            style={{
              padding: "12px 20px",
              borderRadius: 18,
              backgroundColor: "#EEF2FF",
              border: "2px solid #818CF8",
              fontSize: 20,
              fontWeight: 800,
              color: "#312E81",
            }}
          >
            {visual.calloutNote}
          </div>
        )}
      </div>
    </div>
  );
}

function TenFrameBuilderScene({
  visual,
  progress,
}: {
  visual: Extract<BeatVisualScene, { type: "TEN_FRAME_BUILDER" }>;
  frame: number;
  fps: number;
  progress: number;
}) {
  const slideFrac = interpolate(progress, [0.3, 0.65], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const showAfter = progress >= 0.65;

  return (
    <div style={{ width: "100%", maxWidth: 1060, margin: "0 auto", paddingTop: 44 }}>
      <SceneHeader eyebrow="Zoom In: Ten-Frames" headline={visual.headline} />

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 32,
        }}
      >
        <TenFrameGrid
          label="First Frame"
          baseCount={visual.frameACount}
          incomingCount={visual.transferCount}
          transferProgress={slideFrac}
          tone="indigo"
        />
        <div style={{ fontSize: 48, fontWeight: 900, color: "#64748B" }}>+</div>
        <TenFrameGrid
          label="Second Frame"
          baseCount={visual.frameBCount}
          outgoingCount={visual.transferCount}
          transferProgress={slideFrac}
          tone="amber"
        />
      </div>

      <div
        style={{
          marginTop: 32,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 16,
        }}
      >
        <div
          style={{
            padding: "14px 32px",
            borderRadius: 22,
            backgroundColor: showAfter ? "#ECFDF5" : "#FFFFFF",
            border: showAfter ? "3px solid #10B981" : "2.5px solid #CBD5E1",
            fontSize: 34,
            fontWeight: 900,
            color: showAfter ? "#065F46" : "#0F172A",
            boxShadow: "0 10px 24px rgba(15, 23, 42, 0.06)",
          }}
        >
          {showAfter ? visual.equationAfter : visual.equationBefore}
        </div>
        {visual.calloutNote && showAfter && (
          <div
            style={{
              padding: "12px 20px",
              borderRadius: 18,
              backgroundColor: "#FEF3C7",
              border: "2px solid #F59E0B",
              fontSize: 20,
              fontWeight: 900,
              color: "#92400E",
            }}
          >
            {visual.calloutNote}
          </div>
        )}
      </div>
    </div>
  );
}

function NumberJumpBridgeScene({
  visual,
  progress,
}: {
  visual: Extract<BeatVisualScene, { type: "NUMBER_JUMP_BRIDGE" }>;
  frame: number;
  fps: number;
  progress: number;
}) {
  const count = visual.jumps.length;
  const visibleCount = Math.min(
    count,
    Math.floor(
      interpolate(progress, [0.12, 0.78], [0, count + 0.99], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    )
  );

  const nodes = [visual.startValue, ...visual.jumps.map((j) => j.to)];
  const xStart = 120;
  const xEnd = 920;
  const stepWidth = (xEnd - xStart) / Math.max(1, nodes.length - 1);

  return (
    <div style={{ width: "100%", maxWidth: 1060, margin: "0 auto", paddingTop: 42 }}>
      <SceneHeader eyebrow="Mental Math Jump" headline={visual.headline} />

      <div
        style={{
          padding: "26px 30px",
          borderRadius: 32,
          backgroundColor: "#FFFFFF",
          border: "2.5px solid #CBD5E1",
          boxShadow: "0 14px 32px rgba(15, 23, 42, 0.07)",
        }}
      >
        <svg width="100%" viewBox="0 0 1040 280">
          {/* Base Number Line */}
          <line
            x1={70}
            y1={205}
            x2={970}
            y2={205}
            stroke="#94A3B8"
            strokeWidth={5}
            strokeLinecap="round"
          />

          {/* Jump Arcs */}
          {visual.jumps.map((j, idx) => {
            if (idx >= visibleCount) return null;
            const x1 = xStart + idx * stepWidth;
            const x2 = xStart + (idx + 1) * stepWidth;
            const mx = (x1 + x2) / 2;
            const arcY = 85;
            const stroke =
              j.tone === "amber"
                ? "#F59E0B"
                : j.tone === "emerald"
                  ? "#10B981"
                  : "#4F46E5";
            return (
              <g key={idx}>
                <path
                  d={`M ${x1} 188 Q ${mx} ${arcY} ${x2} 188`}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={6}
                  strokeLinecap="round"
                />
                <rect
                  x={mx - 52}
                  y={62}
                  width={104}
                  height={40}
                  rx={16}
                  fill={stroke}
                />
                <text
                  x={mx}
                  y={89}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize={22}
                  fontWeight={900}
                >
                  {j.deltaLabel}
                </text>
                <text
                  x={mx}
                  y={144}
                  textAnchor="middle"
                  fill="#475569"
                  fontSize={16}
                  fontWeight={800}
                >
                  {j.note}
                </text>
              </g>
            );
          })}

          {/* Value Nodes */}
          {nodes.map((val, idx) => {
            const visible = idx <= visibleCount;
            const cx = xStart + idx * stepWidth;
            const isFinal = idx === nodes.length - 1 && visible;
            return (
              <g key={idx} opacity={visible ? 1 : 0.22}>
                <circle
                  cx={cx}
                  cy={205}
                  r={isFinal ? 24 : 18}
                  fill={isFinal ? "#10B981" : idx === 0 ? "#4F46E5" : "#FFFFFF"}
                  stroke={isFinal ? "#047857" : "#4F46E5"}
                  strokeWidth={5}
                />
                <text
                  x={cx}
                  y={258}
                  textAnchor="middle"
                  fill={isFinal ? "#065F46" : "#0F172A"}
                  fontSize={28}
                  fontWeight={900}
                >
                  {val}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div style={{ marginTop: 26, textAlign: "center" }}>
        <div
          style={{
            display: "inline-block",
            padding: "14px 34px",
            borderRadius: 22,
            backgroundColor: visibleCount === count ? "#ECFDF5" : "#FFFFFF",
            border: visibleCount === count ? "3px solid #10B981" : "2.5px solid #CBD5E1",
            fontSize: 32,
            fontWeight: 900,
            color: visibleCount === count ? "#065F46" : "#0F172A",
          }}
        >
          {visual.targetEquation}
        </div>
      </div>
    </div>
  );
}

function SummaryBadgeScene({
  visual,
  frame,
  fps,
  progress,
}: {
  visual: Extract<BeatVisualScene, { type: "SUMMARY_BADGE_CARD" }>;
  frame: number;
  fps: number;
  progress: number;
}) {
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 130 } });

  return (
    <div style={{ width: "100%", maxWidth: 960, margin: "0 auto", paddingTop: 46 }}>
      <SceneHeader eyebrow={visual.eyebrow} headline={visual.superpowerTitle} />

      <div
        style={{
          padding: "28px 34px",
          borderRadius: 34,
          backgroundColor: "#FFFFFF",
          border: "3px solid #6366F1",
          boxShadow: "0 18px 40px rgba(79, 70, 229, 0.14)",
          textAlign: "center",
          transform: `scale(${0.92 + 0.08 * pop})`,
        }}
      >
        <div
          style={{
            fontSize: 30,
            fontWeight: 900,
            color: "#1E1B4B",
          }}
        >
          {visual.ruleLine}
        </div>

        <div
          style={{
            marginTop: 22,
            display: "flex",
            justifyContent: "center",
            gap: 16,
            flexWrap: "wrap",
          }}
        >
          {visual.examples.map((ex, i) => {
            const visible = progress >= 0.15 + i * 0.18;
            return (
              <div
                key={i}
                style={{
                  padding: "12px 22px",
                  borderRadius: 18,
                  backgroundColor: "#ECFDF5",
                  border: "2px solid #10B981",
                  fontSize: 24,
                  fontWeight: 900,
                  color: "#065F46",
                  opacity: visible ? 1 : 0,
                  transform: `translateY(${visible ? 0 : 10}px)`,
                }}
              >
                {ex}
              </div>
            );
          })}
        </div>

        <div
          style={{
            marginTop: 24,
            padding: "14px 22px",
            borderRadius: 20,
            backgroundColor: "#FEF3C7",
            border: "2px solid #F59E0B",
            fontSize: 22,
            fontWeight: 900,
            color: "#78350F",
          }}
        >
          {visual.bridgePrompt}
        </div>
      </div>
    </div>
  );
}
