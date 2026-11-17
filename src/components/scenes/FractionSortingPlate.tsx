"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  RadialPiece,
  RadialSortingStage,
  RadialTableBoardState,
} from "@/lib/cartridge/schema";
import {
  getContainerDenomCounts,
  getContainerSum,
  RefereeResult,
} from "@/lib/cartridge/referee";
import { SceneHeader } from "@/components/visuals";
import { OrangeSlice, PlateContainer } from "@/components/OrangeVisuals";
import { CheckCircle2, AlertTriangle, RotateCcw, Sparkles } from "lucide-react";

export interface RadialSceneProps {
  stage: RadialSortingStage;
  board: RadialTableBoardState;
  referee: RefereeResult;
  hasCheckedBoard?: boolean;
  isChecking?: boolean;
  update: (u: Partial<RadialTableBoardState>) => void;
  onAction: (summary: string) => void;
  onImmediateAction?: (summary: string) => void;
}

function describeContainerContents(
  pieces: RadialPiece[],
  locationId: string,
  itemPlural: string
): string {
  const counts = getContainerDenomCounts(pieces, locationId);
  const parts = Object.entries(counts)
    .filter(([, count]) => count > 0)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([denom, count]) => `${count}x 1/${denom}`);
  if (parts.length === 0) return `empty (0 ${itemPlural})`;
  const total = getContainerSum(pieces, locationId);
  return `${parts.join(", ")} (total ${Number(total.toFixed(4))} whole)`;
}

export function FractionSortingPlate({
  stage,
  board,
  referee,
  hasCheckedBoard = false,
  isChecking = false,
  update,
  onAction,
  onImmediateAction,
}: RadialSceneProps) {
  const { config, theme } = stage;
  const centerPieces = board.pieces.filter((p) => p.location === "center");

  const buildSummary = (updatedPieces: RadialPiece[]): string => {
    const parts = config.containers.map(
      (c) =>
        `${c.label} has ${describeContainerContents(
          updatedPieces,
          c.id,
          theme.itemPlural
        )}`
    );
    parts.push(
      `${config.tableLabel} has ${describeContainerContents(
        updatedPieces,
        "center",
        theme.itemPlural
      )}`
    );
    return parts.join("; ");
  };

  const movePieceTo = (pieceId: string, targetLocation: string) => {
    const movedPiece = board.pieces.find((p) => p.id === pieceId);
    if (!movedPiece || movedPiece.location === targetLocation) {
      update({ selectedPieceId: null });
      return;
    }

    const updatedPieces = board.pieces.map((p) =>
      p.id === pieceId ? { ...p, location: targetLocation } : p
    );
    update({ pieces: updatedPieces, selectedPieceId: null });

    const targetLabel =
      targetLocation === "center"
        ? config.tableLabel
        : config.containers.find((c) => c.id === targetLocation)?.label ||
          targetLocation;

    onAction(
      `Moved 1/${movedPiece.denominator} ${theme.itemSingular} to ${targetLabel}. ${buildSummary(
        updatedPieces
      )}`
    );
  };

  const handleResetTable = () => {
    update({
      pieces: config.initialPieces.map((p) => ({ ...p })),
      selectedPieceId: null,
    });
  };

  return (
    <div className="w-full max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SceneHeader
          emoji={theme.badgeEmoji}
          title={stage.title}
          subtitle={stage.subtitle}
        />
        <div className="flex items-center gap-2">
          {/* Referee status pill only appears AFTER student clicks Check My Work */}
          {hasCheckedBoard && referee.activeMisconception ? (
            <span className="flex items-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-black text-rose-700">
              <AlertTriangle className="h-3.5 w-3.5" />
              Check piece sizes!
            </span>
          ) : hasCheckedBoard && referee.boardGoalReached && !referee.bonusNudge ? (
            <span className="flex items-center gap-1.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Board Solved! Explain why to advance
            </span>
          ) : null}

          <button
            type="button"
            onClick={handleResetTable}
            className="flex items-center gap-1.5 rounded-2xl bg-white px-3.5 py-2 text-xs font-black text-slate-600 tactile-card hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Table
          </button>
        </div>
      </div>

      {/* Instruction Pill */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-2.5 text-center text-xs md:text-sm font-bold text-amber-900">
        {board.selectedPieceId
          ? `✨ Now tap a target above to place your ${theme.itemSingular}!`
          : `Tap a ${theme.itemSingular}, then tap a target (or drag it!) • Tap a slice on a target to put it back`}
      </div>

      {/* Target Containers Row */}
      <div
        className={`grid gap-5 ${
          config.containers.length === 1
            ? "mx-auto max-w-md grid-cols-1"
            : "grid-cols-1 md:grid-cols-2"
        }`}
      >
        {config.containers.map((plateConfig) => {
          const piecesOnPlate = board.pieces.filter(
            (p) => p.location === plateConfig.id
          );
          return (
            <PlateContainer
              key={plateConfig.id}
              config={plateConfig}
              theme={theme}
              piecesOnPlate={piecesOnPlate}
              isTargetHighlighted={Boolean(board.selectedPieceId)}
              onPlateClick={() => {
                if (board.selectedPieceId) {
                  movePieceTo(board.selectedPieceId, plateConfig.id);
                }
              }}
              onPieceClick={(pieceId) => movePieceTo(pieceId, "center")}
              onDropPiece={(pieceId) => movePieceTo(pieceId, plateConfig.id)}
            />
          );
        })}
      </div>

      {/* Center Cutting Board / Table */}
      <div className="rounded-[28px] border-[3px] border-dashed border-amber-300 bg-amber-50/60 p-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm font-black uppercase tracking-wider text-amber-900/70">
            🪵 {config.tableLabel} ({centerPieces.length}{" "}
            {centerPieces.length === 1 ? "piece" : "pieces"} on table)
          </span>
          <button
            type="button"
            disabled={isChecking}
            onClick={() => {
              const summary = buildSummary(board.pieces);
              if (onImmediateAction) {
                onImmediateAction(summary);
              } else {
                onAction(summary);
              }
            }}
            className="tactile-btn-amber flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black text-amber-950 disabled:opacity-50 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {isChecking ? "Checking..." : "Check My Work!"}
          </button>
        </div>

        <div className="flex min-h-[126px] flex-wrap items-center justify-center gap-4">
          {centerPieces.length === 0 ? (
            <p className="text-sm font-bold text-amber-700/60 italic">
              All {theme.itemPlural} have been placed!
            </p>
          ) : (
            centerPieces.map((piece) => (
              <motion.div
                key={piece.id}
                layout
                draggable
                onDragStart={(e) => {
                  const dragEvent = e as unknown as React.DragEvent;
                  if (dragEvent.dataTransfer) {
                    dragEvent.dataTransfer.setData("text/plain", piece.id);
                  }
                }}
              >
                <OrangeSlice
                  denominator={piece.denominator}
                  theme={theme}
                  selected={board.selectedPieceId === piece.id}
                  onClick={() =>
                    update({
                      selectedPieceId:
                        board.selectedPieceId === piece.id ? null : piece.id,
                    })
                  }
                />
              </motion.div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
