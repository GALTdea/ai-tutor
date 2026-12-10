import React from "react";
import { Img, staticFile } from "remotion";

export function SnapCube({
  color,
  border,
  highlight,
  size = 22,
  spriteUrl,
}: {
  color: string;
  border: string;
  highlight: string;
  size?: number;
  spriteUrl?: string;
}) {
  if (spriteUrl) {
    return (
      <Img
        src={spriteUrl.startsWith("http") ? spriteUrl : staticFile(spriteUrl)}
        style={{ width: size, height: size, objectFit: "contain" }}
      />
    );
  }
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: Math.max(4, Math.round(size * 0.22)),
        backgroundColor: color,
        border: `2px solid ${border}`,
        boxShadow: `inset 0 2px 0 ${highlight}, 0 2px 0 ${border}`,
        boxSizing: "border-box",
      }}
    />
  );
}

export function TenRod({
  tone,
  cubeSize = 20,
  gap = 2,
  glowing = false,
  spriteUrl,
}: {
  tone: "indigo" | "amber" | "emerald";
  cubeSize?: number;
  gap?: number;
  glowing?: boolean;
  spriteUrl?: string;
}) {
  const palette =
    tone === "emerald"
      ? { color: "#10B981", border: "#047857", highlight: "#6EE7B7" }
      : tone === "amber"
        ? { color: "#F59E0B", border: "#B45309", highlight: "#FDE68A" }
        : { color: "#6366F1", border: "#3730A3", highlight: "#A5B4FC" };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column-reverse",
        gap,
        padding: 4,
        borderRadius: 10,
        backgroundColor: glowing ? "rgba(16, 185, 129, 0.14)" : "transparent",
        border: glowing ? "2px solid #10B981" : "2px solid transparent",
        boxShadow: glowing ? "0 0 18px rgba(16, 185, 129, 0.25)" : "none",
      }}
    >
      {Array.from({ length: 10 }).map((_, idx) => (
        <SnapCube
          key={idx}
          size={cubeSize}
          color={palette.color}
          border={palette.border}
          highlight={palette.highlight}
          spriteUrl={spriteUrl}
        />
      ))}
    </div>
  );
}

export function TenFrameGrid({
  label,
  baseCount,
  incomingCount = 0,
  outgoingCount = 0,
  transferProgress = 0,
  tone,
}: {
  label: string;
  baseCount: number;
  incomingCount?: number;
  outgoingCount?: number;
  transferProgress?: number;
  tone: "indigo" | "amber";
}) {
  const activeCount =
    incomingCount > 0
      ? baseCount + Math.round(incomingCount * transferProgress)
      : Math.max(0, baseCount - Math.round(outgoingCount * transferProgress));
  const isTenComplete = activeCount === 10;

  return (
    <div
      style={{
        padding: "18px 22px",
        borderRadius: 28,
        backgroundColor: "#FFFFFF",
        border: isTenComplete ? "3px solid #10B981" : "2.5px solid #CBD5E1",
        boxShadow: isTenComplete
          ? "0 14px 32px rgba(16, 185, 129, 0.16)"
          : "0 10px 24px rgba(15, 23, 42, 0.06)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 14,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          fontSize: 22,
          fontWeight: 900,
          color: "#0F172A",
        }}
      >
        <span>{label}</span>
        <span
          style={{
            padding: "4px 12px",
            borderRadius: 999,
            backgroundColor: isTenComplete
              ? "#D1FAE5"
              : tone === "indigo"
                ? "#EEF2FF"
                : "#FEF3C7",
            color: isTenComplete
              ? "#065F46"
              : tone === "indigo"
                ? "#3730A3"
                : "#92400E",
            fontSize: 20,
          }}
        >
          {activeCount}
        </span>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(5, 58px)",
          gridTemplateRows: "repeat(2, 58px)",
          gap: 8,
          padding: 12,
          borderRadius: 20,
          backgroundColor: "#F8FAFC",
          border: "2.5px solid #94A3B8",
        }}
      >
        {Array.from({ length: 10 }).map((_, idx) => {
          const isFilled = idx < activeCount;
          const isTransferredSlot =
            incomingCount > 0 && idx >= baseCount && idx < activeCount;
          const fill = isTransferredSlot
            ? "#F59E0B"
            : tone === "indigo"
              ? "#4F46E5"
              : "#F59E0B";
          const border = isTransferredSlot
            ? "#B45309"
            : tone === "indigo"
              ? "#312E81"
              : "#B45309";
          return (
            <div
              key={idx}
              style={{
                width: 58,
                height: 58,
                borderRadius: 12,
                backgroundColor: "#FFFFFF",
                border: "2px solid #CBD5E1",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {isFilled && (
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: "50%",
                    backgroundColor: fill,
                    border: `3px solid ${border}`,
                    boxShadow: "inset 0 3px 0 rgba(255,255,255,0.35)",
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
