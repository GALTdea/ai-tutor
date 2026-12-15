import fs from "node:fs";
import path from "node:path";
import { LayerAssetSlots } from "./types";

export interface SharedAssetEntry {
  slotKey: keyof Pick<
    LayerAssetSlots,
    "backgroundPlateUrl" | "traySpriteUrl" | "cobaltTileSpriteUrl" | "amberTileSpriteUrl"
  >;
  candidateFilenames: string[];
}

export const FRACTION_ENGINE_SHARED_DIR = path.join("assets", "shared", "fraction-engine");

const FRACTION_ENGINE_ENTRIES: SharedAssetEntry[] = [
  {
    slotKey: "backgroundPlateUrl",
    candidateFilenames: ["workbench_plate.jpg", "workbench_plate.png"],
  },
  {
    slotKey: "traySpriteUrl",
    candidateFilenames: ["brass_whole_tray.png"],
  },
  {
    slotKey: "cobaltTileSpriteUrl",
    candidateFilenames: ["acrylic_bar_thirds.png"],
  },
  {
    slotKey: "amberTileSpriteUrl",
    candidateFilenames: ["acrylic_bar_fourths.png"],
  },
];

/**
 * Copies available Nano Banana 3 layered assets from a shared asset folder
 * into Remotion's static `public/` directory and returns populated slot URLs.
 * Missing files remain undefined so components render clean SVG fallbacks.
 */
export function resolveSharedFolderAssets(options: {
  pipelineDir: string;
  sharedRelDir: string;
  entries: SharedAssetEntry[];
}): Partial<LayerAssetSlots> {
  const { pipelineDir, sharedRelDir, entries } = options;
  const sourceDir = path.join(pipelineDir, sharedRelDir);
  const publicSubdir = sharedRelDir.replace(/\\/g, "/");
  const targetDir = path.join(pipelineDir, "public", sharedRelDir);

  const resolved: Partial<LayerAssetSlots> = {};

  for (const entry of entries) {
    let matchedFilename: string | undefined;
    for (const candidate of entry.candidateFilenames) {
      const candidatePath = path.join(sourceDir, candidate);
      if (fs.existsSync(candidatePath) && fs.statSync(candidatePath).isFile()) {
        matchedFilename = candidate;
        break;
      }
    }

    if (!matchedFilename) {
      console.warn(
        `  ⚠️ Shared asset missing for ${entry.slotKey} (checked ${entry.candidateFilenames.join(", ")}) — using tactile SVG fallback.`
      );
      continue;
    }

    fs.mkdirSync(targetDir, { recursive: true });
    const srcFile = path.join(sourceDir, matchedFilename);
    const destFile = path.join(targetDir, matchedFilename);
    fs.copyFileSync(srcFile, destFile);
    resolved[entry.slotKey] = `${publicSubdir}/${matchedFilename}`;
  }

  return resolved;
}

/**
 * Loads reusable Nano Banana 3 assets from `tools/theater-pipeline/assets/shared/fraction-engine/`
 * and merges them behind any explicit per-lesson `assetSlots` overrides.
 */
export function resolveFractionEngineAssets(
  pipelineDir: string,
  lessonOverrides?: LayerAssetSlots
): LayerAssetSlots {
  const shared = resolveSharedFolderAssets({
    pipelineDir,
    sharedRelDir: FRACTION_ENGINE_SHARED_DIR,
    entries: FRACTION_ENGINE_ENTRIES,
  });

  return {
    ...shared,
    ...lessonOverrides,
  };
}
