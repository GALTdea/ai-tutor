"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  BoardState,
  ORANGE_STAGE_METADATA,
  OrangePiece,
  getInitialOrangePieces,
  getPlateCounts,
  getPlateTotal,
} from "@/lib/lessonPrompt";
import { SceneHeader } from "@/components/visuals";
import { OrangeSlice, PlateContainer } from "@/components/OrangeVisuals";
import { RotateCcw, Sparkles } from "lucide-react";

export interface SceneProps {
  board: BoardState;
  update: (u: Partial<BoardState>) => void;
  onAction: (summary: string) => void;
}

function describePlateContents(pieces: OrangePiece[], locationId: string): string {
  const counts = getPlateCounts(pieces, locationId);
  const parts: string[] = [];
  if (counts.halves > 0)
    parts.push(`${counts.halves} ${counts.halves === 1 ? "half" : "halves"}`);
  if (counts.quarters > 0)
    parts.push(
      `${counts.quarters} ${counts.quarters === 1 ? "quarter" : "quarters"}`
    );
  if (counts.eighths > 0)
    parts.push(
      `${counts.eighths} ${counts.eighths === 1 ? "eighth" : "eighths"}`
    );
  if (parts.length === 0) return "empty";
  const total = getPlateTotal(pieces, locationId);
  return `${parts.join(" and ")} (total ${total} whole)`;
}

export function FractionSortingPlate({ board, update, onAction }: SceneProps) {
  const orangeStage = (
    board.stage === 1 || board.stage === 2 || board.stage === 3
      ? board.stage
      : 1
  ) as 1 | 2 | 3;

  const meta = ORANGE_STAGE_METADATA[orangeStage];
  const centerPieces = board.pieces.filter((p) => p.location === "center");

  const buildSummary = (updatedPieces: OrangePiece[]): string => {
    if (orangeStage === 1) {
      const halvesDesc = describePlateContents(updatedPieces, "plate-halves");
      const quartersDesc = describePlateContents(
        updatedPieces,
        "plate-quarters"
      );
      const centerDesc = describePlateContents(updatedPieces, "center");
      return `Halves Plate has ${halvesDesc}; Quarters Plate has ${quartersDesc}; Center table has ${centerDesc}.`;
    }
    if (orangeStage === 2) {
      const giannaDesc = describePlateContents(updatedPieces, "plate-gianna");
      const giulianaDesc = describePlateContents(
        updatedPieces,
        "plate-giuliana"
      );
      const centerCount = updatedPieces.filter(
        (p) => p.location === "center"
      ).length;
      return `Gianna's plate has ${giannaDesc}; Giuliana's plate has ${giulianaDesc}; ${centerCount} pieces left in center.`;
    }
    const blenderDesc = describePlateContents(updatedPieces, "blender");
    return `Nani's Blender has ${blenderDesc}.`;
  };

  const checkAndNotifyMilestone = (
    updatedPieces: OrangePiece[],
    movedPiece: OrangePiece,
    targetLocation: string
  ) => {
    if (orangeStage === 1) {
      // Trigger immediately if student puts the 1/8 piece onto a sorting plate
      if (
        movedPiece.denominator === 8 &&
        (targetLocation === "plate-halves" || targetLocation === "plate-quarters")
      ) {
        onAction(
          `Placed the 1/8 piece onto ${
            targetLocation === "plate-halves"
              ? "Halves Plate"
              : "Quarters Plate"
          }. ${buildSummary(updatedPieces)}`
        );
        return;
      }

      // Trigger when all halves and quarters are correctly sorted and only 1/8 remains in center
      const halvesCounts = getPlateCounts(updatedPieces, "plate-halves");
      const quartersCounts = getPlateCounts(updatedPieces, "plate-quarters");
      const centerCounts = getPlateCounts(updatedPieces, "center");
      const allSorted =
        halvesCounts.halves === 3 &&
        halvesCounts.quarters === 0 &&
        halvesCounts.eighths === 0 &&
        quartersCounts.quarters === 2 &&
        quartersCounts.halves === 0 &&
        quartersCounts.eighths === 0 &&
        centerCounts.eighths === 1 &&
        centerCounts.halves === 0 &&
        centerCounts.quarters === 0;

      if (allSorted) {
        onAction(
          `Sorted all 3 halves onto Halves Plate, both quarters onto Quarters Plate, and left the 1/8 piece in the center.`
        );
      }
      return;
    }

    if (orangeStage === 2) {
      const remaining = updatedPieces.filter((p) => p.location === "center");
      const giannaTotal = getPlateTotal(updatedPieces, "plate-gianna");
      const giulianaTotal = getPlateTotal(updatedPieces, "plate-giuliana");

      if (
        remaining.length === 0 &&
        giannaTotal > 0 &&
        Math.abs(giannaTotal - giulianaTotal) < 0.001
      ) {
        onAction(
          `Finished dividing all pieces equally! ${buildSummary(updatedPieces)}`
        );
      }
      return;
    }

    if (orangeStage === 3) {
      const blenderTotal = getPlateTotal(updatedPieces, "blender");
      if (Math.abs(blenderTotal - 0.75) < 0.001) {
        onAction(
          `Reached exactly 3/4 in Nani's Blender! ${buildSummary(updatedPieces)}`
        );
      } else if (blenderTotal > 0.75) {
        onAction(
          `Put more than 3/4 into Nani's Blender (${blenderTotal} whole). ${buildSummary(
            updatedPieces
          )}`
        );
      }
    }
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
    checkAndNotifyMilestone(updatedPieces, movedPiece, targetLocation);
  };

  const handleResetTable = () => {
    update({
      pieces: getInitialOrangePieces(orangeStage),
      selectedPieceId: null,
    });
  };

  return (
    <div className="w-full max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SceneHeader emoji="🍊" title={meta.title} subtitle={meta.subtitle} />
        <button
          type="button"
          onClick={handleResetTable}
          className="flex items-center gap-1.5 rounded-2xl bg-white px-3.5 py-2 text-xs font-black text-slate-600 tactile-card hover:bg-slate-50 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Table
        </button>
      </div>

      {/* Instruction Pill */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-2.5 text-center text-xs md:text-sm font-bold text-amber-900">
        {board.selectedPieceId
          ? "✨ Now tap a plate above to place your orange slice!"
          : "Tap an orange piece, then tap a plate (or drag it!) • Tap a slice on a plate to put it back"}
      </div>

      {/* Target Plates Row */}
      <div
        className={`grid gap-5 ${
          meta.plates.length === 1
            ? "mx-auto max-w-md grid-cols-1"
            : "grid-cols-1 md:grid-cols-2"
        }`}
      >
        {meta.plates.map((plateConfig) => {
          const piecesOnPlate = board.pieces.filter(
            (p) => p.location === plateConfig.id
          );
          return (
            <PlateContainer
              key={plateConfig.id}
              config={plateConfig}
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

      {/* Center Cutting Board / Snack Table */}
      <div className="rounded-[28px] border-[3px] border-dashed border-amber-300 bg-amber-50/60 p-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm font-black uppercase tracking-wider text-amber-900/70">
            🪵 Cutting Board ({centerPieces.length}{" "}
            {centerPieces.length === 1 ? "piece" : "pieces"} on table)
          </span>
          <button
            type="button"
            onClick={() => onAction(buildSummary(board.pieces))}
            className="tactile-btn-amber flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black text-amber-950 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Check My Plates!
          </button>
        </div>

        <div className="flex min-h-[126px] flex-wrap items-center justify-center gap-4">
          {centerPieces.length === 0 ? (
            <p className="text-sm font-bold text-amber-700/60 italic">
              All orange pieces have been placed on the plates!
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
