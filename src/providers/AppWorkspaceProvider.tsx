"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { BUILT_IN_CARTRIDGES } from "@/cartridges";
import { TutorCartridge } from "@/lib/cartridge/schema";
import { loadCustomCartridges } from "@/lib/cartridge/libraryStore";
import {
  CurriculumOverride,
  getSuggestedNextPlacement,
  loadCurriculumOverrides,
} from "@/lib/cartridge/curriculumStore";
import {
  mergeCatalogAndDraftModules,
  ResolvedModuleSummary,
  trackCatalogRepository,
} from "@/lib/cartridge/trackRepository";
import {
  filterActiveTracksForLearners,
  TrackCatalogIndex,
  TrackSpec,
} from "@/lib/cartridge/trackSchema";
import {
  createEmptyTrackSandbox,
  loadTrackSandbox,
  mergeTracksWithSandbox,
  ResolvedTrackEntry,
  TrackSandboxState,
} from "@/lib/cartridge/trackSandboxStore";
import {
  ChildProfile,
  createDefaultSeedProfiles,
  getAssignedTracksForProfile,
  loadProfileState,
  removeDeletedTrackFromProfiles,
  saveCleanedProfiles,
  setActiveProfileId as persistActiveProfileId,
  stripInactiveContentFromProfiles,
} from "@/lib/profile/profileStore";
import {
  clearSessionLogs,
  deleteSessionLog,
  loadSessionLogs,
  saveSessionLog,
  SessionLogEntry,
} from "@/lib/diagnostics/sessionLogStore";
import { ApiKeysDialog } from "@/components/ApiKeysDialog";
import { AdminPinDialog } from "@/components/AdminPinDialog";

export const VOICE_MUTE_STORAGE_KEY = "wondermath_voice_muted_v1";
export const ADMIN_MODE_STORAGE_KEY = "wondermath_admin_mode_v1";
export const ADMIN_PIN_SESSION_KEY = "wondermath_admin_pin_unlocked_v1";

const SILENT_WAV_DATA_URI =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

function getConfiguredAdminPin(): string {
  const raw = process.env.NEXT_PUBLIC_ADMIN_PIN;
  const trimmed = typeof raw === "string" ? raw.trim() : "";
  return trimmed.length === 4 ? trimmed : "1234";
}

interface AppWorkspaceContextValue {
  // Hydration & Catalog
  isHydrated: boolean;
  isCatalogLoaded: boolean;
  catalogIndex: TrackCatalogIndex | null;
  reloadCatalog: () => Promise<TrackCatalogIndex>;

  // Learner Profiles
  profiles: ChildProfile[];
  activeProfileId: string;
  activeProfile: ChildProfile;
  setProfilesState: (updated: ChildProfile[], nextActiveId?: string) => void;
  selectActiveProfile: (profileId: string) => void;

  // Tracks, Modules & Curriculum
  publishedTracks: TrackSpec[];
  trackSandbox: TrackSandboxState;
  resolvedTracks: ResolvedTrackEntry[];
  tracks: TrackSpec[];
  activeTracks: TrackSpec[];
  assignedTracks: TrackSpec[];
  visibleLibraryTracks: TrackSpec[];
  inactiveModuleIds: Set<string>;
  customCartridges: TutorCartridge[];
  allCartridges: TutorCartridge[];
  moduleSummaries: ResolvedModuleSummary[];
  curriculumOverrides: Record<string, CurriculumOverride>;
  suggestedPlacement: { chapter: string; order: number };
  updateTrackSandbox: (
    nextSandbox: TrackSandboxState,
    deletedTrackId?: string
  ) => { nextMergedTracks: TrackSpec[]; cleanedProfiles?: ChildProfile[] };
  setCustomCartridges: React.Dispatch<React.SetStateAction<TutorCartridge[]>>;
  setCurriculumOverrides: React.Dispatch<
    React.SetStateAction<Record<string, CurriculumOverride>>
  >;

  // Session Diagnostics
  sessionLogs: SessionLogEntry[];
  refreshSessionLogs: () => SessionLogEntry[];
  persistSessionLog: (entry: SessionLogEntry) => void;
  removeSessionLog: (sessionId: string) => void;
  clearAllSessionLogs: () => void;

  // Preferences & API Keys
  isAdminMode: boolean;
  setAdminModeEnabled: (enabled: boolean) => void;
  toggleAdminMode: () => boolean;
  isVoiceMuted: boolean;
  toggleVoiceMute: () => boolean;
  geminiKey: string;
  openaiKey: string;
  saveApiKeys: (nextOpenaiKey: string, nextGeminiKey: string) => void;

  // Shared Audio Unlock (iPad Safari) & 4-Digit Admin PIN Gate
  getSharedAudioElement: () => HTMLAudioElement | null;
  unlockSharedAudio: () => void;
  isAdminPinUnlocked: boolean;
  verifyAndUnlockAdminPin: (pin: string) => boolean;
  lockAdminPin: (options?: { disableAdminMode?: boolean }) => void;
  requestAdminAction: (onUnlocked: () => void) => void;

  // Global Lightweight Dialogs
  isKeyModalOpen: boolean;
  openKeyModal: () => void;
  closeKeyModal: () => void;
  isProfileModalOpen: boolean;
  openProfileModal: () => void;
  closeProfileModal: () => void;
}

const AppWorkspaceContext = createContext<AppWorkspaceContextValue | null>(
  null
);

export function AppWorkspaceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isHydrated, setIsHydrated] = useState(false);
  const [profiles, setProfiles] = useState<ChildProfile[]>(() =>
    createDefaultSeedProfiles()
  );
  const [activeProfileId, setActiveProfileId] =
    useState<string>("child-gianna");
  const [catalogIndex, setCatalogIndex] = useState<TrackCatalogIndex | null>(
    null
  );
  const [trackSandbox, setTrackSandbox] = useState<TrackSandboxState>(() =>
    createEmptyTrackSandbox()
  );
  const [customCartridges, setCustomCartridges] = useState<TutorCartridge[]>(
    []
  );
  const [curriculumOverrides, setCurriculumOverrides] = useState<
    Record<string, CurriculumOverride>
  >({});
  const [sessionLogs, setSessionLogs] = useState<SessionLogEntry[]>([]);

  const [isAdminMode, setIsAdminMode] = useState(false);
  const [isAdminPinUnlocked, setIsAdminPinUnlocked] = useState(false);
  const [isVoiceMuted, setIsVoiceMuted] = useState(false);
  const [geminiKey, setGeminiKey] = useState("");
  const [openaiKey, setOpenaiKey] = useState("");

  const [isKeyModalOpen, setIsKeyModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const pendingAdminActionRef = useRef<(() => void) | null>(null);
  const sharedAudioRef = useRef<HTMLAudioElement | null>(null);

  const reloadCatalog = useCallback(async () => {
    const loaded = await trackCatalogRepository.loadCatalog(true);
    setCatalogIndex(loaded);
    return loaded;
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    setSessionLogs(loadSessionLogs());
    setCustomCartridges(loadCustomCartridges());
    setCurriculumOverrides(loadCurriculumOverrides());
    const loadedProfiles = loadProfileState();
    setProfiles(loadedProfiles.profiles);
    setActiveProfileId(loadedProfiles.activeProfileId);
    setTrackSandbox(loadTrackSandbox());

    setIsAdminMode(localStorage.getItem(ADMIN_MODE_STORAGE_KEY) === "true");
    setIsAdminPinUnlocked(
      sessionStorage.getItem(ADMIN_PIN_SESSION_KEY) === "true"
    );
    setIsVoiceMuted(localStorage.getItem(VOICE_MUTE_STORAGE_KEY) === "true");
    setGeminiKey(localStorage.getItem("GEMINI_KEY") || "");
    setOpenaiKey(localStorage.getItem("OPENAI_KEY") || "");
    setIsHydrated(true);

    void trackCatalogRepository.loadCatalog().then((loaded) => {
      setCatalogIndex(loaded);
    });

    const handleStorageSync = (e: StorageEvent) => {
      if (!e.key) return;
      switch (e.key) {
        case "wondermath_child_profiles_v1":
        case "wondermath_active_profile_v1": {
          const synced = loadProfileState();
          setProfiles(synced.profiles);
          setActiveProfileId(synced.activeProfileId);
          break;
        }
        case "wondermath_admin_tracks_v1":
          setTrackSandbox(loadTrackSandbox());
          break;
        case "wondermath_custom_cartridges_v1":
          setCustomCartridges(loadCustomCartridges());
          break;
        case "wondermath_curriculum_overrides_v1":
          setCurriculumOverrides(loadCurriculumOverrides());
          break;
        case "wondermath_session_logs_v1":
          setSessionLogs(loadSessionLogs());
          break;
        case ADMIN_MODE_STORAGE_KEY:
          setIsAdminMode(e.newValue === "true");
          break;
        case VOICE_MUTE_STORAGE_KEY:
          setIsVoiceMuted(e.newValue === "true");
          break;
        case "GEMINI_KEY":
          setGeminiKey(e.newValue || "");
          break;
        case "OPENAI_KEY":
          setOpenaiKey(e.newValue || "");
          break;
      }
    };

    window.addEventListener("storage", handleStorageSync);
    return () => {
      window.removeEventListener("storage", handleStorageSync);
    };
  }, []);

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeProfileId) || profiles[0],
    [profiles, activeProfileId]
  );

  const publishedTracks: TrackSpec[] = useMemo(
    () => catalogIndex?.tracks ?? [],
    [catalogIndex]
  );

  const resolvedTracks = useMemo(
    () => mergeTracksWithSandbox(publishedTracks, trackSandbox),
    [publishedTracks, trackSandbox]
  );

  const tracks: TrackSpec[] = useMemo(
    () => resolvedTracks.map((r) => r.track),
    [resolvedTracks]
  );

  const moduleSummaries = useMemo(
    () =>
      mergeCatalogAndDraftModules(
        catalogIndex ?? {
          schemaVersion: "1.0",
          updatedAt: new Date(0).toISOString(),
          tracks: [],
          moduleSummaries: [],
        },
        customCartridges,
        BUILT_IN_CARTRIDGES,
        undefined,
        { curriculumOverrides }
      ),
    [catalogIndex, customCartridges, curriculumOverrides]
  );

  const inactiveModuleIds = useMemo(
    () =>
      new Set(
        moduleSummaries
          .filter((m) => m.status === "inactive")
          .map((m) => m.id)
      ),
    [moduleSummaries]
  );

  const activeTracks: TrackSpec[] = useMemo(
    () => filterActiveTracksForLearners(tracks, inactiveModuleIds),
    [tracks, inactiveModuleIds]
  );

  const assignedTracks: TrackSpec[] = useMemo(
    () => getAssignedTracksForProfile(activeTracks, activeProfile),
    [activeTracks, activeProfile]
  );

  const visibleLibraryTracks: TrackSpec[] = useMemo(
    () => (isAdminMode ? tracks : assignedTracks),
    [isAdminMode, tracks, assignedTracks]
  );

  const allCartridges = useMemo(() => {
    const draftIds = new Set(customCartridges.map((c) => c.manifest.id));
    const nonOverriddenBuiltIns = BUILT_IN_CARTRIDGES.filter(
      (b) => !draftIds.has(b.manifest.id)
    );
    return [...customCartridges, ...nonOverriddenBuiltIns];
  }, [customCartridges]);

  // Automatically scrub inactive tracks/modules from child profiles once catalog.json loads
  useEffect(() => {
    if (!isHydrated || !catalogIndex) return;
    const activeTrackIds = activeTracks.map((t) => t.manifest.id);
    const activeModuleIds = moduleSummaries
      .filter((m) => m.status !== "inactive")
      .map((m) => m.id);
    const cleaned = stripInactiveContentFromProfiles(
      profiles,
      activeTrackIds,
      activeModuleIds
    );
    if (cleaned.changed) {
      saveCleanedProfiles(cleaned.profiles);
      setProfiles(cleaned.profiles);
    }
  }, [isHydrated, catalogIndex, activeTracks, moduleSummaries, profiles]);

  const suggestedPlacement = useMemo(
    () => getSuggestedNextPlacement(moduleSummaries, curriculumOverrides),
    [moduleSummaries, curriculumOverrides]
  );

  const setProfilesState = useCallback(
    (updated: ChildProfile[], nextActiveId?: string) => {
      setProfiles(updated);
      if (nextActiveId) {
        persistActiveProfileId(nextActiveId);
        setActiveProfileId(nextActiveId);
      } else if (!updated.some((p) => p.id === activeProfileId) && updated[0]) {
        persistActiveProfileId(updated[0].id);
        setActiveProfileId(updated[0].id);
      }
    },
    [activeProfileId]
  );

  const selectActiveProfile = useCallback((profileId: string) => {
    persistActiveProfileId(profileId);
    setActiveProfileId(profileId);
  }, []);

  const updateTrackSandbox = useCallback(
    (nextSandbox: TrackSandboxState, deletedTrackId?: string) => {
      setTrackSandbox(nextSandbox);
      const nextMergedTracks = mergeTracksWithSandbox(
        publishedTracks,
        nextSandbox
      ).map((r) => r.track);
      let cleanedProfiles: ChildProfile[] | undefined;
      if (deletedTrackId) {
        cleanedProfiles = removeDeletedTrackFromProfiles(
          deletedTrackId,
          nextMergedTracks.map((t) => t.manifest.id)
        );
        setProfiles(cleanedProfiles);
      }
      return { nextMergedTracks, cleanedProfiles };
    },
    [publishedTracks]
  );

  const refreshSessionLogs = useCallback(() => {
    const loaded = loadSessionLogs();
    setSessionLogs(loaded);
    return loaded;
  }, []);

  const persistSessionLog = useCallback((entry: SessionLogEntry) => {
    setSessionLogs(saveSessionLog(entry));
  }, []);

  const removeSessionLog = useCallback((sessionId: string) => {
    setSessionLogs(deleteSessionLog(sessionId));
  }, []);

  const clearAllSessionLogs = useCallback(() => {
    setSessionLogs(clearSessionLogs());
  }, []);

  const setAdminModeEnabled = useCallback((enabled: boolean) => {
    setIsAdminMode(enabled);
    if (typeof window !== "undefined") {
      localStorage.setItem(ADMIN_MODE_STORAGE_KEY, String(enabled));
    }
  }, []);

  const toggleAdminMode = useCallback(() => {
    const next = !isAdminMode;
    setAdminModeEnabled(next);
    return next;
  }, [isAdminMode, setAdminModeEnabled]);

  const getSharedAudioElement = useCallback((): HTMLAudioElement | null => {
    if (typeof window === "undefined") return null;
    if (!sharedAudioRef.current) {
      const el = new Audio();
      el.setAttribute("playsinline", "true");
      sharedAudioRef.current = el;
    }
    return sharedAudioRef.current;
  }, []);

  const unlockSharedAudio = useCallback(() => {
    const el = getSharedAudioElement();
    if (!el) return;
    try {
      // Only perform silent priming if nothing is actively playing
      if (!el.src || el.paused || el.ended) {
        el.muted = true;
        el.src = SILENT_WAV_DATA_URI;
        const p = el.play();
        if (p && typeof p.then === "function") {
          p.then(() => {
            el.pause();
            el.currentTime = 0;
            el.muted = false;
          }).catch(() => {
            el.muted = false;
          });
        } else {
          el.muted = false;
        }
      }
    } catch {
      el.muted = false;
    }
  }, [getSharedAudioElement]);

  const verifyAndUnlockAdminPin = useCallback((candidate: string): boolean => {
    if (candidate.trim() !== getConfiguredAdminPin()) {
      return false;
    }
    setIsAdminPinUnlocked(true);
    if (typeof window !== "undefined") {
      sessionStorage.setItem(ADMIN_PIN_SESSION_KEY, "true");
    }
    setIsPinModalOpen(false);
    const pending = pendingAdminActionRef.current;
    pendingAdminActionRef.current = null;
    if (pending) pending();
    return true;
  }, []);

  const lockAdminPin = useCallback(
    (options?: { disableAdminMode?: boolean }) => {
      setIsAdminPinUnlocked(false);
      pendingAdminActionRef.current = null;
      setIsPinModalOpen(false);
      if (typeof window !== "undefined") {
        sessionStorage.removeItem(ADMIN_PIN_SESSION_KEY);
      }
      if (options?.disableAdminMode) {
        setAdminModeEnabled(false);
      }
    },
    [setAdminModeEnabled]
  );

  const requestAdminAction = useCallback(
    (onUnlocked: () => void) => {
      if (isAdminPinUnlocked) {
        onUnlocked();
        return;
      }
      pendingAdminActionRef.current = onUnlocked;
      setIsPinModalOpen(true);
    },
    [isAdminPinUnlocked]
  );

  const toggleVoiceMute = useCallback(() => {
    const next = !isVoiceMuted;
    setIsVoiceMuted(next);
    if (typeof window !== "undefined") {
      localStorage.setItem(VOICE_MUTE_STORAGE_KEY, String(next));
    }
    return next;
  }, [isVoiceMuted]);

  const saveApiKeys = useCallback(
    (nextOpenaiKey: string, nextGeminiKey: string) => {
      const trimmedOpenai = nextOpenaiKey.trim();
      const trimmedGemini = nextGeminiKey.trim();
      setOpenaiKey(trimmedOpenai);
      setGeminiKey(trimmedGemini);
      if (typeof window !== "undefined") {
        localStorage.setItem("OPENAI_KEY", trimmedOpenai);
        localStorage.setItem("GEMINI_KEY", trimmedGemini);
      }
    },
    []
  );

  const openKeyModal = useCallback(() => setIsKeyModalOpen(true), []);
  const closeKeyModal = useCallback(() => setIsKeyModalOpen(false), []);
  const openProfileModal = useCallback(() => setIsProfileModalOpen(true), []);
  const closeProfileModal = useCallback(() => setIsProfileModalOpen(false), []);

  const value: AppWorkspaceContextValue = {
    isHydrated,
    isCatalogLoaded: catalogIndex !== null,
    catalogIndex,
    reloadCatalog,
    profiles,
    activeProfileId,
    activeProfile,
    setProfilesState,
    selectActiveProfile,
    publishedTracks,
    trackSandbox,
    resolvedTracks,
    tracks,
    activeTracks,
    assignedTracks,
    visibleLibraryTracks,
    inactiveModuleIds,
    customCartridges,
    allCartridges,
    moduleSummaries,
    curriculumOverrides,
    suggestedPlacement,
    updateTrackSandbox,
    setCustomCartridges,
    setCurriculumOverrides,
    sessionLogs,
    refreshSessionLogs,
    persistSessionLog,
    removeSessionLog,
    clearAllSessionLogs,
    isAdminMode,
    setAdminModeEnabled,
    toggleAdminMode,
    isVoiceMuted,
    toggleVoiceMute,
    geminiKey,
    openaiKey,
    saveApiKeys,
    getSharedAudioElement,
    unlockSharedAudio,
    isAdminPinUnlocked,
    verifyAndUnlockAdminPin,
    lockAdminPin,
    requestAdminAction,
    isKeyModalOpen,
    openKeyModal,
    closeKeyModal,
    isProfileModalOpen,
    openProfileModal,
    closeProfileModal,
  };

  return (
    <AppWorkspaceContext.Provider value={value}>
      {children}
      <ApiKeysDialog
        isOpen={isKeyModalOpen}
        onClose={closeKeyModal}
        openaiKey={openaiKey}
        geminiKey={geminiKey}
        onSave={saveApiKeys}
      />
      <AdminPinDialog
        isOpen={isPinModalOpen}
        onClose={() => {
          pendingAdminActionRef.current = null;
          setIsPinModalOpen(false);
        }}
        onVerify={verifyAndUnlockAdminPin}
      />
    </AppWorkspaceContext.Provider>
  );
}

export function useAppWorkspace(): AppWorkspaceContextValue {
  const ctx = useContext(AppWorkspaceContext);
  if (!ctx) {
    throw new Error(
      "useAppWorkspace must be used inside an AppWorkspaceProvider"
    );
  }
  return ctx;
}
