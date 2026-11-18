import { TutorCartridge } from "./schema";
import {
  ChildProfile,
  getModuleLearningStatus,
  ModuleLearningBadge,
} from "@/lib/profile/profileStore";

const CURRICULUM_STORAGE_KEY = "wondermath_curriculum_overrides_v1";

export interface CurriculumOverride {
  cartridgeId: string;
  chapter: string;
  order: number;
  skills: string[];
}

export interface OrganizedCartridge {
  cartridge: TutorCartridge;
  isCustom: boolean;
  chapter: string;
  order: number;
  skills: string[];
  badge: ModuleLearningBadge;
}

export interface ChapterGroup {
  chapter: string;
  items: OrganizedCartridge[];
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
  const next: Record<string, CurriculumOverride> = {
    ...existing,
    [override.cartridgeId]: {
      ...override,
      chapter: override.chapter.trim() || "General Lessons",
      order: Math.max(1, Math.round(override.order || 1)),
      skills: override.skills.map((s) => s.trim()).filter(Boolean),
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

export function resolveCartridgeCurriculum(
  cartridge: TutorCartridge,
  overrides: Record<string, CurriculumOverride>,
  isCustom: boolean,
  profile?: ChildProfile
): OrganizedCartridge {
  const override = overrides[cartridge.manifest.id];
  const chapter =
    override?.chapter ||
    cartridge.manifest.chapter ||
    "General Lessons";
  const order = override?.order ?? cartridge.manifest.order ?? 99;
  const skills = override?.skills || cartridge.manifest.skills || [];
  const badge = getModuleLearningStatus(profile, {
    ...cartridge,
    manifest: { ...cartridge.manifest, skills },
  });

  return {
    cartridge,
    isCustom,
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

export function groupCartridgesByChapter(
  builtInCartridges: TutorCartridge[],
  customCartridges: TutorCartridge[],
  overrides: Record<string, CurriculumOverride>,
  profile?: ChildProfile
): ChapterGroup[] {
  const all: OrganizedCartridge[] = [
    ...builtInCartridges.map((c) =>
      resolveCartridgeCurriculum(c, overrides, false, profile)
    ),
    ...customCartridges.map((c) =>
      resolveCartridgeCurriculum(c, overrides, true, profile)
    ),
  ];

  const byChapter = new Map<string, OrganizedCartridge[]>();
  for (const item of all) {
    const list = byChapter.get(item.chapter) || [];
    list.push(item);
    byChapter.set(item.chapter, list);
  }

  const groups: ChapterGroup[] = [];
  for (const [chapter, items] of byChapter.entries()) {
    items.sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order;
      return a.cartridge.manifest.title.localeCompare(
        b.cartridge.manifest.title
      );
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
 * Recommends the next best module for the active daughter:
 * 1) Any module marked "review" (matching an active 3-strike deficit)
 * 2) Otherwise, the next "in_progress" or "new" module in sequential Chapter/Order order
 */
export function getNextRecommendedCartridge(
  builtInCartridges: TutorCartridge[],
  customCartridges: TutorCartridge[],
  overrides: Record<string, CurriculumOverride>,
  profile?: ChildProfile,
  excludeCartridgeId?: string
): { item: OrganizedCartridge; reason: "review" | "next_in_chapter" } | null {
  const groups = groupCartridgesByChapter(
    builtInCartridges,
    customCartridges,
    overrides,
    profile
  );
  const flat = groups
    .flatMap((g) => g.items)
    .filter((i) => i.cartridge.manifest.id !== excludeCartridgeId);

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
  builtInCartridges: TutorCartridge[],
  customCartridges: TutorCartridge[],
  overrides: Record<string, CurriculumOverride>
): { chapter: string; order: number } {
  const groups = groupCartridgesByChapter(
    builtInCartridges,
    customCartridges,
    overrides
  );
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
