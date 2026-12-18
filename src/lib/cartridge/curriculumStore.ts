import {
  ChildProfile,
  getModuleLearningStatus,
  ModuleLearningBadge,
} from "@/lib/profile/profileStore";
import { ResolvedModuleSummary } from "./trackRepository";
import { ContentStatus } from "./trackSchema";

const CURRICULUM_STORAGE_KEY = "wondermath_curriculum_overrides_v1";

export interface CurriculumOverride {
  cartridgeId: string;
  chapter: string;
  order: number;
  skills: string[];
  status?: ContentStatus;
}

export interface OrganizedModuleItem {
  module: ResolvedModuleSummary;
  chapter: string;
  order: number;
  skills: string[];
  badge: ModuleLearningBadge;
}

export interface ChapterGroup {
  chapter: string;
  items: OrganizedModuleItem[];
  masteredCount: number;
  totalCount: number;
}

export function loadCurriculumOverrides(): Record<string, CurriculumOverride> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(CURRICULUM_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveCurriculumOverride(
  override: CurriculumOverride
): Record<string, CurriculumOverride> {
  const existing = loadCurriculumOverrides();
  const prev = existing[override.cartridgeId];
  const nextStatus = override.status ?? prev?.status;
  const next: Record<string, CurriculumOverride> = {
    ...existing,
    [override.cartridgeId]: {
      ...override,
      chapter: override.chapter.trim() || "General Lessons",
      order: Math.max(1, Math.round(override.order || 1)),
      skills: override.skills.map((s) => s.trim()).filter(Boolean),
      ...(nextStatus ? { status: nextStatus } : {}),
    },
  };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(CURRICULUM_STORAGE_KEY, JSON.stringify(next));
  }
  return next;
}

export function clearCurriculumOverride(
  cartridgeId: string
): Record<string, CurriculumOverride> {
  const existing = loadCurriculumOverrides();
  const next = { ...existing };
  delete next[cartridgeId];
  if (typeof window !== "undefined") {
    window.localStorage.setItem(CURRICULUM_STORAGE_KEY, JSON.stringify(next));
  }
  return next;
}

export function resolveModuleCurriculum(
  mod: ResolvedModuleSummary,
  overrides: Record<string, CurriculumOverride>,
  profile?: ChildProfile
): OrganizedModuleItem {
  const override = overrides[mod.id];
  const chapter = override?.chapter || mod.chapter || "General Lessons";
  const order = override?.order ?? mod.order ?? 99;
  const skills = override?.skills || mod.skills || [];
  const badge = getModuleLearningStatus(profile, {
    manifest: { id: mod.id, skills },
  });

  return {
    module: mod,
    chapter,
    order,
    skills,
    badge,
  };
}

function extractChapterSortRank(chapterName: string): number {
  const match = chapterName.match(/\d+/);
  return match ? Number(match[0]) : 999;
}

export function groupModulesByChapter(
  modules: ResolvedModuleSummary[],
  overrides: Record<string, CurriculumOverride>,
  profile?: ChildProfile
): ChapterGroup[] {
  const all: OrganizedModuleItem[] = modules.map((m) =>
    resolveModuleCurriculum(m, overrides, profile)
  );

  const byChapter = new Map<string, OrganizedModuleItem[]>();
  for (const item of all) {
    const list = byChapter.get(item.chapter) || [];
    list.push(item);
    byChapter.set(item.chapter, list);
  }

  const groups: ChapterGroup[] = [];
  for (const [chapter, items] of byChapter.entries()) {
    items.sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order;
      return a.module.title.localeCompare(b.module.title);
    });
    const masteredCount = items.filter((i) => i.badge === "mastered").length;
    groups.push({
      chapter,
      items,
      masteredCount,
      totalCount: items.length,
    });
  }

  groups.sort((a, b) => {
    const rankDiff =
      extractChapterSortRank(a.chapter) - extractChapterSortRank(b.chapter);
    if (rankDiff !== 0) return rankDiff;
    return a.chapter.localeCompare(b.chapter);
  });

  return groups;
}

/**
 * Recommends the next best module for the active learner:
 * 1) Any module marked "review" (matching an active 3-strike deficit)
 * 2) Otherwise, the next "in_progress" or "new" module in sequential Chapter/Order order
 */
export function getNextRecommendedModule(
  modules: ResolvedModuleSummary[],
  overrides: Record<string, CurriculumOverride>,
  profile?: ChildProfile,
  excludeModuleId?: string
): { item: OrganizedModuleItem; reason: "review" | "next_in_chapter" } | null {
  const groups = groupModulesByChapter(modules, overrides, profile);
  const flat = groups
    .flatMap((g) => g.items)
    .filter((i) => i.module.id !== excludeModuleId);

  const reviewItem = flat.find((i) => i.badge === "review");
  if (reviewItem) {
    return { item: reviewItem, reason: "review" };
  }

  const nextItem = flat.find(
    (i) => i.badge === "in_progress" || i.badge === "new"
  );
  if (nextItem) {
    return { item: nextItem, reason: "next_in_chapter" };
  }

  return null;
}

export function getSuggestedNextPlacement(
  modules: ResolvedModuleSummary[],
  overrides: Record<string, CurriculumOverride>
): { chapter: string; order: number } {
  const groups = groupModulesByChapter(modules, overrides);
  if (groups.length === 0) {
    return { chapter: "Chapter 1: Fraction Foundations", order: 1 };
  }
  const lastGroup = groups[groups.length - 1];
  const maxOrder = lastGroup.items.reduce(
    (max, item) => Math.max(max, item.order),
    0
  );
  return {
    chapter: lastGroup.chapter,
    order: maxOrder + 1,
  };
}
