"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  HOTSPOT_TEMPLATES,
  HotspotTemplateId,
} from "@/lib/cartridge/hotspotTemplates";
import {
  HotspotCanvasBoardState,
  HotspotCanvasStage,
} from "@/lib/cartridge/schema";
import { RefereeResult } from "@/lib/cartridge/referee";
import { SceneHeader } from "@/components/visuals";
import { resolveVisualPack } from "@/components/visualPacks";
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";

export interface HotspotCanvasSceneProps {
  stage: HotspotCanvasStage;
  board: HotspotCanvasBoardState;
  referee: RefereeResult;
  hasCheckedBoard?: boolean;
  update: (u: Partial<HotspotCanvasBoardState>) => void;
  onAction: (summary: string) => void;
}

export function HotspotCanvasScene({
  stage,
  board,
  referee,
  hasCheckedBoard = false,
  update,
  onAction,
}: HotspotCanvasSceneProps) {
  const { config, theme } = stage;
  const pack = resolveVisualPack(theme);
  const template = HOTSPOT_TEMPLATES[config.templateId];
  const [dragOverAnchor, setDragOverAnchor] = useState<string | null>(null);

  const activeAnchorIds = Array.from(
    new Set([
      ...Object.keys(stage.referee.boardGoal.matches),
      ...(config.extraAnchorIds ?? []),
    ])
  );

  const labelById = new Map(config.labels.map((l) => [l.id, l]));
  const placedLabelIds = new Set(Object.values(board.placements).filter(Boolean));
  const unplacedLabels = config.labels.filter((l) => !placedLabelIds.has(l.id));

  const placeLabelOnAnchor = (labelId: string, anchorId: string) => {
    const nextPlacements = { ...board.placements };
    // Remove label from any previous pin so each label sits on at most one pin
    for (const [existingAnchor, existingLabel] of Object.entries(nextPlacements)) {
      if (existingLabel === labelId) {
        delete nextPlacements[existingAnchor];
      }
    }
    nextPlacements[anchorId] = labelId;
    update({ placements: nextPlacements, selectedLabelId: null });

    const labelText = labelById.get(labelId)?.text || labelId;
    const anchorDesc = template.anchors[anchorId]?.description || anchorId;
    onAction(`Placed "${labelText}" on ${anchorDesc}`);
  };

  const clearAnchor = (anchorId: string) => {
    if (!board.placements[anchorId]) return;
    const removedId = board.placements[anchorId];
    const nextPlacements = { ...board.placements };
    delete nextPlacements[anchorId];
    update({ placements: nextPlacements, selectedLabelId: null });

    const labelText = labelById.get(removedId)?.text || removedId;
    onAction(`Removed "${labelText}" from diagram pin`);
  };

  const resetBoard = () => {
    update({
      placements: {},
      selectedLabelId: null,
      highlightUnmatched: false,
    });
    onAction(`Reset all pins on ${config.canvasLabel}`);
  };

  return (
    <div className="w-full max-w-5xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SceneHeader
          emoji={theme.badgeEmoji}
          title={stage.title}
          subtitle={stage.subtitle}
        />

        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-black ${pack.accentPillClass}`}
          >
            {theme.badgeEmoji} {theme.badgeLabel}
          </span>
          <button
            type="button"
            onClick={resetBoard}
            className="flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-slate-600 tactile-card hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div className={`p-4 md:p-5 space-y-4 tactile-card ${pack.boardContainerClass}`}>
        {hasCheckedBoard && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            {referee.activeMisconception ? (
              <div className="flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-black text-rose-800">
                <AlertTriangle className="h-4 w-4 text-rose-600" />
                <span>{referee.activeMisconception.coachNote}</span>
              </div>
            ) : referee.boardGoalReached ? (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-black text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>All pins matched! Answer Coach&apos;s question below.</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-black text-amber-800">
                <Sparkles className="h-4 w-4 text-amber-600" />
                <span>Keep matching — check each pin on the diagram!</span>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-black uppercase tracking-wider opacity-80">
            {config.canvasLabel}
          </span>
          <span className="text-[11px] font-bold opacity-75">
            {board.selectedLabelId
              ? "Tap any pin on the diagram to place the selected label"
              : "Drag a label onto a pin, or tap a label then tap a pin"}
          </span>
        </div>

        {/* Curated SVG Diagram + Interactive Overlay Pins */}
        <div className="relative mx-auto w-full max-w-[520px] lg:max-w-[440px] xl:max-w-[560px] aspect-[4/3] rounded-2xl border-2 border-slate-200 bg-white overflow-hidden shadow-inner">
          <TemplateSvgDiagram
            templateId={config.templateId}
            activeAnchorIds={activeAnchorIds}
          />

          {activeAnchorIds.map((anchorId, idx) => {
            const anchor = template.anchors[anchorId];
            if (!anchor) return null;
            const placedId = board.placements[anchorId];
            const placedLabel = placedId ? labelById.get(placedId) : undefined;
            const expectedId = stage.referee.boardGoal.matches[anchorId];
            const needsHint =
              board.highlightUnmatched &&
              ((expectedId && placedId !== expectedId) || (!expectedId && placedId));
            const isDragTarget = dragOverAnchor === anchorId;

            return (
              <div
                key={anchorId}
                style={{ left: `${anchor.x}%`, top: `${anchor.y}%` }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverAnchor(anchorId);
                }}
                onDragLeave={() => setDragOverAnchor(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverAnchor(null);
                  const dropped =
                    e.dataTransfer.getData("text/plain") || board.selectedLabelId;
                  if (dropped) placeLabelOnAnchor(dropped, anchorId);
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
              >
                {placedLabel ? (
                  <motion.button
                    initial={{ scale: 0.8 }}
                    animate={{ scale: 1 }}
                    type="button"
                    onClick={() => {
                      if (board.selectedLabelId) {
                        placeLabelOnAnchor(board.selectedLabelId, anchorId);
                      } else {
                        clearAnchor(anchorId);
                      }
                    }}
                    className={`flex min-h-[38px] items-center gap-1 rounded-full border-2 px-3 py-1.5 text-xs font-black shadow-md whitespace-nowrap cursor-pointer touch-manipulation ${
                      needsHint
                        ? "border-amber-400 bg-amber-50 text-amber-950 ring-2 ring-amber-300"
                        : "border-indigo-500 bg-indigo-600 text-white"
                    }`}
                  >
                    {placedLabel.emoji && <span>{placedLabel.emoji}</span>}
                    <span>{placedLabel.text}</span>
                    <X className="h-3 w-3 opacity-80" />
                  </motion.button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (board.selectedLabelId) {
                        placeLabelOnAnchor(board.selectedLabelId, anchorId);
                      }
                    }}
                    aria-label={`Diagram pin ${idx + 1}`}
                    className="flex h-11 w-11 items-center justify-center rounded-full cursor-pointer touch-manipulation"
                  >
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-full border-2 shadow-md transition-transform ${
                        isDragTarget || board.selectedLabelId
                          ? "scale-110 border-indigo-500 bg-indigo-100 text-indigo-700 ring-4 ring-indigo-300/60"
                          : needsHint
                          ? "border-amber-500 bg-amber-100 text-amber-800 ring-4 ring-amber-300/70 animate-pulse"
                          : "border-slate-700 bg-white text-slate-800 hover:scale-110"
                      }`}
                    >
                      <MapPin className="h-4 w-4" />
                    </span>
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Label Chip Tray */}
        <div className={`rounded-2xl p-4 ${pack.mutedZoneClass}`}>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider opacity-80">
              Label Chips ({unplacedLabels.length} remaining)
            </span>
          </div>
          {unplacedLabels.length === 0 ? (
            <div className="py-2 text-center text-xs font-bold opacity-75">
              All labels placed on the diagram! (Tap any placed pill on the map to remove or swap it.)
            </div>
          ) : (
            <div className="flex flex-wrap gap-2.5">
              {unplacedLabels.map((label) => {
                const isSelected = board.selectedLabelId === label.id;
                return (
                  <motion.button
                    key={label.id}
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      const dt = (e as unknown as React.DragEvent).dataTransfer;
                      if (dt) {
                        dt.setData("text/plain", label.id);
                        dt.effectAllowed = "move";
                      }
                      update({ selectedLabelId: label.id });
                    }}
                    onClick={() =>
                      update({
                        selectedLabelId: isSelected ? null : label.id,
                      })
                    }
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.96 }}
                    className={`flex min-h-[44px] items-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-black cursor-grab active:cursor-grabbing transition-all touch-manipulation select-none ${
                      isSelected ? pack.selectedCardClass : pack.surfaceCardClass
                    }`}
                  >
                    {label.emoji && <span>{label.emoji}</span>}
                    <span>{label.text}</span>
                  </motion.button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Pure vector templates without pre-printed text labels on target points/regions
 * so students reason visually instead of matching text-to-text.
 */
export function TemplateSvgDiagram({
  templateId,
  activeAnchorIds,
}: {
  templateId: HotspotTemplateId;
  activeAnchorIds: string[];
}) {
  if (templateId === "coordinate-quadrant") {
    const xOrigin = 60;
    const yOrigin = 250;
    const xStep = 60;
    const yStep = 45;
    const pointCoords: Record<string, [number, number]> = {
      "pt-2-3": [2, 3],
      "pt-3-2": [3, 2],
      "pt-4-1": [4, 1],
      "pt-1-4": [1, 4],
    };

    return (
      <svg viewBox="0 0 400 300" className="h-full w-full">
        <rect width="400" height="300" fill="#FFFFFF" />
        {/* Grid lines (0..5) */}
        {[0, 1, 2, 3, 4, 5].map((n) => {
          const x = xOrigin + n * xStep;
          const y = yOrigin - n * yStep;
          return (
            <g key={n}>
              <line
                x1={x}
                y1={25}
                x2={x}
                y2={yOrigin}
                stroke={n === 0 ? "#1E293B" : "#E2E8F0"}
                strokeWidth={n === 0 ? 2.5 : 1.5}
              />
              <line
                x1={xOrigin}
                y1={y}
                x2={360}
                y2={y}
                stroke={n === 0 ? "#1E293B" : "#E2E8F0"}
                strokeWidth={n === 0 ? 2.5 : 1.5}
              />
              {/* Axis numbers only (0..5) */}
              <text
                x={x}
                y={yOrigin + 20}
                textAnchor="middle"
                fontSize="13"
                fontWeight="800"
                fill="#475569"
              >
                {n}
              </text>
              {n > 0 && (
                <text
                  x={xOrigin - 16}
                  y={y + 4}
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="800"
                  fill="#475569"
                >
                  {n}
                </text>
              )}
            </g>
          );
        })}

        {/* Axis Arrowheads */}
        <polygon points="366,250 356,244 356,256" fill="#1E293B" />
        <polygon points="60,18 54,28 66,28" fill="#1E293B" />

        {/* Unlabeled visual dots for active coordinate points */}
        {activeAnchorIds.map((id) => {
          const coord = pointCoords[id];
          if (!coord) return null;
          const cx = xOrigin + coord[0] * xStep;
          const cy = yOrigin - coord[1] * yStep;
          return (
            <g key={id}>
              <circle
                cx={cx}
                cy={cy}
                r="10"
                fill="#6366F1"
                fillOpacity="0.18"
              />
              <circle
                cx={cx}
                cy={cy}
                r="5.5"
                fill="#4F46E5"
                stroke="#FFFFFF"
                strokeWidth="2"
              />
            </g>
          );
        })}
      </svg>
    );
  }

  if (templateId === "us-colonies-regions") {
    return (
      <svg viewBox="0 0 400 300" className="h-full w-full">
        {/* Atlantic Ocean */}
        <rect width="400" height="300" fill="#DBEAFE" />
        {/* Ocean Wave Accents */}
        <path
          d="M 305 70 Q 320 62 335 70 T 365 70 M 295 140 Q 310 132 325 140 T 355 140 M 280 220 Q 295 212 310 220 T 340 220"
          fill="none"
          stroke="#93C5FD"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Western Interior Landmass */}
        <path
          d="M 0 0 L 295 0 L 265 40 L 245 85 L 220 130 L 200 185 L 175 245 L 160 300 L 0 300 Z"
          fill="#FEF3C7"
        />

        {/* Appalachian Mountain Ridge Silhouettes (no text) */}
        <g fill="#D6D3D1" stroke="#78716C" strokeWidth="2" strokeLinejoin="round">
          <polygon points="150,55 170,22 190,55" />
          <polygon points="135,98 158,60 180,98" />
          <polygon points="118,145 140,104 162,145" />
          <polygon points="98,195 122,152 146,195" />
          <polygon points="82,245 106,204 130,245" />
        </g>

        {/* Southern Colonies (distinct coastal plain region) */}
        <path
          d="M 155 162 L 245 158 L 252 185 L 225 225 L 185 268 L 128 265 L 138 208 Z"
          fill="#FDE68A"
          stroke="#D97706"
          strokeWidth="2.5"
        />

        {/* Middle Colonies (Mid-Atlantic region) */}
        <path
          d="M 185 95 L 258 92 L 268 125 L 245 158 L 155 162 L 168 125 Z"
          fill="#FDBA74"
          stroke="#EA580C"
          strokeWidth="2.5"
        />

        {/* New England Colonies (Northeastern peninsula/coast) */}
        <path
          d="M 225 22 L 296 15 L 312 42 L 288 78 L 258 92 L 185 95 L 205 55 Z"
          fill="#A7F3D0"
          stroke="#059669"
          strokeWidth="2.5"
        />
      </svg>
    );
  }

  // "plant-cell" (clean eukaryotic organelles, zero text labels)
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full">
      <rect width="400" height="300" fill="#F8FAFC" />

      {/* Rigid Outer Cell Wall */}
      <polygon
        points="65,30 335,30 370,150 335,270 65,270 30,150"
        fill="#16A34A"
        stroke="#14532D"
        strokeWidth="5"
        strokeLinejoin="round"
      />

      {/* Inner Cell Membrane */}
      <polygon
        points="78,44 322,44 353,150 322,256 78,256 47,150"
        fill="#FEF9C3"
        stroke="#CA8A04"
        strokeWidth="4"
        strokeLinejoin="round"
      />

      {/* Cytoplasm Interior */}
      <polygon
        points="84,50 316,50 345,150 316,250 84,250 55,150"
        fill="#ECFCCB"
      />

      {/* Large Central Vacuole */}
      <path
        d="M 195 78 C 255 68 312 96 310 150 C 308 205 258 220 205 206 C 175 198 170 148 182 108 C 187 90 189 80 195 78 Z"
        fill="#BAE6FD"
        stroke="#0284C7"
        strokeWidth="3"
      />

      {/* Nucleus + Nucleolus */}
      <circle
        cx="138"
        cy="112"
        r="38"
        fill="#DDD6FE"
        stroke="#7C3AED"
        strokeWidth="3.5"
      />
      <circle cx="134" cy="108" r="14" fill="#6D28D9" />

      {/* Chloroplasts with internal thylakoid stacks */}
      {[
        { cx: 138, cy: 204, rot: -14 },
        { cx: 268, cy: 224, rot: 12 },
        { cx: 102, cy: 158, rot: 28 },
      ].map((chl, i) => (
        <g
          key={i}
          transform={`translate(${chl.cx}, ${chl.cy}) rotate(${chl.rot})`}
        >
          <ellipse
            cx="0"
            cy="0"
            rx="26"
            ry="13"
            fill="#4ADE80"
            stroke="#15803D"
            strokeWidth="2.5"
          />
          <line x1="-14" y1="-3" x2="-4" y2="-3" stroke="#166534" strokeWidth="2.5" />
          <line x1="-14" y1="3" x2="-4" y2="3" stroke="#166534" strokeWidth="2.5" />
          <line x1="4" y1="-3" x2="14" y2="-3" stroke="#166534" strokeWidth="2.5" />
          <line x1="4" y1="3" x2="14" y2="3" stroke="#166534" strokeWidth="2.5" />
        </g>
      ))}
    </svg>
  );
}
