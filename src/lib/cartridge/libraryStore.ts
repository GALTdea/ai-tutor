import { BUILT_IN_CARTRIDGES } from "@/cartridges";
import { parseCartridge, TutorCartridge } from "./schema";

const STORAGE_KEY = "wondermath_custom_cartridges_v1";

/**
 * Loads and validates all user-installed custom cartridges from browser localStorage.
 */
export function loadCustomCartridges(): TutorCartridge[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsedList = JSON.parse(raw);
    if (!Array.isArray(parsedList)) return [];

    const valid: TutorCartridge[] = [];
    for (const item of parsedList) {
      const result = parseCartridge(item);
      if (result.success) {
        valid.push(result.data);
      }
    }
    return valid;
  } catch {
    return [];
  }
}

function persistCustomCartridges(cartridges: TutorCartridge[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cartridges));
}

/**
 * Validates raw JSON (string or parsed object) against TutorCartridgeSchema,
 * protects built-in cartridge IDs from accidental overwrite, and saves to localStorage.
 */
export function installCustomCartridge(
  rawInput: string | unknown
):
  | {
      success: true;
      cartridge: TutorCartridge;
      customCartridges: TutorCartridge[];
      renamedFromId?: string;
    }
  | { success: false; errors: string[] } {
  let parsedJson: unknown = rawInput;
  if (typeof rawInput === "string") {
    try {
      parsedJson = JSON.parse(rawInput);
    } catch (err: any) {
      return {
        success: false,
        errors: [
          `Invalid JSON syntax: ${err?.message || "Could not parse JSON text."}`,
        ],
      };
    }
  }

  const validation = parseCartridge(parsedJson);
  if (!validation.success) {
    return { success: false, errors: validation.errors };
  }

  let cartridge = validation.data;
  let renamedFromId: string | undefined;

  const builtInIds = new Set(BUILT_IN_CARTRIDGES.map((c) => c.manifest.id));
  if (builtInIds.has(cartridge.manifest.id)) {
    renamedFromId = cartridge.manifest.id;
    const suffix = Date.now().toString(36).slice(-4);
    cartridge = {
      ...cartridge,
      manifest: {
        ...cartridge.manifest,
        id: `${cartridge.manifest.id}-custom-${suffix}`,
        forkedFrom: cartridge.manifest.forkedFrom ?? renamedFromId,
      },
    };
  }

  const existing = loadCustomCartridges();
  const filtered = existing.filter(
    (c) => c.manifest.id !== cartridge.manifest.id
  );
  const updated = [cartridge, ...filtered];
  persistCustomCartridges(updated);

  return {
    success: true,
    cartridge,
    customCartridges: updated,
    renamedFromId,
  };
}

/**
 * Removes a user-installed cartridge from localStorage by manifest.id.
 */
export function uninstallCustomCartridge(id: string): TutorCartridge[] {
  const existing = loadCustomCartridges();
  const updated = existing.filter((c) => c.manifest.id !== id);
  persistCustomCartridges(updated);
  return updated;
}

/**
 * Exports any cartridge as a formatted `<id>.tutor.json` file download.
 */
export function downloadCartridgeFile(cartridge: TutorCartridge): void {
  if (typeof window === "undefined") return;
  const json = JSON.stringify(cartridge, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${cartridge.manifest.id}.tutor.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
