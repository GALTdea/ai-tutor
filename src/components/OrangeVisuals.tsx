"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  RadialContainerConfig,
  RadialPiece,
  ThemeTokens,
} from "@/lib/cartridge/schema";
import { getContainerSum } from "@/lib/cartridge/referee";
import { Frac } from "@/components/visuals";

function polarToCartesian(
  cx: number,
  cy: number,
  r: number,
  angleInDegrees: number
) {
  const rad = ((angleInDegrees - 90) * Math.PI) / 180.0;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeWedge(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
): string {
  const span = endAngle - startAngle;
  if (span >= 359.99) {
    return [
      `M ${cx} ${cy - r}`,
      `A ${r} ${r} 0 1 1 ${cx} ${cy + r}`,
      `A ${r} ${r} 0 1 1 ${cx} ${cy - r}`,
      "Z",
    ].join(" ");
  }
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = span <= 180 ? "0" : "1";
  return [
    "M",
    cx,
    cy,
    "L",
    start.x,
    start.y,
    "A",
    r,
    r,
    0,
    largeArcFlag,
    0,
    end.x,
    end.y,
    "Z",
  ].join(" ");
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
): string {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
  return ["M", start.x, start.y, "A", r, r, 0, largeArcFlag, 0, end.x, end.y].join(
    " "
  );
}

interface VariantPalette {
  outer: string;
  outerStroke: string;
  innerRing: string;
  flesh: string;
  lineColor: string;
  badgeRing: string;
  badgeText: string;
  dropShadow: string;
}

function getVariantPalette(visualVariant?: string): VariantPalette {
  switch (visualVariant) {
    case "pizza":
      return {
        outer: "#D97706",
        outerStroke: "#B45309",
        innerRing: "#FDE68A",
        flesh: "#F59E0B",
        lineColor: "#FEF3C7",
        badgeRing: "ring-amber-400",
        badgeText: "text-amber-950",
        dropShadow: "drop-shadow-[0_4px_6px_rgba(180,83,9,0.22)]",
      };
    case "pie":
      return {
        outer: "#B45309",
        outerStroke: "#78350F",
        innerRing: "#FDE68A",
        flesh: "#FB7185",
        lineColor: "#FFE4E6",
        badgeRing: "ring-rose-300",
        badgeText: "text-rose-950",
        dropShadow: "drop-shadow-[0_4px_6px_rgba(225,29,72,0.22)]",
      };
    case "citrus":
    default:
      return {
        outer: "#F97316",
        outerStroke: "#EA580C",
        innerRing: "#FFFBEB",
        flesh: "#FB923C",
        lineColor: "#FFFBEB",
        badgeRing: "ring-orange-300",
        badgeText: "text-orange-900",
        dropShadow: "drop-shadow-[0_4px_6px_rgba(234,88,12,0.22)]",
      };
  }
}

/** Renders a single radial fraction wedge (e.g., 1/2, 1/4, 1/8) styled by visualVariant. */
function RadialWedgeLayers({
  startAngle,
  endAngle,
  denominator,
  showBadge = true,
  visualVariant,
}: {
  startAngle: number;
  endAngle: number;
  denominator: number;
  showBadge?: boolean;
  visualVariant?: string;
}) {
  const palette = getVariantPalette(visualVariant);
  const sweepAngle = endAngle - startAngle;
  const midAngle = startAngle + sweepAngle / 2;
  const labelPos = polarToCartesian(50, 50, 23, midAngle);

  const segmentAngles: number[] = [];
  for (let a = startAngle + 45; a < endAngle - 1; a += 45) {
    segmentAngles.push(a);
  }

  return (
    <g>
      {/* Outer Rind / Crust */}
      <path
        d={describeWedge(50, 50, 44, startAngle, endAngle)}
        fill={palette.outer}
        stroke={palette.outerStroke}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Pith / Inner Crust Ring */}
      <path
        d={describeWedge(50, 50, 40, startAngle, endAngle)}
        fill={palette.innerRing}
      />
      {/* Main Wedge Fill */}
      <path
        d={describeWedge(50, 50, 36.5, startAngle, endAngle)}
        fill={palette.flesh}
      />
      {/* Segment Membrane Lines */}
      {segmentAngles.map((angle) => {
        const outer = polarToCartesian(50, 50, 36.5, angle);
        return (
          <line
            key={angle}
            x1={50}
            y1={50}
            x2={outer.x}
            y2={outer.y}
            stroke={palette.lineColor}
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity={0.75}
          />
        );
      })}
      {/* Center Dot */}
      <circle cx={50} cy={50} r={2.2} fill={palette.lineColor} />

      {/* Fraction Badge */}
      {showBadge && (
        <foreignObject
          x={labelPos.x - 14}
          y={labelPos.y - 14}
          width={28}
          height={28}
          className="pointer-events-none"
        >
          <div className="flex h-full w-full items-center justify-center">
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full bg-white/95 shadow-sm ring-1 ${palette.badgeRing} ${palette.badgeText}`}
            >
              <Frac n={1} d={denominator} size="sm" />
            </span>
          </div>
        </foreignObject>
      )}
    </g>
  );
}

export interface RadialSliceProps {
  denominator: number;
  theme: ThemeTokens;
  size?: number;
  selected?: boolean;
  onClick?: () => void;
  showBadge?: boolean;
}

export function OrangeSlice({
  denominator,
  theme,
  size = 110,
  selected = false,
  onClick,
  showBadge = true,
}: RadialSliceProps) {
  const sweepAngle = 360 / denominator;
  const palette = getVariantPalette(theme.visualVariant);

  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ scale: 1.07, y: -3 }}
      whileTap={{ scale: 0.94 }}
      className={`relative flex items-center justify-center rounded-2xl p-1.5 transition-all cursor-pointer focus:outline-none ${
        selected
          ? "bg-amber-100 ring-4 ring-amber-400 shadow-lg"
          : "hover:bg-white/70"
      }`}
      style={{ width: size + 12, height: size + 12 }}
      aria-label={`1/${denominator} ${theme.itemSingular}`}
    >
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        className={palette.dropShadow}
      >
        <RadialWedgeLayers
          startAngle={0}
          endAngle={sweepAngle}
          denominator={denominator}
          showBadge={showBadge}
          visualVariant={theme.visualVariant}
        />
      </svg>
    </motion.button>
  );
}

export interface PlateContainerProps {
  config: RadialContainerConfig;
  theme: ThemeTokens;
  piecesOnPlate: RadialPiece[];
  isTargetHighlighted: boolean;
  onPlateClick: () => void;
  onPieceClick: (pieceId: string) => void;
  onDropPiece?: (pieceId: string) => void;
}

export function PlateContainer({
  config,
  theme,
  piecesOnPlate,
  isTargetHighlighted,
  onPlateClick,
  onPieceClick,
  onDropPiece,
}: PlateContainerProps) {
  const [isDragOver, setIsDragOver] = React.useState(false);
  const total = getContainerSum(piecesOnPlate, config.id);

  let runningAngle = 0;
  const packedSlices = piecesOnPlate.map((piece) => {
    const startAngle = runningAngle;
    const sweep = 360 / piece.denominator;
    const endAngle = startAngle + sweep;
    runningAngle = endAngle;
    return { piece, startAngle, endAngle };
  });

  const hasTarget = config.targetValue !== undefined;
  const targetReached =
    hasTarget && Math.abs(total - (config.targetValue ?? 0)) < 0.001;
  const targetArcDegrees = hasTarget
    ? Math.min(359.9, Math.max(10, (config.targetValue ?? 0) * 360))
    : 0;

  return (
    <div
      onClick={onPlateClick}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        const pieceId = e.dataTransfer.getData("text/plain");
        if (pieceId && onDropPiece) {
          onDropPiece(pieceId);
        }
      }}
      className={`flex flex-col items-center rounded-[28px] bg-white p-5 transition-all ${
        isDragOver || isTargetHighlighted
          ? "border-[3px] border-amber-400 shadow-[0_8px_0_#F59E0B44,0_0_0_6px_#FDE68A66] cursor-pointer"
          : targetReached
          ? "border-[3px] border-emerald-400 shadow-[0_6px_0_#10B98133]"
          : "border-2 border-[#E7E2D8] tactile-card"
      }`}
    >
      {/* Container Header */}
      <div className="mb-3 flex w-full items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {config.icon && <span className="text-xl">{config.icon}</span>}
          <div>
            <h3 className="text-base font-black text-slate-800">
              {config.label}
            </h3>
            {config.subtitle && (
              <p className="text-xs font-bold text-slate-400">
                {config.subtitle}
              </p>
            )}
          </div>
        </div>

        {/* Live Count Pill */}
        <span
          className={`rounded-full px-3 py-1 text-xs font-black ${
            targetReached
              ? "bg-emerald-100 text-emerald-700"
              : piecesOnPlate.length > 0
              ? "bg-amber-100 text-amber-800"
              : "bg-slate-100 text-slate-400"
          }`}
        >
          {piecesOnPlate.length}{" "}
          {piecesOnPlate.length === 1 ? "piece" : "pieces"}
        </span>
      </div>

      {/* Circular Container / Target Top View */}
      <div
        className={`relative flex h-52 w-52 items-center justify-center rounded-full border-4 shadow-inner transition-colors ${
          hasTarget
            ? "border-slate-300 bg-slate-50"
            : "border-slate-200 bg-[#FCFBF8]"
        }`}
      >
        <div className="relative flex h-[168px] w-[168px] items-center justify-center rounded-full border-2 border-dashed border-amber-300/80">
          {piecesOnPlate.length === 0 && (
            <span className="pointer-events-none text-center text-xs font-bold text-slate-300 px-4">
              {isTargetHighlighted
                ? "Tap here to drop!"
                : hasTarget
                ? config.subtitle || "Target Area"
                : "1 Whole"}
            </span>
          )}

          {/* Packed Slices SVG */}
          <svg
            viewBox="0 0 100 100"
            className="absolute inset-0 h-full w-full overflow-visible"
          >
            {hasTarget && (
              <path
                d={describeArc(50, 50, 46, 0, targetArcDegrees)}
                fill="none"
                stroke={targetReached ? "#10B981" : "#F59E0B"}
                strokeWidth="3"
                strokeDasharray="5 4"
                strokeLinecap="round"
              />
            )}

            {packedSlices.map(({ piece, startAngle, endAngle }) => (
              <g
                key={piece.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onPieceClick(piece.id);
                }}
                className="cursor-pointer transition-opacity hover:opacity-85"
              >
                <RadialWedgeLayers
                  startAngle={startAngle}
                  endAngle={endAngle}
                  denominator={piece.denominator}
                  showBadge={true}
                  visualVariant={theme.visualVariant}
                />
              </g>
            ))}
          </svg>
        </div>
      </div>

      {/* Helper footer */}
      <p className="mt-3 text-[11px] font-bold text-slate-400">
        {piecesOnPlate.length > 0
          ? `Tap any ${theme.itemSingular} on the plate to put it back`
          : isTargetHighlighted
          ? `Tap to place selected ${theme.itemSingular}`
          : `Drag or tap ${theme.itemPlural} to place here`}
      </p>
    </div>
  );
}
