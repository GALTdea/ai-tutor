import { z } from "zod";
import { StageSpec, TutorCartridge } from "@/lib/cartridge/schema";
import {
  getResolvedTrackSteps,
  TrackSpec,
  TrackStepSpec,
} from "@/lib/cartridge/trackSchema";

const PROFILES_STORAGE_KEY = "wondermath_child_profiles_v1";
const ACTIVE_PROFILE_STORAGE_KEY = "wondermath_active_profile_v1";
const DEFAULT_FAMILY_ID = "local-family-default";

// ============================================================================
// Relational-Ready Profile Schemas (Local MVP -> Prod DB Drop-In Ready)
// ============================================================================

export const ActiveDeficitSchema = z.object({
  id: z.string().min(1),
  skillTag: z.string().min(1),
  cartridgeId: z.string().min(1),
  stageTitle: z.string().min(1),
  trapSummary: z.string().min(1),
  strikeCount: z.number().int().min(1).default(1),
  lastSeenAt: z.string().min(1),
});

export type ActiveDeficit = z.infer<typeof ActiveDeficitSchema>;

export const ModuleProgressSchema = z.object({
  cartridgeId: z.string().min(1),
  highestStageReached: z.number().int().min(1).default(1),
  completedStageIds: z.array(z.string()).default([]),
  completed: z.boolean().default(false),
  cleanCompletion: z.boolean().default(false),
  lastPlayedAt: z.string().min(1),
});

export type ModuleProgress = z.infer<typeof ModuleProgressSchema>;

export const CheckpointProgressSchema = z.object({
  checkpointId: z.string().min(1),
  completed: z.boolean().default(false),
  cleanCompletion: z.boolean().default(true),
  completedAt: z.string().min(1),
});

export type CheckpointProgress = z.infer<typeof CheckpointProgressSchema>;

export function makeCheckpointProgressKey(
  trackId: string,
  checkpointId: string
): string {
  return `${trackId}:${checkpointId}`;
}

export const ChildProfileSchema = z.object({
  id: z.string().min(1),
  familyId: z.string().min(1).default(DEFAULT_FAMILY_ID),
  // --- Seed (Parent Editable: Name, Age, Grade) ---
  name: z.string().min(1),
  age: z.number().int().min(3).max(18),
  grade: z.string().min(1),
  avatar: z.string().min(1).default("👧🏻"),
  updatedAt: z.string().min(1),
  // --- Per-Child Track Assignments (undefined = all published Tracks) ---
  assignedTrackIds: z.array(z.string().min(1)).optional(),
  activeTrackId: z.string().min(1).optional(),
  // --- Living Profile (Organically Learned) ---
  masteredSkills: z.array(z.string()).default([]),
  activeDeficits: z.array(ActiveDeficitSchema).default([]),
  moduleProgress: z.record(z.string(), ModuleProgressSchema).default({}),
  checkpointProgress: z
    .record(z.string(), CheckpointProgressSchema)
    .default({}),
  stats: z
    .object({
      stagesCompleted: z.number().int().min(0).default(0),
      threeStrikeCount: z.number().int().min(0).default(0),
    })
    .default({ stagesCompleted: 0, threeStrikeCount: 0 }),
});

export type ChildProfile = z.infer<typeof ChildProfileSchema>;

export const StudentContextCardSchema = z.object({
  name: z.string().min(1),
  age: z.number().int().min(3).max(18),
  grade: z.string().min(1),
  relevantStrengths: z.array(z.string()).default([]),
  relevantDeficits: z.array(z.string()).default([]),
  isModuleAlreadyMastered: z.boolean().default(false),
});

export type StudentContextCard = z.infer<typeof StudentContextCardSchema>;

export interface ProfileRepository {
  loadAll(): ChildProfile[];
  saveAll(profiles: ChildProfile[]): void;
  getActiveId(): string | null;
  setActiveId(id: string): void;
}

export function createDefaultSeedProfiles(): ChildProfile[] {
  const now = new Date().toISOString();
  return [
    {
      id: "child-gianna",
      familyId: DEFAULT_FAMILY_ID,
      name: "Gianna",
      age: 11,
      grade: "5th Grade",
      avatar: "👧🏻",
      updatedAt: now,
      masteredSkills: [],
      activeDeficits: [],
      moduleProgress: {},
      checkpointProgress: {},
      stats: { stagesCompleted: 0, threeStrikeCount: 0 },
    },
    {
      id: "child-giuliana",
      familyId: DEFAULT_FAMILY_ID,
      name: "Giuliana",
      age: 8,
      grade: "3rd Grade",
      avatar: "🌟",
      updatedAt: now,
      masteredSkills: [],
      activeDeficits: [],
      moduleProgress: {},
      checkpointProgress: {},
      stats: { stagesCompleted: 0, threeStrikeCount: 0 },
    },
  ];
}

class LocalStorageProfileRepository implements ProfileRepository {
  loadAll(): ChildProfile[] {
    if (typeof window === "undefined") {
      return createDefaultSeedProfiles();
    }
    try {
      const raw = window.localStorage.getItem(PROFILES_STORAGE_KEY);
      if (!raw) {
        const seeded = createDefaultSeedProfiles();
        this.saveAll(seeded);
        return seeded;
      }
      const parsedList = JSON.parse(raw);
      if (!Array.isArray(parsedList) || parsedList.length === 0) {
        const seeded = createDefaultSeedProfiles();
        this.saveAll(seeded);
        return seeded;
      }
      const valid: ChildProfile[] = [];
      for (const item of parsedList) {
        const res = ChildProfileSchema.safeParse(item);
        if (res.success) valid.push(res.data);
      }
      if (valid.length === 0) {
        const seeded = createDefaultSeedProfiles();
        this.saveAll(seeded);
        return seeded;
      }
      return valid;
    } catch {
      return createDefaultSeedProfiles();
    }
  }

  saveAll(profiles: ChildProfile[]): void {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(profiles));
  }

  getActiveId(): string | null {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(ACTIVE_PROFILE_STORAGE_KEY);
  }

  setActiveId(id: string): void {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(ACTIVE_PROFILE_STORAGE_KEY, id);
  }
}

const repo: ProfileRepository = new LocalStorageProfileRepository();

// ============================================================================
// Public Profile Store API
// ============================================================================

export function loadProfileState(): {
  profiles: ChildProfile[];
  activeProfileId: string;
} {
  const profiles = repo.loadAll();
  const savedActiveId = repo.getActiveId();
  const activeProfile =
    profiles.find((p) => p.id === savedActiveId) || profiles[0];
  repo.setActiveId(activeProfile.id);
  return {
    profiles,
    activeProfileId: activeProfile.id,
  };
}

export function setActiveProfileId(id: string): void {
  repo.setActiveId(id);
}

export function upsertChildProfile(input: {
  id?: string;
  name: string;
  age: number;
  grade: string;
  avatar: string;
}): { profiles: ChildProfile[]; saved: ChildProfile } {
  const existing = repo.loadAll();
  const now = new Date().toISOString();
  const trimmedName = input.name.trim() || "Student";
  const clampedAge = Math.min(18, Math.max(3, Math.round(input.age || 8)));
  const trimmedGrade = input.grade.trim() || "3rd Grade";

  if (input.id) {
    const idx = existing.findIndex((p) => p.id === input.id);
    if (idx !== -1) {
      const updated: ChildProfile = {
        ...existing[idx],
        name: trimmedName,
        age: clampedAge,
        grade: trimmedGrade,
        avatar: input.avatar || existing[idx].avatar,
        updatedAt: now,
      };
      const next = [...existing];
      next[idx] = updated;
      repo.saveAll(next);
      return { profiles: next, saved: updated };
    }
  }

  const slug = trimmedName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const created: ChildProfile = {
    id: `child-${slug || "learner"}-${Date.now().toString(36).slice(-4)}`,
    familyId: DEFAULT_FAMILY_ID,
    name: trimmedName,
    age: clampedAge,
    grade: trimmedGrade,
    avatar: input.avatar || "👧🏻",
    updatedAt: now,
    masteredSkills: [],
    activeDeficits: [],
    moduleProgress: {},
    checkpointProgress: {},
    stats: { stagesCompleted: 0, threeStrikeCount: 0 },
  };
  const next = [...existing, created];
  repo.saveAll(next);
  return { profiles: next, saved: created };
}

export function deleteChildProfile(id: string): ChildProfile[] {
  const existing = repo.loadAll();
  if (existing.length <= 1) return existing;
  const next = existing.filter((p) => p.id !== id);
  repo.saveAll(next);
  if (repo.getActiveId() === id && next[0]) {
    repo.setActiveId(next[0].id);
  }
  return next;
}

export function resetChildLivingStats(id: string): ChildProfile[] {
  const existing = repo.loadAll();
  const now = new Date().toISOString();
  const next = existing.map((p) =>
    p.id === id
      ? {
          ...p,
          masteredSkills: [],
          activeDeficits: [],
          moduleProgress: {},
          checkpointProgress: {},
          stats: { stagesCompleted: 0, threeStrikeCount: 0 },
          updatedAt: now,
        }
      : p
  );
  repo.saveAll(next);
  return next;
}

function resolveStageSkillTag(
  cartridge: TutorCartridge,
  stage: StageSpec
): string {
  const skills = cartridge.manifest.skills || [];
  if (skills.length === 0) return cartridge.manifest.subject;
  const idx = Math.min(stage.stageNumber - 1, skills.length - 1);
  return skills[Math.max(0, idx)];
}

/**
 * Write-back hook 1: Called when the 3-Strike Circuit Breaker trips on a stage.
 * Automatically records the skill tag and Trap Card into activeDeficits[].
 */
export function recordThreeStrikeDeficit(
  profileId: string,
  cartridge: TutorCartridge,
  stage: StageSpec
): ChildProfile[] {
  const existing = repo.loadAll();
  const idx = existing.findIndex((p) => p.id === profileId);
  if (idx === -1) return existing;

  const profile = existing[idx];
  const now = new Date().toISOString();
  const skillTag = resolveStageSkillTag(cartridge, stage);
  const deficitId = `${cartridge.manifest.id}:${stage.id}`;
  const trapSummary =
    stage.playbook.trapCards[0]?.trap ||
    `Needed extra visual scaffolding on "${stage.title}"`;

  const prevDeficits = [...profile.activeDeficits];
  const existingDefIdx = prevDeficits.findIndex((d) => d.id === deficitId);

  if (existingDefIdx !== -1) {
    prevDeficits[existingDefIdx] = {
      ...prevDeficits[existingDefIdx],
      strikeCount: prevDeficits[existingDefIdx].strikeCount + 1,
      lastSeenAt: now,
    };
  } else {
    prevDeficits.unshift({
      id: deficitId,
      skillTag,
      cartridgeId: cartridge.manifest.id,
      stageTitle: stage.title,
      trapSummary,
      strikeCount: 1,
      lastSeenAt: now,
    });
  }

  const updated: ChildProfile = {
    ...profile,
    activeDeficits: prevDeficits.slice(0, 20),
    stats: {
      ...profile.stats,
      threeStrikeCount: profile.stats.threeStrikeCount + 1,
    },
    updatedAt: now,
  };

  const next = [...existing];
  next[idx] = updated;
  repo.saveAll(next);
  return next;
}

/**
 * Write-back hook 2: Called when a stage advances or the final stage clears
 * the Two-Key Gate. Updates moduleProgress, masteredSkills[], and auto-graduates
 * resolved deficits on clean completion.
 */
export function recordStageProgress(
  profileId: string,
  cartridge: TutorCartridge,
  completedStageNumber: number,
  isFinalStageMastered: boolean,
  hadThreeStrikesInModule: boolean
): ChildProfile[] {
  const existing = repo.loadAll();
  const idx = existing.findIndex((p) => p.id === profileId);
  if (idx === -1) return existing;

  const profile = existing[idx];
  const now = new Date().toISOString();
  const cid = cartridge.manifest.id;
  const prevProgress = profile.moduleProgress[cid];

  const nextHighest = Math.max(
    prevProgress?.highestStageReached || 1,
    isFinalStageMastered
      ? cartridge.stages.length
      : Math.min(completedStageNumber + 1, cartridge.stages.length)
  );

  const completedStageObj = cartridge.stages.find(
    (s) => s.stageNumber === completedStageNumber
  );
  const prevCompletedStages = prevProgress?.completedStageIds || [];
  const nextCompletedStages =
    completedStageObj && !prevCompletedStages.includes(completedStageObj.id)
      ? [...prevCompletedStages, completedStageObj.id]
      : prevCompletedStages;

  const cleanNow = isFinalStageMastered && !hadThreeStrikesInModule;
  const nextProgress: ModuleProgress = {
    cartridgeId: cid,
    highestStageReached: nextHighest,
    completedStageIds: nextCompletedStages,
    completed: Boolean(prevProgress?.completed || isFinalStageMastered),
    cleanCompletion: Boolean(prevProgress?.cleanCompletion || cleanNow),
    lastPlayedAt: now,
  };

  let nextMasteredSkills = [...profile.masteredSkills];
  let nextDeficits = [...profile.activeDeficits];

  if (isFinalStageMastered) {
    const moduleSkills = cartridge.manifest.skills || [];
    if (!hadThreeStrikesInModule) {
      for (const skill of moduleSkills) {
        if (!nextMasteredSkills.includes(skill)) {
          nextMasteredSkills.push(skill);
        }
      }
      // Auto-graduate active deficits covered by this cleanly mastered module
      const skillSet = new Set(moduleSkills);
      nextDeficits = nextDeficits.filter(
        (d) => d.cartridgeId !== cid && !skillSet.has(d.skillTag)
      );
    }
  }

  const updated: ChildProfile = {
    ...profile,
    masteredSkills: nextMasteredSkills,
    activeDeficits: nextDeficits,
    moduleProgress: {
      ...profile.moduleProgress,
      [cid]: nextProgress,
    },
    stats: {
      ...profile.stats,
      stagesCompleted: profile.stats.stagesCompleted + 1,
    },
    updatedAt: now,
  };

  const next = [...existing];
  next[idx] = updated;
  repo.saveAll(next);
  return next;
}

/**
 * Distills the raw ChildProfile into a ~80-token StudentContextCard
 * tailored specifically to the active cartridge's skills.
 */
export function distillStudentContextCard(
  profile: ChildProfile,
  cartridge: TutorCartridge
): StudentContextCard {
  const moduleSkills = new Set(cartridge.manifest.skills || []);
  const relevantStrengths = profile.masteredSkills.filter((s) =>
    moduleSkills.has(s)
  );
  const relevantDeficits = profile.activeDeficits
    .filter(
      (d) =>
        d.cartridgeId === cartridge.manifest.id || moduleSkills.has(d.skillTag)
    )
    .slice(0, 3)
    .map((d) => `[${d.skillTag}] ${d.trapSummary}`);

  const progress = profile.moduleProgress[cartridge.manifest.id];

  return {
    name: profile.name,
    age: profile.age,
    grade: profile.grade,
    relevantStrengths,
    relevantDeficits,
    isModuleAlreadyMastered: Boolean(progress?.completed),
  };
}

export type ModuleLearningBadge = "mastered" | "review" | "in_progress" | "new";

export function getModuleLearningStatus(
  profile: ChildProfile | undefined,
  cartridge: { manifest: { id: string; skills?: string[] } }
): ModuleLearningBadge {
  if (!profile) return "new";
  const cid = cartridge.manifest.id;
  const moduleSkills = new Set(cartridge.manifest.skills || []);
  const hasRelevantDeficit = profile.activeDeficits.some(
    (d) => d.cartridgeId === cid || moduleSkills.has(d.skillTag)
  );
  if (hasRelevantDeficit) return "review";

  const progress = profile.moduleProgress[cid];
  if (progress?.completed) return "mastered";
  if (progress) return "in_progress";

  if (
    moduleSkills.size > 0 &&
    Array.from(moduleSkills).every((s) => profile.masteredSkills.includes(s))
  ) {
    return "mastered";
  }
  return "new";
}

export function recordPaperCheckpointCompletion(
  profileId: string,
  trackId: string,
  checkpointId: string,
  cleanCompletion: boolean = true
): ChildProfile[] {
  const existing = repo.loadAll();
  const idx = existing.findIndex((p) => p.id === profileId);
  if (idx === -1) return existing;

  const profile = existing[idx];
  const now = new Date().toISOString();
  const key = makeCheckpointProgressKey(trackId, checkpointId);
  const prev = profile.checkpointProgress?.[key];
  const wasAlreadyCompleted = Boolean(prev?.completed);

  const updated: ChildProfile = {
    ...profile,
    checkpointProgress: {
      ...(profile.checkpointProgress ?? {}),
      [key]: {
        checkpointId,
        completed: true,
        cleanCompletion:
          Boolean(cleanCompletion) && (prev ? prev.cleanCompletion : true),
        completedAt: now,
      },
    },
    stats: {
      ...profile.stats,
      stagesCompleted: wasAlreadyCompleted
        ? profile.stats.stagesCompleted
        : profile.stats.stagesCompleted + 1,
    },
    updatedAt: now,
  };

  const next = [...existing];
  next[idx] = updated;
  repo.saveAll(next);
  return next;
}

export function isTrackStepCompleted(
  trackId: string,
  step: TrackStepSpec,
  profile?: ChildProfile
): boolean {
  if (!profile) return false;
  if (step.type === "module") {
    return Boolean(profile.moduleProgress[step.moduleId]?.completed);
  }
  const key = makeCheckpointProgressKey(trackId, step.id);
  return Boolean(profile.checkpointProgress?.[key]?.completed);
}

export function getNextUncompletedModuleId(
  track: TrackSpec,
  profile?: ChildProfile
): {
  moduleId: string;
  step: TrackStepSpec | null;
  stepIndex: number;
  isComplete: boolean;
  completedCount: number;
  totalCount: number;
} {
  const steps = getResolvedTrackSteps(track);
  let completedCount = 0;
  let firstUncompletedIdx = -1;

  steps.forEach((step, idx) => {
    const isDone = isTrackStepCompleted(track.manifest.id, step, profile);
    if (isDone) {
      completedCount += 1;
    } else if (firstUncompletedIdx === -1) {
      firstUncompletedIdx = idx;
    }
  });

  if (steps.length === 0) {
    return {
      moduleId: "",
      step: null,
      stepIndex: 0,
      isComplete: false,
      completedCount: 0,
      totalCount: 0,
    };
  }

  if (firstUncompletedIdx === -1) {
    const firstStep = steps[0];
    return {
      moduleId: firstStep.type === "module" ? firstStep.moduleId : firstStep.id,
      step: firstStep,
      stepIndex: 0,
      isComplete: completedCount === steps.length,
      completedCount,
      totalCount: steps.length,
    };
  }

  const nextStep = steps[firstUncompletedIdx];
  return {
    moduleId: nextStep.type === "module" ? nextStep.moduleId : nextStep.id,
    step: nextStep,
    stepIndex: firstUncompletedIdx,
    isComplete: false,
    completedCount,
    totalCount: steps.length,
  };
}

export function getResumeStageNumber(
  cartridge: TutorCartridge,
  profile?: ChildProfile
): number {
  const firstStageNum = cartridge.stages[0]?.stageNumber ?? 1;
  if (!profile) return firstStageNum;

  const progress = profile.moduleProgress[cartridge.manifest.id];
  if (!progress || progress.completed) {
    return firstStageNum;
  }

  const doneSet = new Set(progress.completedStageIds || []);
  const firstUncompleted = cartridge.stages.find((s) => !doneSet.has(s.id));
  return firstUncompleted ? firstUncompleted.stageNumber : firstStageNum;
}

// ============================================================================
// Per-Child Track Assignment & Active Track Resolution
// ============================================================================

export function getAssignedTracksForProfile(
  allTracks: TrackSpec[],
  profile?: ChildProfile
): TrackSpec[] {
  if (!profile || profile.assignedTrackIds === undefined) {
    return allTracks;
  }
  const assignedSet = new Set(profile.assignedTrackIds);
  return allTracks.filter((t) => assignedSet.has(t.manifest.id));
}

export function resolveProfileActiveTrack(
  allTracks: TrackSpec[],
  profile?: ChildProfile
): TrackSpec | null {
  const assigned = getAssignedTracksForProfile(allTracks, profile);
  if (assigned.length === 0) return null;
  if (profile?.activeTrackId) {
    const matched = assigned.find((t) => t.manifest.id === profile.activeTrackId);
    if (matched) return matched;
  }
  return assigned[0];
}

export function applyTrackAssignment(
  profile: ChildProfile,
  trackId: string,
  allPublishedTrackIds: string[],
  assigned: boolean
): ChildProfile {
  const validSet = new Set(allPublishedTrackIds);
  const currentIds =
    profile.assignedTrackIds !== undefined
      ? profile.assignedTrackIds.filter((id) => validSet.has(id))
      : [...allPublishedTrackIds];

  let nextIds: string[];
  if (assigned) {
    nextIds = currentIds.includes(trackId)
      ? currentIds
      : [...currentIds, trackId];
  } else {
    nextIds = currentIds.filter((id) => id !== trackId);
  }

  let nextActiveTrackId = profile.activeTrackId;
  if (assigned && (!nextActiveTrackId || !nextIds.includes(nextActiveTrackId))) {
    nextActiveTrackId = trackId;
  } else if (!nextActiveTrackId || !nextIds.includes(nextActiveTrackId)) {
    nextActiveTrackId = nextIds[0];
  }

  return {
    ...profile,
    assignedTrackIds: nextIds,
    activeTrackId: nextActiveTrackId,
    updatedAt: new Date().toISOString(),
  };
}

export function setChildAssignedTrack(
  profileId: string,
  trackId: string,
  assigned: boolean,
  allPublishedTrackIds: string[]
): ChildProfile[] {
  const existing = repo.loadAll();
  const next = existing.map((p) =>
    p.id === profileId
      ? applyTrackAssignment(p, trackId, allPublishedTrackIds, assigned)
      : p
  );
  repo.saveAll(next);
  return next;
}

export function assignTrackToChild(
  profileId: string,
  trackId: string,
  allPublishedTrackIds: string[]
): ChildProfile[] {
  return setChildAssignedTrack(profileId, trackId, true, allPublishedTrackIds);
}

export function unassignTrackFromChild(
  profileId: string,
  trackId: string,
  allPublishedTrackIds: string[]
): ChildProfile[] {
  return setChildAssignedTrack(profileId, trackId, false, allPublishedTrackIds);
}

export function setChildActiveTrack(
  profileId: string,
  trackId: string | null
): ChildProfile[] {
  const existing = repo.loadAll();
  const idx = existing.findIndex((p) => p.id === profileId);
  if (idx === -1) return existing;

  const current = existing[idx];
  const nextActive = trackId ?? undefined;
  if (current.activeTrackId === nextActive) return existing;

  const updated: ChildProfile = {
    ...current,
    activeTrackId: nextActive,
    updatedAt: new Date().toISOString(),
  };
  const next = [...existing];
  next[idx] = updated;
  repo.saveAll(next);
  return next;
}

export function stripDeletedTrackFromProfile(
  profile: ChildProfile,
  deletedTrackId: string,
  remainingTrackIds: string[]
): ChildProfile {
  const validSet = new Set(remainingTrackIds);
  const nextAssigned =
    profile.assignedTrackIds !== undefined
      ? profile.assignedTrackIds.filter(
          (id) => id !== deletedTrackId && validSet.has(id)
        )
      : undefined;

  let nextActive = profile.activeTrackId;
  if (nextActive === deletedTrackId || (nextActive && !validSet.has(nextActive))) {
    nextActive =
      nextAssigned !== undefined ? nextAssigned[0] : remainingTrackIds[0];
  }

  return {
    ...profile,
    assignedTrackIds: nextAssigned,
    activeTrackId: nextActive,
    updatedAt: new Date().toISOString(),
  };
}

export function removeDeletedTrackFromProfiles(
  deletedTrackId: string,
  remainingTrackIds: string[]
): ChildProfile[] {
  const existing = repo.loadAll();
  const next = existing.map((p) =>
    stripDeletedTrackFromProfile(p, deletedTrackId, remainingTrackIds)
  );
  repo.saveAll(next);
  return next;
}

export function stripInactiveContentFromProfile(
  profile: ChildProfile,
  activeTrackIds: string[],
  activeModuleIds: string[]
): { profile: ChildProfile; changed: boolean } {
  const activeTrackSet = new Set(activeTrackIds);
  const activeModuleSet = new Set(activeModuleIds);
  let changed = false;

  let nextAssigned = profile.assignedTrackIds;
  if (profile.assignedTrackIds !== undefined) {
    const filtered = profile.assignedTrackIds.filter((id) =>
      activeTrackSet.has(id)
    );
    if (filtered.length !== profile.assignedTrackIds.length) {
      nextAssigned = filtered;
      changed = true;
    }
  }

  let nextActiveTrackId = profile.activeTrackId;
  const activePool = nextAssigned ?? activeTrackIds;
  if (
    nextActiveTrackId !== undefined &&
    (!activeTrackSet.has(nextActiveTrackId) ||
      !activePool.includes(nextActiveTrackId))
  ) {
    nextActiveTrackId = activePool[0];
    changed = true;
  }

  const nextModuleProgress: Record<string, ModuleProgress> = {};
  for (const [modId, prog] of Object.entries(profile.moduleProgress)) {
    if (activeModuleSet.has(modId)) {
      nextModuleProgress[modId] = prog;
    } else {
      changed = true;
    }
  }

  const nextCheckpointProgress: Record<string, CheckpointProgress> = {};
  for (const [key, prog] of Object.entries(profile.checkpointProgress ?? {})) {
    const colonIdx = key.indexOf(":");
    const trackId = colonIdx === -1 ? "" : key.slice(0, colonIdx);
    if (trackId && activeTrackSet.has(trackId)) {
      nextCheckpointProgress[key] = prog;
    } else {
      changed = true;
    }
  }

  const nextDeficits = profile.activeDeficits.filter((d) =>
    activeModuleSet.has(d.cartridgeId)
  );
  if (nextDeficits.length !== profile.activeDeficits.length) {
    changed = true;
  }

  if (!changed) {
    return { profile, changed: false };
  }

  return {
    changed: true,
    profile: {
      ...profile,
      assignedTrackIds: nextAssigned,
      activeTrackId: nextActiveTrackId,
      moduleProgress: nextModuleProgress,
      checkpointProgress: nextCheckpointProgress,
      activeDeficits: nextDeficits,
      updatedAt: new Date().toISOString(),
    },
  };
}

export function stripInactiveContentFromProfiles(
  profiles: ChildProfile[],
  activeTrackIds: string[],
  activeModuleIds: string[]
): { profiles: ChildProfile[]; changed: boolean } {
  let anyChanged = false;
  const next = profiles.map((p) => {
    const res = stripInactiveContentFromProfile(
      p,
      activeTrackIds,
      activeModuleIds
    );
    if (res.changed) anyChanged = true;
    return res.profile;
  });
  return { profiles: anyChanged ? next : profiles, changed: anyChanged };
}

export function saveCleanedProfiles(profiles: ChildProfile[]): void {
  repo.saveAll(profiles);
}
