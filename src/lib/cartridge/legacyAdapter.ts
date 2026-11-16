import type { BoardState } from "@/lib/lessonPrompt";
import { getBuiltInCartridge } from "@/cartridges";
import { PrimitiveBoardState, TutorCartridge } from "./schema";

/**
 * Bridges the legacy Phase-0 BoardState from src/app/page.tsx into the new
 * Cartridge + PrimitiveBoardState contract until Phase 1B migrates the UI.
 */
export function adaptLegacyBoardState(legacy: BoardState): {
  cartridge: TutorCartridge;
  stageNumber: number;
  primitiveState: PrimitiveBoardState;
} {
  const cartridge = getBuiltInCartridge(legacy.moduleId);
  if (!cartridge) {
    throw new Error(`Built-in cartridge "${legacy.moduleId}" not found.`);
  }

  const stageNumber = Math.min(
    Math.max(1, legacy.stage),
    cartridge.stages.length
  );
  const stage = cartridge.stages[stageNumber - 1];

  if (stage.primitive === "RADIAL_SORTING_TABLE") {
    return {
      cartridge,
      stageNumber,
      primitiveState: {
        primitive: "RADIAL_SORTING_TABLE",
        pieces: (legacy.pieces || []).map((p) => ({
          id: p.id,
          denominator: p.denominator,
          location: p.location,
        })),
        selectedPieceId: legacy.selectedPieceId ?? null,
      },
    };
  }

  if (stage.primitive === "FRACTION_BAR_SLICER") {
    if (stage.config.mode === "DUAL_BAR_ALIGN") {
      return {
        cartridge,
        stageNumber,
        primitiveState: {
          primitive: "FRACTION_BAR_SLICER",
          barASubdivisions: legacy.bowlTopSubdivisions ?? 1,
          barBSubdivisions: legacy.bowlBottomSubdivisions ?? 1,
          combinedInTarget: Boolean(legacy.bowlCombined),
          showMisconceptionComparison: false,
          showAlignmentWire: Boolean(legacy.showRedGuideWire),
        },
      };
    }
    return {
      cartridge,
      stageNumber,
      primitiveState: {
        primitive: "FRACTION_BAR_SLICER",
        barASubdivisions: legacy.barASubdivisions ?? 1,
        barBSubdivisions: legacy.barBSubdivisions ?? 1,
        combinedInTarget: Boolean(legacy.combinedInTarget),
        showMisconceptionComparison: Boolean(legacy.showTwoSixthsComparison),
        showAlignmentWire: false,
      },
    };
  }

  return {
    cartridge,
    stageNumber,
    primitiveState: {
      primitive: "BOSS_ERROR_WHITEBOARD",
      pieceSliced: Boolean(legacy.botThirdSliced),
      showSliceHint: Boolean(legacy.showMathBotKnifeHint),
      fixed: Boolean(legacy.mathBotFixed),
    },
  };
}
