import { z } from "zod";

const CONTROL_CHARS_RE = /[\u0000-\u001f\u007f]/;

/**
 * Validates URLs/paths for Stage 0 THEATER_BUNDLE assets (manifest.json, .mp4/.webm, .vtt).
 * Accepts safe repo-relative `/content/media/...` paths or `https://` URLs (plus localhost HTTP for dev).
 */
export function isSafeTheaterAssetUrl(
  rawUrl: string,
  allowedExtensions: string[]
): { ok: true; url: string } | { ok: false; error: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed || CONTROL_CHARS_RE.test(trimmed)) {
    return { ok: false, error: "Media path cannot be empty or contain control characters." };
  }

  const lowerAllowed = allowedExtensions.map((ext) => ext.toLowerCase());
  const hasAllowedExtension = (pathname: string) =>
    lowerAllowed.some((ext) => pathname.toLowerCase().endsWith(ext));

  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//") || trimmed.includes("\\")) {
      return { ok: false, error: "Relative media path contains invalid slashes." };
    }
    const cleanPath = trimmed.split(/[?#]/)[0];
    const segments = cleanPath.split("/").filter(Boolean);
    if (segments.some((seg) => seg === "." || seg === "..")) {
      return { ok: false, error: "Relative media path cannot contain traversal segments." };
    }
    if (!cleanPath.startsWith("/content/media/")) {
      return {
        ok: false,
        error: "Relative THEATER_BUNDLE assets must live under /content/media/.",
      };
    }
    if (!hasAllowedExtension(cleanPath)) {
      return {
        ok: false,
        error: `Asset path must end with ${allowedExtensions.join(" or ")}.`,
      };
    }
    return { ok: true, url: trimmed };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      ok: false,
      error: `URL must be a /content/media/ path or valid https:// URL ending in ${allowedExtensions.join("/")}.`,
    };
  }

  const isLocalHttp =
    parsed.protocol === "http:" &&
    (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1");
  if (parsed.protocol !== "https:" && !isLocalHttp) {
    return {
      ok: false,
      error: "Remote THEATER_BUNDLE assets must use https://.",
    };
  }

  if (!hasAllowedExtension(parsed.pathname)) {
    return {
      ok: false,
      error: `Remote asset URL must end with ${allowedExtensions.join(" or ")}.`,
    };
  }

  return { ok: true, url: parsed.toString() };
}

export const TheaterCheckpointOptionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  isCorrect: z.boolean(),
  trapId: z.string().min(1).optional(),
});

export type TheaterCheckpointOption = z.infer<typeof TheaterCheckpointOptionSchema>;

export const TheaterBeatSchema = z.object({
  id: z.string().min(1),
  startSec: z.number().min(0).max(36000),
  endSec: z.number().positive().max(36000),
  headline: z.string().min(1),
  narration: z.string().min(1).max(1000),
  visualSummary: z.string().min(1).max(1000),
});

export type TheaterBeat = z.infer<typeof TheaterBeatSchema>;

export const TheaterCheckpointSchema = z.object({
  id: z.string().min(1),
  timeSec: z.number().min(0).max(36000),
  question: z.string().min(1),
  options: z.array(TheaterCheckpointOptionSchema).min(2).max(4),
});

export type TheaterCheckpoint = z.infer<typeof TheaterCheckpointSchema>;

export const TheaterManifestSchema = z.object({
  schemaVersion: z.literal("1.0"),
  moduleId: z.string().min(1),
  title: z.string().min(1),
  mediaSrc: z.string().min(1),
  durationSec: z.number().positive().max(36000),
  captionsVttUrl: z.string().min(1).optional(),
  beats: z.array(TheaterBeatSchema).min(1).max(30),
  checkpoints: z.array(TheaterCheckpointSchema).max(6).default([]),
});

export type TheaterManifest = z.infer<typeof TheaterManifestSchema>;

export function validateTheaterManifestData(manifest: TheaterManifest): string[] {
  const errors: string[] = [];

  const mediaCheck = isSafeTheaterAssetUrl(manifest.mediaSrc, [".mp4", ".webm"]);
  if (!mediaCheck.ok) {
    errors.push(`mediaSrc: ${mediaCheck.error}`);
  }

  if (manifest.captionsVttUrl) {
    const vttCheck = isSafeTheaterAssetUrl(manifest.captionsVttUrl, [".vtt"]);
    if (!vttCheck.ok) {
      errors.push(`captionsVttUrl: ${vttCheck.error}`);
    }
  }

  const seenBeatIds = new Set<string>();
  let prevEnd = 0;
  manifest.beats.forEach((beat, idx) => {
    const prefix = `beats[${idx}] (${beat.id})`;
    if (seenBeatIds.has(beat.id)) {
      errors.push(`${prefix}: duplicate beat id "${beat.id}".`);
    }
    seenBeatIds.add(beat.id);

    if (beat.endSec <= beat.startSec) {
      errors.push(
        `${prefix}: endSec (${beat.endSec}) must be greater than startSec (${beat.startSec}).`
      );
    }
    if (beat.endSec > manifest.durationSec + 0.25) {
      errors.push(
        `${prefix}: endSec (${beat.endSec}) exceeds durationSec (${manifest.durationSec}).`
      );
    }
    if (idx > 0 && beat.startSec < prevEnd - 0.05) {
      errors.push(
        `${prefix}: startSec (${beat.startSec}) overlaps previous beat endSec (${prevEnd}).`
      );
    }
    prevEnd = beat.endSec;
  });

  const seenCpIds = new Set<string>();
  manifest.checkpoints.forEach((cp, idx) => {
    const prefix = `checkpoints[${idx}] (${cp.id})`;
    if (seenCpIds.has(cp.id)) {
      errors.push(`${prefix}: duplicate checkpoint id "${cp.id}".`);
    }
    seenCpIds.add(cp.id);

    if (cp.timeSec > manifest.durationSec) {
      errors.push(
        `${prefix}: timeSec (${cp.timeSec}) exceeds durationSec (${manifest.durationSec}).`
      );
    }

    const optIds = new Set<string>();
    let hasCorrect = false;
    let hasIncorrect = false;
    cp.options.forEach((opt, oIdx) => {
      if (optIds.has(opt.id)) {
        errors.push(`${prefix}.options[${oIdx}]: duplicate option id "${opt.id}".`);
      }
      optIds.add(opt.id);
      if (opt.isCorrect) hasCorrect = true;
      else hasIncorrect = true;
    });
    if (!hasCorrect) {
      errors.push(`${prefix}: must include at least one isCorrect: true option.`);
    }
    if (!hasIncorrect) {
      errors.push(`${prefix}: must include at least one isCorrect: false option.`);
    }
  });

  return errors;
}

export function parseTheaterManifest(raw: unknown):
  | { success: true; data: TheaterManifest }
  | { success: false; errors: string[] } {
  const parsed = TheaterManifestSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      errors: parsed.error.issues.map((issue) => {
        const p = issue.path.length > 0 ? issue.path.join(".") : "root";
        return `${p}: ${issue.message}`;
      }),
    };
  }

  const semanticErrors = validateTheaterManifestData(parsed.data);
  if (semanticErrors.length > 0) {
    return { success: false, errors: semanticErrors };
  }

  return { success: true, data: parsed.data };
}

const manifestCache = new Map<string, TheaterManifest>();

export function clearTheaterManifestCache(): void {
  manifestCache.clear();
}

export async function loadTheaterManifest(
  manifestUrl: string
): Promise<TheaterManifest> {
  const urlCheck = isSafeTheaterAssetUrl(manifestUrl, [".json"]);
  if (!urlCheck.ok) {
    throw new Error(urlCheck.error);
  }

  const cached = manifestCache.get(urlCheck.url);
  if (cached) return cached;

  const res = await fetch(urlCheck.url, { cache: "default" });
  if (!res.ok) {
    throw new Error(`Failed to load theater manifest (${res.status}).`);
  }
  const json: unknown = await res.json();
  const parsed = parseTheaterManifest(json);
  if (!parsed.success) {
    throw new Error(`Invalid theater manifest: ${parsed.errors.join("; ")}`);
  }

  manifestCache.set(urlCheck.url, parsed.data);
  return parsed.data;
}
