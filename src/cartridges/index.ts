import orangesRaw from "./oranges.tutor.json";
import barsRaw from "./bars.tutor.json";
import { parseCartridge, TutorCartridge } from "@/lib/cartridge/schema";

function loadBuiltIn(raw: unknown, name: string): TutorCartridge {
  const parsed = parseCartridge(raw);
  if (!parsed.success) {
    throw new Error(
      `Invalid built-in cartridge "${name}": ${parsed.errors.join("; ")}`
    );
  }
  return parsed.data;
}

export const ORANGES_CARTRIDGE: TutorCartridge = loadBuiltIn(
  orangesRaw,
  "oranges.tutor.json"
);

export const BARS_CARTRIDGE: TutorCartridge = loadBuiltIn(
  barsRaw,
  "bars.tutor.json"
);

export const BUILT_IN_CARTRIDGES: TutorCartridge[] = [
  ORANGES_CARTRIDGE,
  BARS_CARTRIDGE,
];

export function getBuiltInCartridge(id: string): TutorCartridge | undefined {
  return BUILT_IN_CARTRIDGES.find((c) => c.manifest.id === id);
}
