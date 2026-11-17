"use client";

import React from "react";
import {
  BossWhiteboardBoardState,
  FractionBarBoardState,
  PrimitiveBoardState,
  RadialTableBoardState,
  StageSpec,
} from "@/lib/cartridge/schema";
import { RefereeResult } from "@/lib/cartridge/referee";
import { FractionSortingPlate } from "@/components/scenes/FractionSortingPlate";
import { JiuJitsuScene } from "@/components/scenes/JiuJitsuScene";
import { WaterBowlScene } from "@/components/scenes/WaterBowlScene";
import { MathBotScene } from "@/components/scenes/MathBotScene";

interface PrimitiveStageRendererProps {
  stage: StageSpec;
  boardState: PrimitiveBoardState;
  refereeResult: RefereeResult;
  hasCheckedBoard: boolean;
  isChecking?: boolean;
  onUpdateState: (partial: Partial<PrimitiveBoardState>) => void;
  onAction: (summary: string) => void;
  onImmediateAction: (summary: string) => void;
}

export function PrimitiveStageRenderer({
  stage,
  boardState,
  refereeResult,
  hasCheckedBoard,
  isChecking = false,
  onUpdateState,
  onAction,
  onImmediateAction,
}: PrimitiveStageRendererProps) {
  if (
    stage.primitive === "RADIAL_SORTING_TABLE" &&
    boardState.primitive === "RADIAL_SORTING_TABLE"
  ) {
    return (
      <FractionSortingPlate
        stage={stage}
        board={boardState}
        referee={refereeResult}
        hasCheckedBoard={hasCheckedBoard}
        isChecking={isChecking}
        update={(u) =>
          onUpdateState(u as Partial<RadialTableBoardState>)
        }
        onAction={onAction}
        onImmediateAction={onImmediateAction}
      />
    );
  }

  if (
    stage.primitive === "FRACTION_BAR_SLICER" &&
    boardState.primitive === "FRACTION_BAR_SLICER"
  ) {
    const useLiquidBowls =
      stage.config.mode === "DUAL_BAR_ALIGN" ||
      stage.theme.visualVariant === "liquid_bowl";

    if (useLiquidBowls) {
      return (
        <WaterBowlScene
          stage={stage}
          board={boardState}
          referee={refereeResult}
          hasCheckedBoard={hasCheckedBoard}
          update={(u) =>
            onUpdateState(u as Partial<FractionBarBoardState>)
          }
          onAction={onAction}
        />
      );
    }

    return (
      <JiuJitsuScene
        stage={stage}
        board={boardState}
        referee={refereeResult}
        hasCheckedBoard={hasCheckedBoard}
        update={(u) =>
          onUpdateState(u as Partial<FractionBarBoardState>)
        }
        onAction={onAction}
      />
    );
  }

  if (
    stage.primitive === "BOSS_ERROR_WHITEBOARD" &&
    boardState.primitive === "BOSS_ERROR_WHITEBOARD"
  ) {
    return (
      <MathBotScene
        stage={stage}
        board={boardState}
        referee={refereeResult}
        update={(u) =>
          onUpdateState(u as Partial<BossWhiteboardBoardState>)
        }
        onAction={onAction}
      />
    );
  }

  return null;
}
