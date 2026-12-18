import { BUILT_IN_CARTRIDGES } from "@/cartridges";
import { parseCartridge, TutorCartridge } from "./schema";
import { loadCustomCartridges } from "./libraryStore";
import {
  CatalogModuleSummary,
  ContentStatus,
  getResolvedTrackSteps,
  PaperCheckpointStep,
  parseTrackCatalogIndex,
  TrackCatalogIndex,
  TrackSpec,
  TrackStepSpec,
} from "./trackSchema";
import type { CurriculumOverride } from "./curriculumStore";
import {
  ChildProfile,
  getModuleLearningStatus,
  getNextUncompletedModuleId,
  isTrackStepCompleted,
  ModuleLearningBadge,
} from "@/lib/profile/profileStore";
import {
  loadTrackSandbox,
  mergeTracksWithSandbox,
  ResolvedTrackEntry,
  TrackSandboxState,
} from "./trackSandboxStore";

export type ModuleSourceKind = "local_draft" | "published" | "ssr_default";

export interface ResolvedModuleSummary {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  icon: string;
  gradeLevel: string;
  subject: string;
  chapter: string;
  order: number;
  skills: string[];
  status: ContentStatus;
  path?: string;
  source: ModuleSourceKind;
  isLocalDraft: boolean;
  hasPublishedVersion: boolean;
  cartridge?: TutorCartridge;
}

export interface TrackStepProgress {
  stepType: "module" | "paper_checkpoint";
  stepId: string;
  moduleId: string;
  title: string;
  icon: string;
  completed: boolean;
  badge: ModuleLearningBadge;
  isLocalDraft: boolean;
  checkpoint?: PaperCheckpointStep;
}

export interface TrackProgressSummary {
  track: TrackSpec;
  steps: TrackStepProgress[];
  completedCount: number;
  totalCount: number;
  nextModuleId: string | null;
  nextStep: TrackStepSpec | null;
  nextStepIndex: number;
  isTrackCompleted: boolean;
}

export interface TrackCatalogRepository {
  loadCatalog(forceRefresh?: boolean): Promise<TrackCatalogIndex>;
  listResolvedTracks(
    sandboxOverride?: TrackSandboxState
  ): Promise<ResolvedTrackEntry[]>;
  listTracks(sandboxOverride?: TrackSandboxState): Promise<TrackSpec[]>;
  getTrack(
    trackId: string,
    sandboxOverride?: TrackSandboxState
  ): Promise<TrackSpec | null>;
  listModuleSummaries(draftsOverride?: TutorCartridge[]): Promise<ResolvedModuleSummary[]>;
  getModule(
    moduleId: string,
    draftsOverride?: TutorCartridge[],
    options?: { preferPublished?: boolean }
  ): Promise<TutorCartridge | null>;
  getCachedModule(moduleId: string): TutorCartridge | null;
}

function cartridgeToSummary(
  cartridge: TutorCartridge,
  source: ModuleSourceKind,
  hasPublishedVersion: boolean,
  path?: string,
  status: ContentStatus = "active"
): ResolvedModuleSummary {
  return {
    id: cartridge.manifest.id,
    title: cartridge.manifest.title,
    subtitle: cartridge.manifest.subtitle,
    description: cartridge.manifest.description,
    icon: cartridge.manifest.icon,
    gradeLevel: cartridge.manifest.gradeLevel,
    subject: cartridge.manifest.subject,
    chapter: cartridge.manifest.chapter || "General Lessons",
    order: cartridge.manifest.order ?? 99,
    skills: cartridge.manifest.skills || [],
    status,
    path,
    source,
    isLocalDraft: source === "local_draft",
    hasPublishedVersion,
    cartridge,
  };
}

function catalogSummaryToResolved(
  summary: CatalogModuleSummary,
  cachedCartridge?: TutorCartridge
): ResolvedModuleSummary {
  return {
    id: summary.id,
    title: summary.title,
    subtitle: summary.subtitle,
    description: summary.description,
    icon: summary.icon,
    gradeLevel: summary.gradeLevel,
    subject: summary.subject,
    chapter: summary.chapter || "General Lessons",
    order: summary.order ?? 99,
    skills: summary.skills || [],
    status: summary.status ?? "active",
    path: summary.path,
    source: "published",
    isLocalDraft: false,
    hasPublishedVersion: true,
    cartridge: cachedCartridge,
  };
}

function createFallbackCatalog(): TrackCatalogIndex {
  return {
    schemaVersion: "1.0",
    updatedAt: new Date(0).toISOString(),
    tracks: [],
    moduleSummaries: BUILT_IN_CARTRIDGES.map((c) => ({
      id: c.manifest.id,
      title: c.manifest.title,
      subtitle: c.manifest.subtitle,
      description: c.manifest.description,
      icon: c.manifest.icon,
      gradeLevel: c.manifest.gradeLevel,
      subject: c.manifest.subject,
      chapter: c.manifest.chapter || "General Lessons",
      order: c.manifest.order ?? 1,
      skills: c.manifest.skills || [],
      status: "active",
      path: `/content/modules/${c.manifest.id}.tutor.json`,
    })),
  };
}

/**
 * Pure merge helper used by both StaticPublicTrackCatalogRepository and tests.
 * Priority order per module ID:
 *   Local Draft Sandbox (localStorage) > Published Catalog (public/content) > SSR Defaults
 * Single source of truth for `status`:
 *   Admin CurriculumOverride > catalog.json moduleSummaries > "active" default
 */
export function mergeCatalogAndDraftModules(
  catalog: TrackCatalogIndex,
  drafts: TutorCartridge[],
  ssrBuiltIns: TutorCartridge[] = BUILT_IN_CARTRIDGES,
  cachedModules?: Map<string, TutorCartridge>,
  options?: {
    preferPublished?: boolean;
    curriculumOverrides?: Record<string, CurriculumOverride>;
  }
): ResolvedModuleSummary[] {
  const byId = new Map<string, ResolvedModuleSummary>();
  const publishedIds = new Set<string>();
  const preferPublished = Boolean(options?.preferPublished);
  const overrides = options?.curriculumOverrides;

  for (const ssr of ssrBuiltIns) {
    publishedIds.add(ssr.manifest.id);
    byId.set(
      ssr.manifest.id,
      cartridgeToSummary(ssr, "ssr_default", true)
    );
  }

  for (const summary of catalog.moduleSummaries) {
    publishedIds.add(summary.id);
    const cached = cachedModules?.get(summary.id) ?? byId.get(summary.id)?.cartridge;
    byId.set(summary.id, catalogSummaryToResolved(summary, cached));
  }

  for (const draft of drafts) {
    const id = draft.manifest.id;
    if (preferPublished && publishedIds.has(id)) {
      continue;
    }
    const existing = byId.get(id);
    byId.set(
      id,
      cartridgeToSummary(
        draft,
        "local_draft",
        publishedIds.has(id),
        existing?.path,
        existing?.status ?? "active"
      )
    );
  }

  if (overrides) {
    for (const [id, summary] of byId.entries()) {
      const ov = overrides[id];
      if (ov?.status) {
        byId.set(id, { ...summary, status: ov.status });
      }
    }
  }

  return Array.from(byId.values());
}

/**
 * Pure resolution helper for a single module ID when drafts, SSR defaults,
 * and an optional fetched/cached module are available.
 */
export function resolveModulePriority(
  moduleId: string,
  drafts: TutorCartridge[],
  ssrBuiltIns: TutorCartridge[] = BUILT_IN_CARTRIDGES,
  fetchedOrCached?: TutorCartridge | null,
  options?: { preferPublished?: boolean }
): TutorCartridge | null {
  const preferPublished = Boolean(options?.preferPublished);
  const draft = drafts.find((d) => d.manifest.id === moduleId);
  const published =
    fetchedOrCached && fetchedOrCached.manifest.id === moduleId
      ? fetchedOrCached
      : (ssrBuiltIns.find((b) => b.manifest.id === moduleId) ?? null);

  if (preferPublished) {
    return published ?? draft ?? null;
  }
  return draft ?? published;
}

export function computeTrackProgress(
  track: TrackSpec,
  summaries: ResolvedModuleSummary[],
  profile?: ChildProfile
): TrackProgressSummary {
  const summaryMap = new Map(summaries.map((s) => [s.id, s]));
  const resolvedSteps = getResolvedTrackSteps(track);
  const steps: TrackStepProgress[] = resolvedSteps.map((step) => {
    const completed = isTrackStepCompleted(track.manifest.id, step, profile);
    if (step.type === "paper_checkpoint") {
      return {
        stepType: "paper_checkpoint",
        stepId: step.id,
        moduleId: step.id,
        title: step.title,
        icon: step.icon || "✏️",
        completed,
        badge: completed ? "mastered" : "new",
        isLocalDraft: false,
        checkpoint: step,
      };
    }

    const summary = summaryMap.get(step.moduleId);
    const badge = getModuleLearningStatus(profile, {
      manifest: {
        id: step.moduleId,
        skills: summary?.skills || [],
      },
    });
    return {
      stepType: "module",
      stepId: step.moduleId,
      moduleId: step.moduleId,
      title: summary?.title || step.moduleId,
      icon: summary?.icon || "🧩",
      completed,
      badge,
      isLocalDraft: Boolean(summary?.isLocalDraft),
    };
  });

  const resume = getNextUncompletedModuleId(track, profile);

  return {
    track,
    steps,
    completedCount: resume.completedCount,
    totalCount: steps.length,
    nextModuleId: resume.moduleId || null,
    nextStep: resume.step,
    nextStepIndex: resume.stepIndex,
    isTrackCompleted: resume.isComplete,
  };
}

class StaticPublicTrackCatalogRepository implements TrackCatalogRepository {
  private catalogCache: TrackCatalogIndex | null = null;
  private catalogInflight: Promise<TrackCatalogIndex> | null = null;
  private moduleCache = new Map<string, TutorCartridge>();

  async loadCatalog(forceRefresh = false): Promise<TrackCatalogIndex> {
    if (!forceRefresh && this.catalogCache) {
      return this.catalogCache;
    }
    if (!forceRefresh && this.catalogInflight) {
      return this.catalogInflight;
    }
    if (typeof window === "undefined") {
      return createFallbackCatalog();
    }

    const req = (async () => {
      try {
        const res = await fetch("/content/catalog.json", {
          cache: "no-cache",
        });
        if (!res.ok) {
          const fallback = createFallbackCatalog();
          this.catalogCache = fallback;
          return fallback;
        }
        const json = await res.json();
        const parsed = parseTrackCatalogIndex(json);
        if (!parsed.success) {
          console.warn("Invalid /content/catalog.json:", parsed.errors);
          const fallback = createFallbackCatalog();
          this.catalogCache = fallback;
          return fallback;
        }
        this.catalogCache = parsed.data;
        return parsed.data;
      } catch (err) {
        console.warn("Failed to load /content/catalog.json:", err);
        const fallback = createFallbackCatalog();
        this.catalogCache = fallback;
        return fallback;
      } finally {
        this.catalogInflight = null;
      }
    })();

    this.catalogInflight = req;
    return req;
  }

  async listResolvedTracks(
    sandboxOverride?: TrackSandboxState
  ): Promise<ResolvedTrackEntry[]> {
    const catalog = await this.loadCatalog();
    const sandbox = sandboxOverride ?? loadTrackSandbox();
    return mergeTracksWithSandbox(catalog.tracks, sandbox);
  }

  async listTracks(sandboxOverride?: TrackSandboxState): Promise<TrackSpec[]> {
    const resolved = await this.listResolvedTracks(sandboxOverride);
    return resolved.map((r) => r.track);
  }

  async getTrack(
    trackId: string,
    sandboxOverride?: TrackSandboxState
  ): Promise<TrackSpec | null> {
    const tracks = await this.listTracks(sandboxOverride);
    return tracks.find((t) => t.manifest.id === trackId) ?? null;
  }

  async listModuleSummaries(
    draftsOverride?: TutorCartridge[]
  ): Promise<ResolvedModuleSummary[]> {
    const catalog = await this.loadCatalog();
    const drafts = draftsOverride ?? loadCustomCartridges();
    return mergeCatalogAndDraftModules(
      catalog,
      drafts,
      BUILT_IN_CARTRIDGES,
      this.moduleCache
    );
  }

  getCachedModule(moduleId: string): TutorCartridge | null {
    return resolveModulePriority(
      moduleId,
      loadCustomCartridges(),
      BUILT_IN_CARTRIDGES,
      this.moduleCache.get(moduleId) ?? null
    );
  }

  async getModule(
    moduleId: string,
    draftsOverride?: TutorCartridge[],
    options?: { preferPublished?: boolean }
  ): Promise<TutorCartridge | null> {
    const drafts = draftsOverride ?? loadCustomCartridges();
    const draft = drafts.find((d) => d.manifest.id === moduleId);
    const preferPublished = Boolean(options?.preferPublished);

    if (!preferPublished && draft) return draft;

    const cached = this.moduleCache.get(moduleId);
    if (cached) return cached;

    if (typeof window !== "undefined") {
      const catalog = await this.loadCatalog();
      const summary = catalog.moduleSummaries.find((m) => m.id === moduleId);
      const url = summary?.path || `/content/modules/${moduleId}.tutor.json`;
      try {
        const res = await fetch(url, { cache: "no-cache" });
        if (res.ok) {
          const json = await res.json();
          const parsed = parseCartridge(json);
          if (parsed.success) {
            this.moduleCache.set(moduleId, parsed.data);
            return parsed.data;
          }
          console.warn(`Invalid module "${moduleId}":`, parsed.errors);
        }
      } catch (err) {
        console.warn(`Failed to fetch module "${moduleId}" from ${url}:`, err);
      }
    }

    if (draft) return draft;

    return BUILT_IN_CARTRIDGES.find((b) => b.manifest.id === moduleId) ?? null;
  }
}

export const trackCatalogRepository: TrackCatalogRepository =
  new StaticPublicTrackCatalogRepository();
