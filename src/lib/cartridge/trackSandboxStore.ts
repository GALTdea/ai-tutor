import { z } from "zod";
import { TutorCartridge } from "./schema";
import {
  CatalogModuleSummary,
  getResolvedTrackSteps,
  getTrackModuleIds,
  parseTrackCatalogIndex,
  parseTrackSpec,
  syncTrackModuleIdsFromSteps,
  TrackCatalogIndex,
  TrackSpec,
  TrackSpecSchema,
} from "./trackSchema";
import type { ResolvedModuleSummary } from "./trackRepository";
import type { CurriculumOverride } from "./curriculumStore";

const TRACK_SANDBOX_STORAGE_KEY = "wondermath_admin_tracks_v1";

export type TrackSourceKind = "published" | "local_draft" | "local_override";

export interface ResolvedTrackEntry {
  track: TrackSpec;
  source: TrackSourceKind;
  isLocalDraft: boolean;
  isLocalOverride: boolean;
  hasPublishedVersion: boolean;
}

export const TrackSandboxStateSchema = z.object({
  schemaVersion: z.literal("1.0").default("1.0"),
  tracks: z.array(TrackSpecSchema).default([]),
  deletedTrackIds: z.array(z.string().min(1)).default([]),
});

export type TrackSandboxState = z.infer<typeof TrackSandboxStateSchema>;

export function createEmptyTrackSandbox(): TrackSandboxState {
  return {
    schemaVersion: "1.0",
    tracks: [],
    deletedTrackIds: [],
  };
}

export function loadTrackSandbox(): TrackSandboxState {
  if (typeof window === "undefined") return createEmptyTrackSandbox();
  try {
    const raw = window.localStorage.getItem(TRACK_SANDBOX_STORAGE_KEY);
    if (!raw) return createEmptyTrackSandbox();
    const parsed = JSON.parse(raw);
    const res = TrackSandboxStateSchema.safeParse(parsed);
    if (!res.success) return createEmptyTrackSandbox();
    return res.data;
  } catch {
    return createEmptyTrackSandbox();
  }
}

export function saveTrackSandbox(state: TrackSandboxState): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(TRACK_SANDBOX_STORAGE_KEY, JSON.stringify(state));
}

/**
 * Pure merge helper:
 * - Published tracks appear in catalog order unless deleted locally in sandbox.deletedTrackIds
 * - Any sandbox track matching a published track ID replaces it in-place as "local_override"
 * - Any sandbox track with a new ID is appended as "local_draft"
 */
export function mergeTracksWithSandbox(
  publishedTracks: TrackSpec[],
  sandbox: TrackSandboxState
): ResolvedTrackEntry[] {
  const deletedSet = new Set(sandbox.deletedTrackIds);
  const sandboxById = new Map(
    sandbox.tracks.map((t) => [t.manifest.id, t] as const)
  );
  const publishedIdSet = new Set(publishedTracks.map((t) => t.manifest.id));
  const result: ResolvedTrackEntry[] = [];

  for (const pub of publishedTracks) {
    const id = pub.manifest.id;
    const override = sandboxById.get(id);
    if (override) {
      result.push({
        track: override,
        source: "local_override",
        isLocalDraft: false,
        isLocalOverride: true,
        hasPublishedVersion: true,
      });
    } else if (!deletedSet.has(id)) {
      result.push({
        track: pub,
        source: "published",
        isLocalDraft: false,
        isLocalOverride: false,
        hasPublishedVersion: true,
      });
    }
  }

  for (const local of sandbox.tracks) {
    if (!publishedIdSet.has(local.manifest.id)) {
      result.push({
        track: local,
        source: "local_draft",
        isLocalDraft: true,
        isLocalOverride: false,
        hasPublishedVersion: false,
      });
    }
  }

  return result;
}

export function upsertSandboxTrackInState(
  rawTrack: unknown,
  currentSandbox: TrackSandboxState
):
  | { success: true; track: TrackSpec; sandbox: TrackSandboxState }
  | { success: false; errors: string[] } {
  const parsed = parseTrackSpec(rawTrack);
  if (!parsed.success) {
    return { success: false, errors: parsed.errors };
  }

  const track = parsed.data;
  const id = track.manifest.id;
  const existingIdx = currentSandbox.tracks.findIndex(
    (t) => t.manifest.id === id
  );

  const nextTracks =
    existingIdx !== -1
      ? currentSandbox.tracks.map((t, idx) => (idx === existingIdx ? track : t))
      : [...currentSandbox.tracks, track];

  const nextSandbox: TrackSandboxState = {
    schemaVersion: "1.0",
    tracks: nextTracks,
    deletedTrackIds: currentSandbox.deletedTrackIds.filter((d) => d !== id),
  };

  return { success: true, track, sandbox: nextSandbox };
}

export function upsertSandboxTrack(
  rawTrack: unknown
):
  | { success: true; track: TrackSpec; sandbox: TrackSandboxState }
  | { success: false; errors: string[] } {
  const current = loadTrackSandbox();
  const res = upsertSandboxTrackInState(rawTrack, current);
  if (res.success) {
    saveTrackSandbox(res.sandbox);
  }
  return res;
}

export function deleteSandboxTrackInState(
  trackId: string,
  publishedTrackIds: string[],
  currentSandbox: TrackSandboxState
): TrackSandboxState {
  const nextTracks = currentSandbox.tracks.filter(
    (t) => t.manifest.id !== trackId
  );
  const isPublished = publishedTrackIds.includes(trackId);
  const nextDeleted =
    isPublished && !currentSandbox.deletedTrackIds.includes(trackId)
      ? [...currentSandbox.deletedTrackIds, trackId]
      : currentSandbox.deletedTrackIds;

  return {
    schemaVersion: "1.0",
    tracks: nextTracks,
    deletedTrackIds: nextDeleted,
  };
}

export function deleteSandboxTrack(
  trackId: string,
  publishedTrackIds: string[]
): TrackSandboxState {
  const next = deleteSandboxTrackInState(
    trackId,
    publishedTrackIds,
    loadTrackSandbox()
  );
  saveTrackSandbox(next);
  return next;
}

export function revertSandboxTrackOverride(trackId: string): TrackSandboxState {
  const current = loadTrackSandbox();
  const next: TrackSandboxState = {
    schemaVersion: "1.0",
    tracks: current.tracks.filter((t) => t.manifest.id !== trackId),
    deletedTrackIds: current.deletedTrackIds.filter((id) => id !== trackId),
  };
  saveTrackSandbox(next);
  return next;
}

export function restorePublishedTrack(trackId: string): TrackSandboxState {
  const current = loadTrackSandbox();
  const next: TrackSandboxState = {
    schemaVersion: "1.0",
    tracks: current.tracks,
    deletedTrackIds: current.deletedTrackIds.filter((id) => id !== trackId),
  };
  saveTrackSandbox(next);
  return next;
}

// ============================================================================
// Pure Track Composition Helpers
// ============================================================================

export function addModuleToTrackSpec(
  track: TrackSpec,
  moduleId: string
): TrackSpec {
  const currentModIds = getTrackModuleIds(track);
  if (currentModIds.includes(moduleId)) return track;
  if (track.steps && track.steps.length > 0) {
    const nextSteps = [...track.steps, { type: "module" as const, moduleId }];
    return {
      ...track,
      steps: nextSteps,
      moduleIds: syncTrackModuleIdsFromSteps(nextSteps),
    };
  }
  return {
    ...track,
    moduleIds: [...track.moduleIds, moduleId],
  };
}

export function removeModuleFromTrackSpec(
  track: TrackSpec,
  moduleId: string
): TrackSpec {
  if (track.steps && track.steps.length > 0) {
    const nextSteps = track.steps.filter(
      (s) => !(s.type === "module" && s.moduleId === moduleId)
    );
    return {
      ...track,
      steps: nextSteps,
      moduleIds: syncTrackModuleIdsFromSteps(nextSteps),
    };
  }
  return {
    ...track,
    moduleIds: track.moduleIds.filter((id) => id !== moduleId),
  };
}

export function moveModuleInTrackSpec(
  track: TrackSpec,
  index: number,
  direction: -1 | 1
): TrackSpec {
  if (track.steps && track.steps.length > 0) {
    const targetIdx = index + direction;
    if (
      index < 0 ||
      index >= track.steps.length ||
      targetIdx < 0 ||
      targetIdx >= track.steps.length
    ) {
      return track;
    }
    const nextSteps = [...track.steps];
    const [moved] = nextSteps.splice(index, 1);
    nextSteps.splice(targetIdx, 0, moved);
    return {
      ...track,
      steps: nextSteps,
      moduleIds: syncTrackModuleIdsFromSteps(nextSteps),
    };
  }
  const targetIdx = index + direction;
  if (
    index < 0 ||
    index >= track.moduleIds.length ||
    targetIdx < 0 ||
    targetIdx >= track.moduleIds.length
  ) {
    return track;
  }
  const nextIds = [...track.moduleIds];
  const [moved] = nextIds.splice(index, 1);
  nextIds.splice(targetIdx, 0, moved);
  return {
    ...track,
    moduleIds: nextIds,
  };
}

export function getTrackMembershipsForModules(
  tracks: TrackSpec[]
): Record<string, TrackSpec[]> {
  const membership: Record<string, TrackSpec[]> = {};
  for (const track of tracks) {
    for (const step of getResolvedTrackSteps(track)) {
      if (step.type !== "module") continue;
      if (!membership[step.moduleId]) {
        membership[step.moduleId] = [];
      }
      membership[step.moduleId].push(track);
    }
  }
  return membership;
}

// ============================================================================
// Catalog & Track Export Helpers
// ============================================================================

export function buildExportableCatalogIndex(
  mergedTracks: TrackSpec[],
  moduleSummaries: ResolvedModuleSummary[],
  curriculumOverrides?: Record<string, CurriculumOverride>
): {
  catalog: TrackCatalogIndex;
  localOnlyModuleIds: string[];
  localOnlyDrafts: TutorCartridge[];
  validationErrors: string[];
} {
  const summaryMap = new Map(moduleSummaries.map((m) => [m.id, m]));
  const referencedModuleIds = new Set<string>();
  for (const track of mergedTracks) {
    for (const modId of getTrackModuleIds(track)) {
      referencedModuleIds.add(modId);
    }
  }

  const catalogSummaries: CatalogModuleSummary[] = moduleSummaries.map((m) => {
    const ov = curriculumOverrides?.[m.id];
    return {
      id: m.id,
      title: m.title,
      subtitle: m.subtitle,
      description: m.description,
      icon: m.icon,
      gradeLevel: m.gradeLevel,
      subject: m.subject,
      chapter: ov?.chapter || m.chapter,
      order: ov?.order ?? m.order,
      skills: ov?.skills || m.skills,
      status: ov?.status ?? m.status ?? "active",
      path: `/content/modules/${m.id}.tutor.json`,
    };
  });

  const localOnlyModuleIds: string[] = [];
  const localOnlyDrafts: TutorCartridge[] = [];
  for (const modId of referencedModuleIds) {
    const summary = summaryMap.get(modId);
    if (summary && !summary.hasPublishedVersion) {
      localOnlyModuleIds.push(modId);
      if (summary.cartridge) {
        localOnlyDrafts.push(summary.cartridge);
      }
    }
  }

  const candidate: TrackCatalogIndex = {
    schemaVersion: "1.0",
    updatedAt: new Date().toISOString(),
    tracks: mergedTracks,
    moduleSummaries: catalogSummaries,
  };

  const parsed = parseTrackCatalogIndex(candidate);
  if (!parsed.success) {
    return {
      catalog: candidate,
      localOnlyModuleIds,
      localOnlyDrafts,
      validationErrors: parsed.errors,
    };
  }

  return {
    catalog: parsed.data,
    localOnlyModuleIds,
    localOnlyDrafts,
    validationErrors: [],
  };
}

export function slugifyTrackId(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

function triggerJsonDownload(filename: string, data: unknown): void {
  if (typeof window === "undefined") return;
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadCatalogJsonFile(catalog: TrackCatalogIndex): void {
  triggerJsonDownload("catalog.json", catalog);
}

export function downloadTrackJsonFile(track: TrackSpec): void {
  triggerJsonDownload(`${track.manifest.id}.track.json`, track);
}
