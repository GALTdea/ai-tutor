import React from "react";
import { Img, interpolate, spring, staticFile } from "remotion";
import { BeatVisualScene, LayerAssetSlots } from "../types";

function resolveAssetSrc(url?: string): string | undefined {
  if (!url) return undefined;
  return url.startsWith("http") ? url : staticFile(url);
}

function SceneEyebrowAndTitle({
  eyebrow,
  headline,
}: {
  eyebrow?: string;
  headline: string;
}) {
  return (
    <div style={{ textAlign: "center", marginBottom: 16 }}>
      {eyebrow && (
        <div
          style={{
            display: "inline-block",
            padding: "5px 15px",
            borderRadius: 999,
            backgroundColor: "#EEF2FF",
            border: "1.5px solid #C7D2FE",
            color: "#3730A3",
            fontSize: 14,
            fontWeight: 900,
            letterSpacing: "0.07em",
            textTransform: "uppercase",
            marginBottom: 8,
          }}
        >
          {eyebrow}
        </div>
      )}
      <h1
        style={{
          margin: 0,
          fontSize: 38,
          fontWeight: 900,
          color: "#0F172A",
          letterSpacing: "-0.02em",
          lineHeight: 1.12,
        }}
      >
        {headline}
      </h1>
    </div>
  );
}

/**
 * Reusable Brass Whole Tray powered by `brass_whole_tray.png` (2720x1530 RGBA)
 * with a clean brushed-brass SVG/CSS fallback if the sprite is absent.
 */
function BrassWholeTray({
  width,
  height,
  assetSlots,
  children,
}: {
  width: number;
  height: number;
  assetSlots?: LayerAssetSlots;
  children: React.ReactNode;
}) {
  const traySrc = resolveAssetSrc(assetSlots?.traySpriteUrl);

  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        flexShrink: 0,
      }}
    >
      {traySrc ? (
        <Img
          src={traySrc}
          style={{
            position: "absolute",
            left: "-16.67%",
            top: "-75.4%",
            width: "133.34%",
            height: "250.6%",
            maxWidth: "none",
            maxHeight: "none",
            pointerEvents: "none",
          }}
        />
      ) : (
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 20,
            background: "linear-gradient(145deg, #D5BA7A 0%, #B38F46 50%, #D9C082 100%)",
            boxShadow: "0 14px 28px rgba(15, 23, 42, 0.14), inset 0 2px 2px rgba(255,255,255,0.65)",
            padding: 10,
          }}
        >
          <div
            style={{
              width: "100%",
              height: "100%",
              borderRadius: 12,
              backgroundColor: "#FBF8F1",
              boxShadow: "inset 0 4px 10px rgba(15, 23, 42, 0.12)",
            }}
          />
        </div>
      )}

      {/* Interior cavity aligned flush to the brass rim */}
      <div
        style={{
          position: "absolute",
          left: "2.8%",
          right: "2.8%",
          top: "11.5%",
          bottom: "13.5%",
          borderRadius: 10,
          overflow: "hidden",
          display: "flex",
        }}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Reusable Frosted Acrylic Tile powered by `acrylic_bar_thirds.png` (cobalt)
 * and `acrylic_bar_fourths.png` (amber), with crisp SVG/CSS fallbacks.
 */
function AcrylicSpriteLayer({
  tone,
  assetSlots,
  opacity = 1,
}: {
  tone: "cobalt" | "amber" | "emerald";
  assetSlots?: LayerAssetSlots;
  opacity?: number;
}) {
  const src =
    tone === "cobalt"
      ? resolveAssetSrc(assetSlots?.cobaltTileSpriteUrl)
      : tone === "amber"
      ? resolveAssetSrc(assetSlots?.amberTileSpriteUrl)
      : undefined;

  if (src && tone === "cobalt") {
    return (
      <div style={{ position: "absolute", inset: 0, overflow: "hidden", opacity }}>
        <Img
          src={src}
          style={{
            position: "absolute",
            width: "150.2%",
            height: "280.1%",
            left: "-25.1%",
            top: "-90.06%",
            maxWidth: "none",
            maxHeight: "none",
          }}
        />
      </div>
    );
  }

  if (src && tone === "amber") {
    return (
      <div style={{ position: "absolute", inset: 0, overflow: "hidden", opacity }}>
        <Img
          src={src}
          style={{
            position: "absolute",
            width: "166.7%",
            height: "166.7%",
            left: "-33.33%",
            top: "-33.33%",
            maxWidth: "none",
            maxHeight: "none",
          }}
        />
      </div>
    );
  }

  const palette =
    tone === "cobalt"
      ? "linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)"
      : tone === "amber"
      ? "linear-gradient(135deg, #FBBF24 0%, #D97706 100%)"
      : "linear-gradient(135deg, #34D399 0%, #059669 100%)";

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: palette,
        boxShadow: "inset 0 2px 4px rgba(255,255,255,0.45), inset 0 -3px 6px rgba(15,23,42,0.18)",
        opacity,
      }}
    />
  );
}

function FractionBarInsideTray({
  cols,
  rows = 1,
  filledCount,
  tone,
  assetSlots,
  laserLineProgress = 0,
  fillOrder = "col",
  labelOverride,
  subLabel,
}: {
  cols: number;
  rows?: number;
  filledCount: number;
  tone: "cobalt" | "amber";
  assetSlots?: LayerAssetSlots;
  laserLineProgress?: number;
  fillOrder?: "col" | "row";
  labelOverride?: string;
  subLabel?: string;
}) {
  const totalCells = cols * rows;
  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      {/* Base grid cells */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gridTemplateRows: `repeat(${rows}, 1fr)`,
          width: "100%",
          height: "100%",
        }}
      >
        {Array.from({ length: totalCells }).map((_, idx) => {
          const col = idx % cols;
          const row = Math.floor(idx / cols);
          const orderedIndex =
            fillOrder === "row" ? idx : col * rows + row;
          const isFilled = orderedIndex < filledCount;
          return (
            <div
              key={idx}
              style={{
                position: "relative",
                borderRight: col < cols - 1 ? "2.5px solid rgba(255,255,255,0.85)" : undefined,
                borderBottom: row < rows - 1 ? "2.5px solid rgba(255,255,255,0.85)" : undefined,
                backgroundColor: isFilled ? "transparent" : "rgba(241, 245, 249, 0.65)",
              }}
            >
              {isFilled && <AcrylicSpriteLayer tone={tone} assetSlots={assetSlots} opacity={0.94} />}
              {isFilled && (
                <div
                  style={{
                    position: "relative",
                    zIndex: 2,
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#FFFFFF",
                    fontSize: rows > 1 || cols > 4 ? 17 : 22,
                    fontWeight: 900,
                    textShadow: "0 1px 4px rgba(15, 23, 42, 0.45)",
                  }}
                >
                  {labelOverride ?? `1/${totalCells}`}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Horizontal SVG laser-cut lines (column-based bars sliced horizontally) */}
      {fillOrder === "col" && rows > 1 && laserLineProgress > 0 && (
        <svg
          viewBox="0 0 1000 300"
          preserveAspectRatio="none"
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 4 }}
        >
          {Array.from({ length: rows - 1 }).map((_, rIdx) => {
            const y = ((rIdx + 1) / rows) * 300;
            const cutX = Math.max(0, Math.min(1000, laserLineProgress * 1000));
            return (
              <g key={rIdx}>
                <line
                  x1={0}
                  y1={y}
                  x2={cutX}
                  y2={y}
                  stroke="#06B6D4"
                  strokeWidth={5}
                  strokeLinecap="round"
                />
                {laserLineProgress < 0.98 && (
                  <circle cx={cutX} cy={y} r={8} fill="#22D3EE" />
                )}
              </g>
            );
          })}
        </svg>
      )}

      {/* Vertical SVG laser-cut lines (row-based bars sliced vertically) */}
      {fillOrder === "row" && cols > 1 && laserLineProgress > 0 && (
        <svg
          viewBox="0 0 1000 300"
          preserveAspectRatio="none"
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 4 }}
        >
          {Array.from({ length: cols - 1 }).map((_, cIdx) => {
            const x = ((cIdx + 1) / cols) * 1000;
            const cutY = Math.max(0, Math.min(300, laserLineProgress * 300));
            return (
              <g key={cIdx}>
                <line
                  x1={x}
                  y1={0}
                  x2={x}
                  y2={cutY}
                  stroke="#06B6D4"
                  strokeWidth={5}
                  strokeLinecap="round"
                />
                {laserLineProgress < 0.98 && (
                  <circle cx={x} cy={cutY} r={8} fill="#22D3EE" />
                )}
              </g>
            );
          })}
        </svg>
      )}

      {subLabel && (
        <div
          style={{
            position: "absolute",
            right: 10,
            bottom: 8,
            zIndex: 5,
            padding: "3px 10px",
            borderRadius: 999,
            backgroundColor: "rgba(15, 23, 42, 0.78)",
            color: "#FFFFFF",
            fontSize: 13,
            fontWeight: 800,
          }}
        >
          {subLabel}
        </div>
      )}
    </div>
  );
}

export function FractionTrayCompareScene({
  visual,
  frame,
  fps,
  progress,
  assetSlots,
}: {
  visual: Extract<BeatVisualScene, { type: "FRACTION_TRAY_COMPARE" }>;
  frame: number;
  fps: number;
  progress: number;
  assetSlots?: LayerAssetSlots;
}) {
  const topEnter = spring({ frame, fps, config: { damping: 16, stiffness: 130 } });
  const botEnter = spring({
    frame: Math.max(0, frame - 14),
    fps,
    config: { damping: 16, stiffness: 130 },
  });
  const braceAlpha = interpolate(progress, [0.55, 0.85], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", justifyContent: "center" }}>
      <SceneEyebrowAndTitle eyebrow={visual.eyebrow} headline={visual.headline} />

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
        {/* Tray 1: Thirds */}
        <div
          style={{
            width: 920,
            opacity: topEnter,
            transform: `translateY(${(1 - topEnter) * 20}px)`,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
            <span style={{ fontSize: 20, fontWeight: 900, color: "#1D4ED8" }}>
              {visual.leftTrayTitle}
            </span>
            <span
              style={{
                padding: "4px 12px",
                borderRadius: 999,
                backgroundColor: "#DBEAFE",
                color: "#1E40AF",
                fontSize: 15,
                fontWeight: 900,
              }}
            >
              {visual.leftTag}
            </span>
          </div>
          <BrassWholeTray width={920} height={148} assetSlots={assetSlots}>
            <FractionBarInsideTray
              cols={visual.leftDenominator}
              filledCount={visual.leftNumerator}
              tone="cobalt"
              assetSlots={assetSlots}
              labelOverride={visual.showFractions ? undefined : "1 Third"}
            />
          </BrassWholeTray>
        </div>

        {/* Tray 2: Fourths */}
        <div
          style={{
            width: 920,
            opacity: botEnter,
            transform: `translateY(${(1 - botEnter) * 20}px)`,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
            <span style={{ fontSize: 20, fontWeight: 900, color: "#B45309" }}>
              {visual.rightTrayTitle}
            </span>
            <span
              style={{
                padding: "4px 12px",
                borderRadius: 999,
                backgroundColor: "#FEF3C7",
                color: "#92400E",
                fontSize: 15,
                fontWeight: 900,
              }}
            >
              {visual.rightTag}
            </span>
          </div>
          <BrassWholeTray width={920} height={148} assetSlots={assetSlots}>
            <FractionBarInsideTray
              cols={visual.rightDenominator}
              filledCount={visual.rightNumerator}
              tone="amber"
              assetSlots={assetSlots}
              labelOverride={visual.showFractions ? undefined : "1 Fourth"}
            />
          </BrassWholeTray>
        </div>

        {/* Matching whole ruler footer */}
        <div
          style={{
            opacity: braceAlpha,
            marginTop: 4,
            width: 920,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 14,
            padding: "10px 24px",
            borderRadius: 18,
            backgroundColor: "#FFFFFF",
            border: "2.5px solid #D97706",
            boxShadow: "0 8px 20px rgba(15, 23, 42, 0.07)",
          }}
        >
          <span style={{ fontSize: 20, fontWeight: 900, color: "#0F172A" }}>
            ↔ {visual.footerNote}
          </span>
        </div>
      </div>
    </div>
  );
}

export function FractionMismatchPuzzleScene({
  visual,
  frame,
  fps,
  progress,
  assetSlots,
}: {
  visual: Extract<BeatVisualScene, { type: "FRACTION_MISMATCH_PUZZLE" }>;
  frame: number;
  fps: number;
  progress: number;
  assetSlots?: LayerAssetSlots;
}) {
  const slideProgress = spring({
    frame: Math.max(0, frame - Math.round(fps * 1.1)),
    fps,
    config: { damping: 16, stiffness: 120 },
  });

  const qPop = spring({
    frame: Math.max(0, frame - Math.round(fps * 2.4)),
    fps,
    config: { damping: 14, stiffness: 150 },
  });

  const leftFracPct = (visual.leftNumerator / visual.leftDenominator) * 100;
  const rightFracPct = (visual.rightNumerator / visual.rightDenominator) * 100;
  const seamAlertOpacity = interpolate(progress, [0.45, 0.72], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", justifyContent: "center" }}>
      <SceneEyebrowAndTitle eyebrow={visual.eyebrow} headline={visual.headline} />

      {/* Top row: Incoming 2/3 cobalt + 1/4 amber cards */}
      <div style={{ display: "flex", justifyContent: "center", gap: 28, marginBottom: 24 }}>
        <div
          style={{
            width: 390,
            padding: "14px 20px",
            borderRadius: 24,
            backgroundColor: "#FFFFFF",
            border: "2.5px solid #93C5FD",
            boxShadow: "0 10px 24px rgba(15,23,42,0.06)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 18, fontWeight: 900, color: "#1D4ED8" }}>Cobalt Thirds</span>
            <span style={{ fontSize: 28, fontWeight: 900, color: "#1E40AF" }}>
              {visual.leftNumerator}/{visual.leftDenominator}
            </span>
          </div>
          <div style={{ height: 56, borderRadius: 12, overflow: "hidden", display: "flex", backgroundColor: "#EFF6FF" }}>
            {Array.from({ length: visual.leftDenominator }).map((_, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  position: "relative",
                  borderRight: i < visual.leftDenominator - 1 ? "2px solid #FFFFFF" : undefined,
                }}
              >
                {i < visual.leftNumerator && (
                  <AcrylicSpriteLayer tone="cobalt" assetSlots={assetSlots} />
                )}
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", fontSize: 44, fontWeight: 900, color: "#64748B" }}>
          +
        </div>

        <div
          style={{
            width: 390,
            padding: "14px 20px",
            borderRadius: 24,
            backgroundColor: "#FFFFFF",
            border: "2.5px solid #FCD34D",
            boxShadow: "0 10px 24px rgba(15,23,42,0.06)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 18, fontWeight: 900, color: "#B45309" }}>Amber Fourths</span>
            <span style={{ fontSize: 28, fontWeight: 900, color: "#92400E" }}>
              {visual.rightNumerator}/{visual.rightDenominator}
            </span>
          </div>
          <div style={{ height: 56, borderRadius: 12, overflow: "hidden", display: "flex", backgroundColor: "#FFFBEB" }}>
            {Array.from({ length: visual.rightDenominator }).map((_, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  position: "relative",
                  borderRight: i < visual.rightDenominator - 1 ? "2px solid #FFFFFF" : undefined,
                }}
              >
                {i < visual.rightNumerator && (
                  <AcrylicSpriteLayer tone="amber" assetSlots={assetSlots} />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom target brass tray with unequal seam */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
        <div style={{ fontSize: 18, fontWeight: 900, color: "#475569", textTransform: "uppercase", letterSpacing: "0.06em" }}>
          {visual.targetLabel}
        </div>

        <div style={{ position: "relative" }}>
          <BrassWholeTray width={920} height={154} assetSlots={assetSlots}>
            <div style={{ position: "relative", width: "100%", height: "100%", display: "flex" }}>
              {/* Cobalt 2/3 sliding in from left */}
              <div
                style={{
                  width: `${leftFracPct}%`,
                  height: "100%",
                  display: "flex",
                  transform: `translateX(${(1 - slideProgress) * -90}px)`,
                  opacity: slideProgress,
                }}
              >
                {Array.from({ length: visual.leftNumerator }).map((_, idx) => (
                  <div
                    key={idx}
                    style={{
                      flex: 1,
                      position: "relative",
                      borderRight: "2.5px solid rgba(255,255,255,0.85)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <AcrylicSpriteLayer tone="cobalt" assetSlots={assetSlots} />
                    <span style={{ position: "relative", zIndex: 2, color: "#FFF", fontWeight: 900, fontSize: 22 }}>
                      1/{visual.leftDenominator}
                    </span>
                  </div>
                ))}
              </div>

              {/* Amber 1/4 sliding in from right */}
              <div
                style={{
                  width: `${rightFracPct}%`,
                  height: "100%",
                  position: "relative",
                  transform: `translateX(${(1 - slideProgress) * 90}px)`,
                  opacity: slideProgress,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <AcrylicSpriteLayer tone="amber" assetSlots={assetSlots} />
                <span style={{ position: "relative", zIndex: 2, color: "#FFF", fontWeight: 900, fontSize: 22 }}>
                  1/{visual.rightDenominator}
                </span>
              </div>

              {/* Jagged mismatch seam line */}
              <div
                style={{
                  position: "absolute",
                  left: `${leftFracPct}%`,
                  top: -4,
                  bottom: -4,
                  width: 6,
                  transform: "translateX(-50%)",
                  backgroundColor: "#F43F5E",
                  boxShadow: "0 0 12px rgba(244,63,94,0.65)",
                  opacity: seamAlertOpacity,
                  zIndex: 6,
                }}
              />
            </div>
          </BrassWholeTray>

          {/* Pulsing "?" badge over seam */}
          <div
            style={{
              position: "absolute",
              left: `${leftFracPct}%`,
              top: -22,
              transform: `translateX(-50%) scale(${0.6 + 0.4 * qPop})`,
              opacity: qPop,
              padding: "6px 16px",
              borderRadius: 999,
              backgroundColor: "#E11D48",
              color: "#FFFFFF",
              fontSize: 16,
              fontWeight: 900,
              boxShadow: "0 8px 18px rgba(225,29,72,0.35)",
              whiteSpace: "nowrap",
              zIndex: 10,
            }}
          >
            ⚠️ Unequal Seam · {visual.questionBadge}
          </div>
        </div>
      </div>
    </div>
  );
}

export function FractionSuperpowerCardsScene({
  visual,
  frame,
  fps,
}: {
  visual: Extract<BeatVisualScene, { type: "FRACTION_SUPERPOWER_CARDS" }>;
  frame: number;
  fps: number;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", justifyContent: "center" }}>
      <SceneEyebrowAndTitle eyebrow={visual.eyebrow} headline={visual.headline} />

      <div style={{ display: "flex", gap: 22, justifyContent: "center", alignItems: "stretch", marginTop: 8 }}>
        {visual.cards.map((card, idx) => {
          const delay = Math.round(fps * idx * 1.15);
          const anim = spring({
            frame: Math.max(0, frame - delay),
            fps,
            config: { damping: 15, stiffness: 130 },
          });

          return (
            <div
              key={card.title}
              style={{
                flex: 1,
                maxWidth: 360,
                backgroundColor: "#FFFFFF",
                borderRadius: 28,
                padding: "22px 22px 24px",
                border: "2.5px solid #E2E8F0",
                boxShadow: "0 14px 32px rgba(15, 23, 42, 0.08)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                textAlign: "center",
                opacity: anim,
                transform: `translateY(${(1 - anim) * 28}px) scale(${0.95 + 0.05 * anim})`,
              }}
            >
              <span
                style={{
                  padding: "4px 12px",
                  borderRadius: 999,
                  backgroundColor: idx === 0 ? "#DBEAFE" : idx === 1 ? "#D1FAE5" : "#FEF3C7",
                  color: idx === 0 ? "#1E40AF" : idx === 1 ? "#065F46" : "#92400E",
                  fontSize: 13,
                  fontWeight: 900,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                }}
              >
                {card.badge}
              </span>
              <div style={{ marginTop: 10, fontSize: 24, fontWeight: 900, color: "#0F172A" }}>
                {card.title}
              </div>

              {/* Clean SVG visual inside each card */}
              <div
                style={{
                  marginTop: 16,
                  marginBottom: 14,
                  width: "100%",
                  height: 170,
                  borderRadius: 20,
                  backgroundColor: "#F8FAFC",
                  border: "1.5px solid #E2E8F0",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {card.visualType === "MEASURING_CUPS" && (
                  <svg width="240" height="145" viewBox="0 0 240 145">
                    <rect x="35" y="25" width="70" height="98" rx="10" fill="#EFF6FF" stroke="#3B82F6" strokeWidth="3" />
                    <rect x="38" y="57" width="64" height="63" rx="6" fill="#3B82F6" opacity="0.85" />
                    <text x="70" y="96" textAnchor="middle" fill="#FFF" fontSize="22" fontWeight="900">2/3</text>
                    <text x="122" y="82" textAnchor="middle" fill="#64748B" fontSize="28" fontWeight="900">+</text>
                    <rect x="140" y="25" width="70" height="98" rx="10" fill="#FFFBEB" stroke="#F59E0B" strokeWidth="3" />
                    <rect x="143" y="96" width="64" height="24" rx="5" fill="#F59E0B" opacity="0.9" />
                    <text x="175" y="74" textAnchor="middle" fill="#B45309" fontSize="22" fontWeight="900">1/4</text>
                  </svg>
                )}

                {card.visualType === "PERCENT_GRID" && (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(10, 10px)",
                        gridTemplateRows: "repeat(10, 10px)",
                        gap: 2,
                      }}
                    >
                      {Array.from({ length: 100 }).map((_, i) => (
                        <div
                          key={i}
                          style={{
                            borderRadius: 2,
                            backgroundColor: i < 75 ? "#10B981" : "#E2E8F0",
                          }}
                        />
                      ))}
                    </div>
                    <div style={{ fontSize: 16, fontWeight: 900, color: "#065F46" }}>
                      3/4 = 0.75 = 75%
                    </div>
                  </div>
                )}

                {card.visualType === "RATIO_SCALE" && (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span
                        style={{
                          padding: "8px 14px",
                          borderRadius: 14,
                          backgroundColor: "#EEF2FF",
                          color: "#3730A3",
                          fontSize: 26,
                          fontWeight: 900,
                        }}
                      >
                        2 : 3
                      </span>
                      <span style={{ fontSize: 22, fontWeight: 900, color: "#D97706" }}>×4 →</span>
                      <span
                        style={{
                          padding: "8px 14px",
                          borderRadius: 14,
                          backgroundColor: "#FEF3C7",
                          color: "#92400E",
                          fontSize: 26,
                          fontWeight: 900,
                        }}
                      >
                        8 : 12
                      </span>
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 800, color: "#475569" }}>
                      Exact same flavor balance!
                    </div>
                  </div>
                )}
              </div>

              <div style={{ fontSize: 17, fontWeight: 700, color: "#475569", lineHeight: 1.35 }}>
                {card.caption}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function FractionLaserSlicerScene({
  visual,
  progress,
  assetSlots,
}: {
  visual: Extract<BeatVisualScene, { type: "FRACTION_LASER_SLICER" }>;
  progress: number;
  assetSlots?: LayerAssetSlots;
}) {
  // Step through cutStages smoothly as progress advances
  const stageCount = visual.cutStages.length;
  const activeStageIdx = Math.min(
    stageCount - 1,
    Math.floor(progress * stageCount * 0.999)
  );
  const currentStage = visual.cutStages[activeStageIdx] ?? { multiplier: 1, label: "2/3" };
  const stageLocalProgress = (progress * stageCount) - activeStageIdx;
  const laserSweep = currentStage.multiplier > 1
    ? interpolate(stageLocalProgress, [0.05, 0.55], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : 0;

  const shadedFracPct = (visual.baseNumerator / visual.baseDenominator) * 100;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", justifyContent: "center" }}>
      <SceneEyebrowAndTitle eyebrow={visual.eyebrow} headline={visual.headline} />

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
        {/* Stage progression pills */}
        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          {visual.cutStages.map((st, idx) => {
            const active = idx <= activeStageIdx;
            const current = idx === activeStageIdx;
            return (
              <React.Fragment key={st.label}>
                <div
                  style={{
                    padding: "8px 20px",
                    borderRadius: 16,
                    backgroundColor: current ? "#1D4ED8" : active ? "#DBEAFE" : "#FFFFFF",
                    color: current ? "#FFFFFF" : active ? "#1E40AF" : "#64748B",
                    border: `2px solid ${current ? "#1E40AF" : "#CBD5E1"}`,
                    fontSize: 26,
                    fontWeight: 900,
                    boxShadow: current ? "0 8px 18px rgba(29, 78, 216, 0.25)" : undefined,
                  }}
                >
                  {st.label}
                </div>
                {idx < visual.cutStages.length - 1 && (
                  <span style={{ fontSize: 24, fontWeight: 900, color: "#64748B" }}>
                    {visual.predictionBanner ? "→" : "="}
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Brass tray + laser slices */}
        <div style={{ position: "relative" }}>
          <BrassWholeTray width={920} height={220} assetSlots={assetSlots}>
            <FractionBarInsideTray
              cols={visual.baseDenominator}
              rows={currentStage.multiplier}
              filledCount={visual.baseNumerator * currentStage.multiplier}
              tone="cobalt"
              assetSlots={assetSlots}
              laserLineProgress={laserSweep}
            />
          </BrassWholeTray>

          {/* Locked width ruler directly underneath the shaded 2/3 span */}
          <div
            style={{
              marginTop: 10,
              marginLeft: "2.8%",
              width: `${shadedFracPct * 0.944}%`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            <div
              style={{
                width: "100%",
                height: 12,
                borderLeft: "4px solid #10B981",
                borderRight: "4px solid #10B981",
                borderBottom: "4px solid #10B981",
                borderBottomLeftRadius: 8,
                borderBottomRightRadius: 8,
              }}
            />
            <div
              style={{
                marginTop: 6,
                padding: "5px 16px",
                borderRadius: 999,
                backgroundColor: "#D1FAE5",
                border: "2px solid #10B981",
                color: "#065F46",
                fontSize: 16,
                fontWeight: 900,
              }}
            >
              🔒 {visual.rulerNote}
            </div>
          </div>
        </div>

        {visual.predictionBanner && (
          <div
            style={{
              padding: "10px 24px",
              borderRadius: 18,
              backgroundColor: "#FEF3C7",
              border: "2.5px solid #F59E0B",
              color: "#78350F",
              fontSize: 20,
              fontWeight: 900,
            }}
          >
            🤔 {visual.predictionBanner}
          </div>
        )}
      </div>
    </div>
  );
}

export function FractionCrossGridScene({
  visual,
  progress,
  assetSlots,
}: {
  visual: Extract<BeatVisualScene, { type: "FRACTION_CROSS_GRID" }>;
  progress: number;
  assetSlots?: LayerAssetSlots;
}) {
  const showCrossCuts = progress > 0.25;
  const laserSweep = interpolate(progress, [0.25, 0.55], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const combinedReveal = interpolate(progress, [0.62, 0.85], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const totalDenom = visual.leftDenominator * visual.rightDenominator;
  const leftConverted = visual.leftNumerator * visual.rightDenominator;
  const rightConverted = visual.rightNumerator * visual.leftDenominator;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", justifyContent: "center" }}>
      <SceneEyebrowAndTitle eyebrow={visual.eyebrow} headline={visual.headline} />

      {/* Twin cross-grid trays */}
      <div style={{ display: "flex", justifyContent: "center", gap: 28, alignItems: "center" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
          <div style={{ fontSize: 22, fontWeight: 900, color: "#1E40AF" }}>
            {visual.leftNumerator}/{visual.leftDenominator}{" "}
            {showCrossCuts ? `= ${leftConverted}/${totalDenom}` : ""}
          </div>
          <BrassWholeTray width={480} height={210} assetSlots={assetSlots}>
            <FractionBarInsideTray
              cols={visual.leftDenominator}
              rows={showCrossCuts ? visual.rightDenominator : 1}
              filledCount={showCrossCuts ? leftConverted : visual.leftNumerator}
              tone="cobalt"
              assetSlots={assetSlots}
              laserLineProgress={laserSweep}
            />
          </BrassWholeTray>
        </div>

        <div style={{ fontSize: 42, fontWeight: 900, color: "#475569" }}>+</div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
          <div style={{ fontSize: 22, fontWeight: 900, color: "#92400E" }}>
            {visual.rightNumerator}/{visual.rightDenominator}{" "}
            {showCrossCuts ? `= ${rightConverted}/${totalDenom}` : ""}
          </div>
          <BrassWholeTray width={480} height={210} assetSlots={assetSlots}>
            <FractionBarInsideTray
              cols={showCrossCuts ? visual.leftDenominator : 1}
              rows={visual.rightDenominator}
              filledCount={showCrossCuts ? rightConverted : visual.rightNumerator}
              tone="amber"
              fillOrder="row"
              assetSlots={assetSlots}
              laserLineProgress={laserSweep}
            />
          </BrassWholeTray>
        </div>
      </div>

      {/* Combined equation banner */}
      <div
        style={{
          opacity: combinedReveal,
          transform: `translateY(${(1 - combinedReveal) * 14}px)`,
          marginTop: 22,
          alignSelf: "center",
          padding: "12px 30px",
          borderRadius: 22,
          backgroundColor: "#ECFDF5",
          border: "3px solid #10B981",
          boxShadow: "0 12px 26px rgba(16, 185, 129, 0.16)",
          display: "flex",
          alignItems: "center",
          gap: 18,
        }}
      >
        <span style={{ fontSize: 32, fontWeight: 900, color: "#065F46" }}>
          {visual.combinedEquation}
        </span>
        <span
          style={{
            padding: "5px 14px",
            borderRadius: 999,
            backgroundColor: "#10B981",
            color: "#FFFFFF",
            fontSize: 15,
            fontWeight: 900,
          }}
        >
          {visual.gridNote}
        </span>
      </div>
    </div>
  );
}

export function FractionBenchmarkTrapScene({
  visual,
  frame,
  fps,
  progress,
}: {
  visual: Extract<BeatVisualScene, { type: "FRACTION_BENCHMARK_TRAP" }>;
  frame: number;
  fps: number;
  progress: number;
}) {
  const claimEnter = spring({ frame, fps, config: { damping: 15, stiffness: 130 } });
  const barEnter = spring({
    frame: Math.max(0, frame - Math.round(fps * 1.1)),
    fps,
    config: { damping: 16, stiffness: 120 },
  });
  const markerAlpha = interpolate(progress, [0.42, 0.68], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // 3/7 = 42.86%, 1/2 = 50%, 2/3 = 66.67%
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", justifyContent: "center" }}>
      <SceneEyebrowAndTitle eyebrow={visual.eyebrow} headline={visual.headline} />

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
        {/* Bogus classmate claim */}
        <div
          style={{
            opacity: claimEnter,
            transform: `scale(${0.92 + 0.08 * claimEnter})`,
            padding: "14px 32px",
            borderRadius: 24,
            backgroundColor: "#FFF1F2",
            border: "3px solid #FB7185",
            display: "flex",
            alignItems: "center",
            gap: 16,
          }}
        >
          <span style={{ fontSize: 20, fontWeight: 900, color: "#BE123C", textTransform: "uppercase" }}>
            ⚠️ Classmate Claim:
          </span>
          <span style={{ fontSize: 38, fontWeight: 900, color: "#881337" }}>
            {visual.flawedEquation}
          </span>
        </div>

        {/* 0 — 1/2 — 1 Benchmark track */}
        <div
          style={{
            width: 920,
            padding: "26px 36px 34px",
            borderRadius: 28,
            backgroundColor: "#FFFFFF",
            border: "2.5px solid #CBD5E1",
            boxShadow: "0 14px 30px rgba(15, 23, 42, 0.08)",
            opacity: barEnter,
          }}
        >
          <div style={{ position: "relative", height: 110 }}>
            {/* Base number line */}
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: 56,
                height: 8,
                borderRadius: 999,
                backgroundColor: "#E2E8F0",
              }}
            />

            {/* 1/2 Benchmark line */}
            <div
              style={{
                position: "absolute",
                left: "50%",
                top: 12,
                bottom: 0,
                width: 4,
                transform: "translateX(-50%)",
                backgroundColor: "#0F172A",
              }}
            />
            <div
              style={{
                position: "absolute",
                left: "50%",
                top: -6,
                transform: "translateX(-50%)",
                padding: "3px 12px",
                borderRadius: 999,
                backgroundColor: "#0F172A",
                color: "#FFFFFF",
                fontSize: 15,
                fontWeight: 900,
              }}
            >
              Benchmark {visual.benchmarkValue}
            </div>

            {/* 3/7 pin (< 1/2) */}
            <div
              style={{
                position: "absolute",
                left: "42.86%",
                top: 32,
                transform: "translateX(-50%)",
                opacity: markerAlpha,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              <div
                style={{
                  padding: "4px 12px",
                  borderRadius: 12,
                  backgroundColor: "#FFE4E6",
                  border: "2px solid #F43F5E",
                  color: "#BE123C",
                  fontSize: 18,
                  fontWeight: 900,
                  marginBottom: 4,
                }}
              >
                {visual.trapCompareLabel}
              </div>
              <div style={{ width: 18, height: 18, borderRadius: 999, backgroundColor: "#F43F5E", border: "3px solid #FFF" }} />
            </div>

            {/* 2/3 pin (> 1/2) */}
            <div
              style={{
                position: "absolute",
                left: "66.67%",
                top: 32,
                transform: "translateX(-50%)",
                opacity: markerAlpha,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              <div
                style={{
                  padding: "4px 12px",
                  borderRadius: 12,
                  backgroundColor: "#DBEAFE",
                  border: "2px solid #2563EB",
                  color: "#1E40AF",
                  fontSize: 18,
                  fontWeight: 900,
                  marginBottom: 4,
                }}
              >
                {visual.leftCompareLabel}
              </div>
              <div style={{ width: 18, height: 18, borderRadius: 999, backgroundColor: "#2563EB", border: "3px solid #FFF" }} />
            </div>

            {/* 0 and 1 endpoints */}
            <span style={{ position: "absolute", left: 0, top: 74, fontSize: 18, fontWeight: 900, color: "#64748B" }}>0</span>
            <span style={{ position: "absolute", right: 0, top: 74, fontSize: 18, fontWeight: 900, color: "#64748B" }}>1 Whole</span>
          </div>
        </div>

        <div
          style={{
            padding: "10px 24px",
            borderRadius: 18,
            backgroundColor: "#FEF3C7",
            border: "2.5px solid #F59E0B",
            color: "#78350F",
            fontSize: 20,
            fontWeight: 900,
          }}
        >
          🤔 {visual.questionBanner}
        </div>
      </div>
    </div>
  );
}

export function FractionSymbolicBridgeScene({
  visual,
  frame,
  fps,
  progress,
  assetSlots,
}: {
  visual: Extract<BeatVisualScene, { type: "FRACTION_SYMBOLIC_BRIDGE" }>;
  frame: number;
  fps: number;
  progress: number;
  assetSlots?: LayerAssetSlots;
}) {
  const eqEnter = spring({
    frame: Math.max(0, frame - Math.round(fps * 0.9)),
    fps,
    config: { damping: 15, stiffness: 130 },
  });
  const ringPop = interpolate(progress, [0.45, 0.72], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", justifyContent: "center" }}>
      <SceneEyebrowAndTitle eyebrow={visual.eyebrow} headline={visual.headline} />

      <div style={{ display: "flex", gap: 36, alignItems: "center", justifyContent: "center", marginTop: 10 }}>
        {/* Visual 12-tile tray on left */}
        <BrassWholeTray width={500} height={240} assetSlots={assetSlots}>
          <FractionBarInsideTray
            cols={visual.gridCols}
            rows={visual.gridRows}
            filledCount={visual.shadedCols * visual.gridRows}
            tone="cobalt"
            assetSlots={assetSlots}
          />
        </BrassWholeTray>

        {/* Symbolic shortcut card on right */}
        <div
          style={{
            width: 500,
            padding: "28px 28px",
            borderRadius: 28,
            backgroundColor: "#FFFFFF",
            border: "3px solid #C7D2FE",
            boxShadow: "0 16px 34px rgba(15, 23, 42, 0.09)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 18,
            opacity: eqEnter,
            transform: `translateY(${(1 - eqEnter) * 20}px)`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 48, fontWeight: 900, color: "#0F172A" }}>
            <span style={{ color: "#1D4ED8" }}>{visual.baseFraction}</span>
            <span style={{ color: "#64748B" }}>×</span>
            <span
              style={{
                padding: "8px 18px",
                borderRadius: 20,
                backgroundColor: "#FEF3C7",
                border: "3.5px solid #F59E0B",
                color: "#92400E",
                boxShadow: ringPop > 0 ? `0 0 0 ${4 * ringPop}px rgba(245, 158, 11, 0.25)` : undefined,
              }}
            >
              {visual.scaleFraction}
            </span>
            <span style={{ color: "#64748B" }}>=</span>
            <span style={{ color: "#059669" }}>{visual.resultFraction}</span>
          </div>

          <div
            style={{
              opacity: ringPop,
              padding: "10px 20px",
              borderRadius: 16,
              backgroundColor: "#FFFBEB",
              border: "2px solid #F59E0B",
              color: "#92400E",
              fontSize: 20,
              fontWeight: 900,
              textAlign: "center",
            }}
          >
            ✨ {visual.wholeNote}
          </div>
        </div>
      </div>
    </div>
  );
}

export function FractionPracticePreviewScene({
  visual,
  frame,
  fps,
  assetSlots,
}: {
  visual: Extract<BeatVisualScene, { type: "FRACTION_PRACTICE_PREVIEW" }>;
  frame: number;
  fps: number;
  assetSlots?: LayerAssetSlots;
}) {
  const cardEnter = spring({ frame, fps, config: { damping: 16, stiffness: 130 } });

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", justifyContent: "center" }}>
      <SceneEyebrowAndTitle eyebrow={visual.eyebrow} headline={visual.headline} />

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 20,
          opacity: cardEnter,
          transform: `translateY(${(1 - cardEnter) * 18}px)`,
        }}
      >
        <div style={{ display: "flex", gap: 28, alignItems: "center" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 900, color: "#1E40AF" }}>{visual.leftFraction}</span>
            <BrassWholeTray width={440} height={135} assetSlots={assetSlots}>
              <FractionBarInsideTray cols={5} filledCount={3} tone="cobalt" assetSlots={assetSlots} />
            </BrassWholeTray>
          </div>
          <span style={{ fontSize: 30, fontWeight: 900, color: "#64748B" }}>vs</span>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 900, color: "#92400E" }}>{visual.rightFraction}</span>
            <BrassWholeTray width={440} height={135} assetSlots={assetSlots}>
              <FractionBarInsideTray cols={2} filledCount={1} tone="amber" assetSlots={assetSlots} />
            </BrassWholeTray>
          </div>
        </div>

        <div
          style={{
            padding: "10px 24px",
            borderRadius: 18,
            backgroundColor: "#FEF3C7",
            border: "2.5px solid #F59E0B",
            color: "#78350F",
            fontSize: 20,
            fontWeight: 900,
          }}
        >
          🤔 {visual.promptLine}
        </div>

        <div style={{ display: "flex", gap: 14 }}>
          {visual.stageChips.map((chip) => (
            <div
              key={chip}
              style={{
                padding: "9px 18px",
                borderRadius: 16,
                backgroundColor: "#FFFFFF",
                border: "2px solid #CBD5E1",
                color: "#334155",
                fontSize: 16,
                fontWeight: 900,
              }}
            >
              {chip}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
