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
 * Validates raw JSON (string or parsed object) against TutorCartridgeSchema
 * and saves to the localStorage Local Draft Sandbox.
 * Drafts keep their exact manifest.id so they override published/built-in modules locally
 * until discarded or committed to public/content/.
 */
export function installCustomCartridge(
  rawInput: string | unknown
):
  | {
      success: true;
      cartridge: TutorCartridge;
      customCartridges: TutorCartridge[];
      overrodeBuiltInId?: string;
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

  const cartridge = validation.data;
  const builtInIds = new Set(BUILT_IN_CARTRIDGES.map((c) => c.manifest.id));
  const overrodeBuiltInId = builtInIds.has(cartridge.manifest.id)
    ? cartridge.manifest.id
    : undefined;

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
    overrodeBuiltInId,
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
