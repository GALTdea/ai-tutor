"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  BucketClassifierBoardState,
  BucketClassifierStage,
} from "@/lib/cartridge/schema";
import { RefereeResult } from "@/lib/cartridge/referee";
import { SceneHeader } from "@/components/visuals";
import { resolveVisualPack } from "@/components/visualPacks";
import { AlertTriangle, CheckCircle2, RotateCcw, Sparkles } from "lucide-react";

export interface BucketClassifierSceneProps {
  stage: BucketClassifierStage;
  board: BucketClassifierBoardState;
  referee: RefereeResult;
  hasCheckedBoard?: boolean;
  update: (u: Partial<BucketClassifierBoardState>) => void;
  onAction: (summary: string) => void;
}

export function BucketClassifierScene({
  stage,
  board,
  referee,
  hasCheckedBoard = false,
  update,
  onAction,
}: BucketClassifierSceneProps) {
  const { config, theme } = stage;
  const pack = resolveVisualPack(theme);
  const [dragOverZone, setDragOverZone] = useState<string | null>(null);

  // Build expected bucket lookup for 3-strike misplaced-card scaffold
  const expectedBucketByItem: Record<string, string> = {};
  for (const [bucketId, itemIds] of Object.entries(
    stage.referee.boardGoal.mapping
  )) {
    for (const itemId of itemIds) {
      expectedBucketByItem[itemId] = bucketId;
    }
  }

  const moveItemTo = (itemId: string, targetZone: string) => {
    const currentLoc = board.placements[itemId] ?? "deck";
    if (currentLoc === targetZone) {
      update({ selectedItemId: null });
      return;
    }

    const updatedPlacements = { ...board.placements, [itemId]: targetZone };
    update({ placements: updatedPlacements, selectedItemId: null });

    const itemLabel =
      config.items.find((i) => i.id === itemId)?.label || itemId;
    const zoneLabel =
      targetZone === "deck"
        ? config.deckLabel
        : config.buckets.find((b) => b.id === targetZone)?.label || targetZone;

    onAction(`Moved "${itemLabel}" to ${zoneLabel}`);
  };

  const resetBoard = () => {
    const resetPlacements: Record<string, string> = {};
    for (const item of config.items) {
      resetPlacements[item.id] = "deck";
    }
    update({
      placements: resetPlacements,
      selectedItemId: null,
      showMisplacedHints: false,
    });
    onAction(`Reset all ${theme.itemPlural} back to ${config.deckLabel}`);
  };

  const deckItems = config.items.filter(
    (item) => (board.placements[item.id] ?? "deck") === "deck"
  );

  const bucketGridCols =
    config.buckets.length === 2
      ? "md:grid-cols-2"
      : config.buckets.length === 3
      ? "md:grid-cols-3"
      : "md:grid-cols-2 lg:grid-cols-4";

  const renderCard = (item: (typeof config.items)[number], location: string) => {
    const isSelected = board.selectedItemId === item.id;
    const isMisplaced =
      board.showMisplacedHints &&
      location !== "deck" &&
      expectedBucketByItem[item.id] !== location;

    return (
      <motion.div
        key={item.id}
        layout
        draggable
        onDragStart={(e) => {
          const dt = (e as unknown as React.DragEvent).dataTransfer;
          if (dt) {
            dt.setData("text/plain", item.id);
            dt.effectAllowed = "move";
          }
          update({ selectedItemId: item.id });
        }}
        onClick={(e) => {
          e.stopPropagation();
          update({
            selectedItemId: isSelected ? null : item.id,
          });
        }}
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.97 }}
        className={`min-h-[44px] cursor-grab active:cursor-grabbing rounded-2xl px-3.5 py-2.5 shadow-sm transition-all select-none touch-manipulation ${
          isSelected
            ? pack.selectedCardClass
            : isMisplaced
            ? "border-2 border-amber-400 bg-amber-50 text-amber-950 ring-2 ring-amber-300"
            : pack.surfaceCardClass
        }`}
      >
        <div className="flex items-center gap-2">
          {item.emoji && <span className="text-xl leading-none">{item.emoji}</span>}
          <div className="min-w-0">
            <div className="text-sm font-black leading-tight">{item.label}</div>
            {item.subtitle && (
              <div className="text-[11px] font-semibold opacity-75 leading-tight mt-0.5">
                {item.subtitle}
              </div>
            )}
          </div>
          {isMisplaced && (
            <span
              title="Check if this card belongs here"
              className="ml-auto text-xs font-black text-amber-600"
            >
              ⚠️
            </span>
          )}
        </div>
      </motion.div>
    );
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

      {/* Main Container */}
      <div className={`p-5 md:p-6 space-y-5 tactile-card ${pack.boardContainerClass}`}>
        {/* Status Banner (shown only after Check My Work) */}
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
                <span>All {theme.itemPlural} sorted! Answer Coach&apos;s question below.</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-black text-amber-800">
                <Sparkles className="h-4 w-4 text-amber-600" />
                <span>Keep sorting — check each bucket carefully!</span>
              </div>
            )}
          </div>
        )}

        {/* Source Deck */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOverZone("deck");
          }}
          onDragLeave={() => setDragOverZone(null)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOverZone(null);
            const droppedId = e.dataTransfer.getData("text/plain") || board.selectedItemId;
            if (droppedId) moveItemTo(droppedId, "deck");
          }}
          onClick={() => {
            if (board.selectedItemId) moveItemTo(board.selectedItemId, "deck");
          }}
          className={`rounded-2xl p-4 transition-colors ${pack.mutedZoneClass} ${
            dragOverZone === "deck" ? "ring-2 ring-amber-400" : ""
          }`}
        >
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider opacity-80">
              {config.deckLabel} ({deckItems.length})
            </span>
            <span className="text-[11px] font-bold opacity-70">
              {board.selectedItemId
                ? "Tap a bucket below to place selected card"
                : "Drag a card or tap to select, then tap a bucket"}
            </span>
          </div>

          {deckItems.length === 0 ? (
            <div className="py-3 text-center text-xs font-bold opacity-70">
              All {theme.itemPlural} placed into buckets! (Tap or drag any card back here to adjust.)
            </div>
          ) : (
            <div className="flex flex-wrap gap-2.5">
              {deckItems.map((item) => renderCard(item, "deck"))}
            </div>
          )}
        </div>

        {/* Category Buckets */}
        <div className={`grid grid-cols-1 gap-4 ${bucketGridCols}`}>
          {config.buckets.map((bucket) => {
            const bucketItems = config.items.filter(
              (item) => board.placements[item.id] === bucket.id
            );
            const isOver = dragOverZone === bucket.id;

            return (
              <div
                key={bucket.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverZone(bucket.id);
                }}
                onDragLeave={() => setDragOverZone(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverZone(null);
                  const droppedId =
                    e.dataTransfer.getData("text/plain") || board.selectedItemId;
                  if (droppedId) moveItemTo(droppedId, bucket.id);
                }}
                onClick={() => {
                  if (board.selectedItemId) {
                    moveItemTo(board.selectedItemId, bucket.id);
                  }
                }}
                className={`min-h-[160px] rounded-2xl p-4 transition-all flex flex-col touch-manipulation ${
                  pack.surfaceCardClass
                } ${
                  isOver || board.selectedItemId
                    ? "ring-2 ring-amber-400/80 cursor-pointer"
                    : ""
                }`}
              >
                <div className="mb-3 flex items-center gap-2 border-b border-current/10 pb-2">
                  {bucket.icon && <span className="text-2xl">{bucket.icon}</span>}
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-black leading-tight">
                      {bucket.label}
                    </h3>
                    {bucket.subtitle && (
                      <p className="text-[11px] font-semibold opacity-70">
                        {bucket.subtitle}
                      </p>
                    )}
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-black ${pack.badgeClass}`}
                  >
                    {bucketItems.length}
                  </span>
                </div>

                <div className="flex flex-1 flex-col gap-2">
                  {bucketItems.length === 0 ? (
                    <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-current/20 p-3 text-center text-xs font-bold opacity-55">
                      Drop {theme.itemPlural} here
                    </div>
                  ) : (
                    bucketItems.map((item) => renderCard(item, bucket.id))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
