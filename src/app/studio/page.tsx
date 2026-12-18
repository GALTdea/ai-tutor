"use client";

import React, { Suspense, useCallback, useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BUILT_IN_CARTRIDGES } from "@/cartridges";
import {
  CircuitBreakerEvent,
  createInitialPrimitiveState,
  IntroTurnContext,
  PrimitiveBoardState,
  StageSpec,
  TutorCartridge,
  TutorTurnResponse,
  VisualActionType,
} from "@/lib/cartridge/schema";
import {
  evaluateComprehensionCheck,
  evaluateFluencyRepDeterministic,
  evaluateKey2Deterministic,
  evaluatePaperCheckpointDeterministic,
  evaluateReferee,
  fluencyRepToMasteryCheck,
  serializeIntroBeatVisual,
  serializeStageStateForAI,
} from "@/lib/cartridge/referee";
import { getNextRecommendedModule } from "@/lib/cartridge/curriculumStore";
import {
  resolveModulePriority,
  trackCatalogRepository,
} from "@/lib/cartridge/trackRepository";
import {
  getResolvedTrackSteps,
  PaperCheckpointStep,
  TrackSpec,
  TrackStepSpec,
} from "@/lib/cartridge/trackSchema";
import {
  ChildProfile,
  distillStudentContextCard,
  getNextUncompletedModuleId,
  getResumeStageNumber,
  isTrackStepCompleted,
  recordPaperCheckpointCompletion,
  recordStageProgress,
  recordThreeStrikeDeficit,
  resolveProfileActiveTrack,
  setChildActiveTrack,
} from "@/lib/profile/profileStore";
import {
  appendSessionTurn,
  createSessionLogEntry,
  ensureStageDiagnostic,
  markSessionCompleted,
  markSessionStageOutcome,
  recordSessionStageCheck,
  recordStageTimeDelta,
  SessionLogEntry,
  StageMetaInput,
} from "@/lib/diagnostics/sessionLogStore";
import { useAppWorkspace } from "@/providers/AppWorkspaceProvider";
import { normalizeMathForSpeech } from "@/lib/speech";
import { PrimitiveStageRenderer } from "@/components/PrimitiveStageRenderer";
import { ConceptStoryboardScene } from "@/components/scenes/ConceptStoryboardScene";
import {
  HumanVideoHandle,
  HumanVideoScene,
} from "@/components/scenes/HumanVideoScene";
import {
  MediaTheaterHandle,
  MediaTheaterScene,
} from "@/components/scenes/MediaTheaterScene";
import { PaperCheckpointScene } from "@/components/scenes/PaperCheckpointScene";
import { VideoPeekPip } from "@/components/VideoPeekPip";
import { AdminMenuPopover } from "@/components/AdminMenuPopover";
import { ProfileModal } from "@/components/ProfileModal";
import { TutorDock } from "@/components/TutorDock";
import confetti from "canvas-confetti";
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  Volume2,
  VolumeX,
  Play,
  Pause,
  FileText,
  ExternalLink,
  Layers,
  ArrowRight,
  Shield,
  FlaskConical,
  Home,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const STAGE_COACH_NUDGE =
  "Give it a shot! Work through the board and tap Check My Work, or ask me for a hint anytime.";

function applyVisualActionToBoard(
  prev: PrimitiveBoardState,
  action: VisualActionType
): PrimitiveBoardState {
  if (prev.primitive === "FRACTION_BAR_SLICER") {
    switch (action) {
      case "SHOW_TWO_SIXTHS_COMPARISON":
        return { ...prev, showMisconceptionComparison: true };
      case "HIGHLIGHT_SLICE_TOOL":
        return { ...prev, showMisconceptionComparison: false };
      case "SLICE_BAR_A_TO_FOURTHS":
        return { ...prev, barASubdivisions: 2 };
      case "COMBINE_INTO_TARGET":
      case "COMBINE_BOWLS":
        return { ...prev, combinedInTarget: true };
      case "SHOW_RED_GUIDE_WIRE":
        return { ...prev, showAlignmentWire: true };
      case "ALIGN_BOWLS_TO_SIXTHS":
        return {
          ...prev,
          barASubdivisions: 3,
          barBSubdivisions: 2,
          showAlignmentWire: false,
        };
    }
  } else if (prev.primitive === "BOSS_ERROR_WHITEBOARD") {
    switch (action) {
      case "SHOW_MATH_BOT_KNIFE_HINT":
        return { ...prev, showSliceHint: true };
      case "FIX_MATH_BOT_WHITEBOARD":
        return {
          ...prev,
          fixed: true,
          pieceSliced: true,
          showSliceHint: false,
        };
    }
  } else if (prev.primitive === "BUCKET_CLASSIFIER") {
    if (action === "HIGHLIGHT_MISPLACED_ITEMS") {
      return { ...prev, showMisplacedHints: true };
    }
  } else if (prev.primitive === "SEQUENCE_TRACK") {
    if (action === "SHOW_SEQUENCE_HINTS") {
      return { ...prev, showSequenceHints: true };
    }
  } else if (prev.primitive === "NODE_TREE_BUILDER") {
    if (action === "SHOW_TREE_SPLIT_HINT") {
      return { ...prev, showTreeHint: true };
    }
  } else if (prev.primitive === "HOTSPOT_CANVAS") {
    if (action === "HIGHLIGHT_UNMATCHED_PINS") {
      return { ...prev, highlightUnmatched: true };
    }
  }
  return prev;
}

function StudentStudioContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isPlaytestParam = searchParams.get("playtest") === "1";
  const [isPlaytestMode, setIsPlaytestMode] = useState(isPlaytestParam);
  const [isStudioReady, setIsStudioReady] = useState(false);
  const [activeCartridge, setActiveCartridge] = useState<TutorCartridge>(
    BUILT_IN_CARTRIDGES[0]
  );
  const [stageNumber, setStageNumber] = useState<number>(
    BUILT_IN_CARTRIDGES[0].stages[0].stageNumber
  );
  const [primitiveState, setPrimitiveState] = useState<PrimitiveBoardState>(() =>
    createInitialPrimitiveState(BUILT_IN_CARTRIDGES[0].stages[0])
  );

  const activeStage: StageSpec = useMemo(
    () =>
      activeCartridge.stages.find((s) => s.stageNumber === stageNumber) ||
      activeCartridge.stages[0],
    [activeCartridge, stageNumber]
  );

  const refereeResult = useMemo(
    () => evaluateReferee(activeStage, primitiveState),
    [activeStage, primitiveState]
  );

  const [messages, setMessages] = useState<
    { role: "user" | "assistant"; content: string }[]
  >([]);
  const [currentSpeech, setCurrentSpeech] = useState<string>(
    STAGE_COACH_NUDGE
  );
  const [coachNote, setCoachNote] = useState<string | undefined>(
    BUILT_IN_CARTRIDGES[0].stages[0].playbook.coachNote
  );

  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [isLoadingTutor, setIsLoadingTutor] = useState(false);

  // Shared workspace state from AppWorkspaceProvider
  const {
    isHydrated,
    catalogIndex,
    profiles,
    activeProfileId,
    activeProfile,
    setProfilesState,
    selectActiveProfile,
    tracks,
    activeTracks,
    assignedTracks,
    inactiveModuleIds,
    customCartridges,
    allCartridges,
    moduleSummaries,
    curriculumOverrides,
    persistSessionLog,
    isAdminMode,
    isVoiceMuted,
    toggleVoiceMute,
    getSharedAudioElement,
    unlockSharedAudio,
    geminiKey,
    openaiKey,
    isProfileModalOpen,
    openProfileModal,
    closeProfileModal,
  } = useAppWorkspace();
  const [micFeedback, setMicFeedback] = useState<string | null>(null);

  const [hasCheckedBoard, setHasCheckedBoard] = useState(false);
  const [justCompletedModule, setJustCompletedModule] = useState(false);
  const [voiceEngineUsed, setVoiceEngineUsed] = useState<string>("Cloud Voice");
  const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
  const [activePaperCheckpointId, setActivePaperCheckpointId] = useState<
    string | null
  >(null);
  const [paperReady, setPaperReady] = useState(false);
  const [isLoadingModule, setIsLoadingModule] = useState(false);
  const [showTrackMenu, setShowTrackMenu] = useState(false);

  useEffect(() => {
    if (!showTrackMenu) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowTrackMenu(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showTrackMenu]);
  const [autoAdvanceTarget, setAutoAdvanceTarget] = useState<{
    trackId: string;
    trackTitle: string;
    completedStepNum: number;
    nextStepNum: number;
    step: TrackStepSpec;
    moduleId: string;
    title: string;
    icon: string;
  } | null>(null);
  const [triedOptionIds, setTriedOptionIds] = useState<string[]>([]);
  const [fluencyRepIndex, setFluencyRepIndex] = useState<number>(0);
  const [providerUsed, setProviderUsed] = useState<string>(
    "Director's Playbook Ready"
  );

  // Stage 0: Concept Theater state
  const [activeView, setActiveView] = useState<"INTRO" | "STAGE">(() =>
    BUILT_IN_CARTRIDGES[0].introLesson ? "INTRO" : "STAGE"
  );
  const [introBeatIndex, setIntroBeatIndex] = useState(0);
  const [isIntroPaused, setIsIntroPaused] = useState(false);
  const [isAutoplayBlocked, setIsAutoplayBlocked] = useState(false);
  const [introPlaybackRate, setIntroPlaybackRate] = useState<0.75 | 0.95 | 1>(
    0.95
  );
  const [introMessages, setIntroMessages] = useState<
    { role: "user" | "assistant"; content: string }[]
  >([]);
  const [activeChapterLabel, setActiveChapterLabel] = useState<
    string | undefined
  >(undefined);
  const [introCheckPassed, setIntroCheckPassed] = useState(false);
  const [triedIntroOptionIds, setTriedIntroOptionIds] = useState<string[]>([]);
  const [activeVideoPeekSec, setActiveVideoPeekSec] = useState<
    number | undefined
  >(undefined);
  const [isVideoPeekOpen, setIsVideoPeekOpen] = useState(false);

  const studentContext = useMemo(
    () => distillStudentContextCard(activeProfile, activeCartridge),
    [activeProfile, activeCartridge]
  );

  const allowedTracks = useMemo(
    () => (isAdminMode ? tracks : activeTracks),
    [isAdminMode, tracks, activeTracks]
  );

  const activeTrack = useMemo(
    () => allowedTracks.find((t) => t.manifest.id === activeTrackId) ?? null,
    [allowedTracks, activeTrackId]
  );

  const activeTrackSteps = useMemo(
    () => (activeTrack ? getResolvedTrackSteps(activeTrack) : []),
    [activeTrack]
  );

  const activePaperCheckpoint: PaperCheckpointStep | null = useMemo(() => {
    if (!activePaperCheckpointId) return null;
    const found = activeTrackSteps.find(
      (s) => s.type === "paper_checkpoint" && s.id === activePaperCheckpointId
    );
    return found?.type === "paper_checkpoint" ? found : null;
  }, [activeTrackSteps, activePaperCheckpointId]);

  const nextTrackModuleSummary = useMemo(() => {
    if (!activeTrack) return null;
    const idx = activePaperCheckpoint
      ? activeTrackSteps.findIndex(
          (s) =>
            s.type === "paper_checkpoint" && s.id === activePaperCheckpoint.id
        )
      : activeTrackSteps.findIndex(
          (s) =>
            s.type === "module" && s.moduleId === activeCartridge.manifest.id
        );
    if (idx === -1 || idx + 1 >= activeTrackSteps.length) return null;
    const nextStep = activeTrackSteps[idx + 1];
    if (nextStep.type === "paper_checkpoint") {
      return {
        step: nextStep,
        id: nextStep.id,
        title: nextStep.title,
        icon: nextStep.icon || "✏️",
      };
    }
    const mod = moduleSummaries.find((m) => m.id === nextStep.moduleId);
    return {
      step: nextStep,
      id: nextStep.moduleId,
      title: mod?.title || nextStep.moduleId,
      icon: mod?.icon || "🧩",
    };
  }, [
    activeTrack,
    activeTrackSteps,
    activePaperCheckpoint,
    activeCartridge.manifest.id,
    moduleSummaries,
  ]);

  const visibleModuleSummaries = useMemo(
    () =>
      isAdminMode
        ? moduleSummaries
        : moduleSummaries.filter((m) => m.status !== "inactive"),
    [isAdminMode, moduleSummaries]
  );

  const nextUpRecommendation = useMemo(
    () =>
      getNextRecommendedModule(
        visibleModuleSummaries,
        curriculumOverrides,
        activeProfile,
        activeCartridge.manifest.id
      ),
    [visibleModuleSummaries, curriculumOverrides, activeProfile, activeCartridge]
  );

  const quickSwitchCartridges = useMemo(() => {
    const base = allCartridges.slice(0, 3);
    if (!base.some((c) => c.manifest.id === activeCartridge.manifest.id)) {
      return [activeCartridge, ...base.slice(0, 2)];
    }
    return base;
  }, [allCartridges, activeCartridge]);

  // Audio, Abort & Circuit-Breaker Refs
  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const progressAnimRef = useRef<number | null>(null);
  const isSpeakingRef = useRef(false);

  const tutorAbortRef = useRef<AbortController | null>(null);
  const voiceAbortRef = useRef<AbortController | null>(null);
  const stageTransitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const trackAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const bootSpeechTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasCompletedInitialBootRef = useRef(false);
  const introAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const speechEpochRef = useRef(0);
  const serverTtsUnavailableRef = useRef(false);
  const audioCacheRef = useRef<Map<string, { blob: Blob; engine: string }>>(
    new Map()
  );
  const pendingActionsRef = useRef<string[]>([]);

  // Stage 0: Concept Theater refs (preserve Stage N speech & state across Review Intro)
  const activeViewRef = useRef(activeView);
  const introBeatIndexRef = useRef(introBeatIndex);
  const isIntroPausedRef = useRef(isIntroPaused);
  const introPlaybackRateRef = useRef<0.75 | 0.95 | 1>(introPlaybackRate);
  const introMessagesRef = useRef(introMessages);
  const activeChapterLabelRef = useRef<string | undefined>(activeChapterLabel);
  const humanVideoRef = useRef<HumanVideoHandle | null>(null);
  const mediaTheaterRef = useRef<MediaTheaterHandle | null>(null);
  const audioObjectUrlRef = useRef<string | null>(null);
  const isBrowserSpeechPausedRef = useRef(false);
  const browserSpeechStartedAtRef = useRef(0);
  const browserSpeechDurationMsRef = useRef(0);
  const browserSpeechPausedElapsedRef = useRef(0);
  const hasStartedPracticeRef = useRef(
    !BUILT_IN_CARTRIDGES[0].introLesson
  );
  const stageSpeechRef = useRef<string>(STAGE_COACH_NUDGE);
  const stageCoachNoteRef = useRef<string | undefined>(
    BUILT_IN_CARTRIDGES[0].stages[0].playbook.coachNote
  );

  // Circuit-Breaker tracking per active stage / module
  const boardSolvedTriggeredRef = useRef(false);
  const consecutiveErrorsRef = useRef(0);
  const stageAttemptsRef = useRef(0);
  const key2MissCountRef = useRef(0);
  const fluencyRepIndexRef = useRef(0);
  const moduleHadThreeStrikesRef = useRef(false);
  const activeSessionRef = useRef<SessionLogEntry | null>(null);
  const stageEnteredAtMsRef = useRef<number>(Date.now());

  // Latest-state refs so async callbacks never read stale closures
  const activeCartridgeRef = useRef(activeCartridge);
  const activeStageRef = useRef(activeStage);
  const primitiveStateRef = useRef(primitiveState);
  const messagesRef = useRef(messages);
  const keysRef = useRef({ geminiKey, openaiKey });
  const stageNumberRef = useRef(stageNumber);
  const isVoiceMutedRef = useRef(isVoiceMuted);
  const isPlaytestModeRef = useRef(isPlaytestMode);
  const activeProfileIdRef = useRef(activeProfile.id);
  const activeProfileRef = useRef(activeProfile);
  const activeTrackRef = useRef<TrackSpec | null>(null);
  const activePaperCheckpointIdRef = useRef<string | null>(null);
  const activePaperCheckpointRef = useRef<PaperCheckpointStep | null>(null);
  const paperReadyRef = useRef(false);
  const paperCheckpointMessagesRef = useRef<
    { role: "user" | "assistant"; content: string }[]
  >([]);
  const moduleSummariesRef = useRef(moduleSummaries);
  const studentContextRef = useRef(studentContext);

  activeCartridgeRef.current = activeCartridge;
  activeStageRef.current = activeStage;
  primitiveStateRef.current = primitiveState;
  messagesRef.current = messages;
  keysRef.current = { geminiKey, openaiKey };
  stageNumberRef.current = stageNumber;
  isVoiceMutedRef.current = isVoiceMuted;
  isPlaytestModeRef.current = isPlaytestMode;
  activeProfileIdRef.current = activeProfile.id;
  activeProfileRef.current = activeProfile;
  activeTrackRef.current = activeTrack;
  activePaperCheckpointIdRef.current = activePaperCheckpointId;
  activePaperCheckpointRef.current = activePaperCheckpoint;
  paperReadyRef.current = paperReady;
  moduleSummariesRef.current = moduleSummaries;
  studentContextRef.current = studentContext;
  activeViewRef.current = activeView;
  introBeatIndexRef.current = introBeatIndex;
  isIntroPausedRef.current = isIntroPaused;
  introMessagesRef.current = introMessages;
  activeChapterLabelRef.current = activeChapterLabel;

  // Sync Voice Engine badge with hydrated keys and mute preference
  useEffect(() => {
    serverTtsUnavailableRef.current = false;
    if (isVoiceMuted) {
      setVoiceEngineUsed("Muted (Read-Along)");
    } else if (openaiKey.trim()) {
      setVoiceEngineUsed("OpenAI Expressive");
    } else if (geminiKey.trim()) {
      setVoiceEngineUsed("Gemini Native Audio");
    } else {
      setVoiceEngineUsed("Cloud Voice");
    }
  }, [openaiKey, geminiKey, isVoiceMuted]);

  // Unified Studio Boot: explicit URL deep-links take strict precedence over default auto-resume
  useEffect(() => {
    if (!isHydrated || !catalogIndex || hasCompletedInitialBootRef.current) {
      return;
    }

    let cancelled = false;
    let didRedirect = false;
    const paramTrack = searchParams.get("track");
    const paramModule = searchParams.get("module");
    const paramCheckpoint = searchParams.get("checkpoint");
    const paramStageRaw = searchParams.get("stage");
    const paramStageNum = paramStageRaw ? Number(paramStageRaw) : NaN;
    const validStageNum =
      Number.isInteger(paramStageNum) && paramStageNum >= 1
        ? paramStageNum
        : undefined;
    const paramResume = searchParams.get("resume");
    const paramStandalone = searchParams.get("standalone") === "1";
    const paramPlaytest = searchParams.get("playtest") === "1";
    setIsPlaytestMode(paramPlaytest);
    isPlaytestModeRef.current = paramPlaytest;

    const isModuleAllowedForStudio = (modId: string): boolean =>
      isAdminMode || !inactiveModuleIds.has(modId);
    const findAllowedTrackForStudio = (trackId: string): TrackSpec | undefined =>
      allowedTracks.find((t) => t.manifest.id === trackId);
    const redirectHome = () => {
      didRedirect = true;
      router.replace("/home");
    };

    const runInitialBoot = async () => {
      try {
        // Priority 1: Explicit playtest or standalone module (?module=...&playtest=1 | ?module=...&standalone=1 | ?module=... without ?track=)
        // Strict guard: inactive modules require isAdminMode even when ?playtest=1 is set.
        if (paramModule && (paramPlaytest || paramStandalone || !paramTrack)) {
          if (!isModuleAllowedForStudio(paramModule)) {
            redirectHome();
            return;
          }
          const launched = await launchModuleById(paramModule, null, {
            smartResume: validStageNum === undefined && paramResume === "1",
            stageOverride: validStageNum,
            silent: true,
          });
          if (launched || cancelled) return;
        }

        // Priority 2: Explicit Track + Paper Checkpoint (?track=...&checkpoint=...)
        if (paramTrack && paramCheckpoint) {
          const targetTrack = findAllowedTrackForStudio(paramTrack);
          const cpStep = targetTrack
            ? getResolvedTrackSteps(targetTrack).find(
                (s) => s.type === "paper_checkpoint" && s.id === paramCheckpoint
              )
            : undefined;
          if (!targetTrack || !cpStep) {
            redirectHome();
            return;
          }
          await launchTrackStep(cpStep, targetTrack.manifest.id, {
            silent: true,
          });
          return;
        }

        // Priority 3: Explicit Track + Module (?track=...&module=...)
        if (paramTrack && paramModule) {
          const targetTrack = findAllowedTrackForStudio(paramTrack);
          if (!targetTrack || !isModuleAllowedForStudio(paramModule)) {
            redirectHome();
            return;
          }
          const modStep =
            getResolvedTrackSteps(targetTrack).find(
              (s) => s.type === "module" && s.moduleId === paramModule
            ) ?? ({ type: "module", moduleId: paramModule } as const);
          const launchedInTrack = await launchTrackStep(
            modStep,
            targetTrack.manifest.id,
            {
              smartResume: validStageNum === undefined && paramResume !== "0",
              stageOverride: validStageNum,
              silent: true,
            }
          );
          if (launchedInTrack || cancelled) return;
          redirectHome();
          return;
        }

        // Priority 4: Explicit Track only (?track=...&resume=0|1)
        if (paramTrack) {
          const targetTrack = findAllowedTrackForStudio(paramTrack);
          if (!targetTrack) {
            redirectHome();
            return;
          }
          const steps = getResolvedTrackSteps(targetTrack);
          const resume = getNextUncompletedModuleId(
            targetTrack,
            activeProfile
          );
          const targetStep =
            paramResume === "0" ? steps[0] : (resume.step ?? steps[0]);
          if (targetStep) {
            const launchedTrack = await launchTrackStep(
              targetStep,
              targetTrack.manifest.id,
              {
                smartResume: paramResume !== "0",
                silent: true,
              }
            );
            if (launchedTrack || cancelled) return;
          }
          redirectHome();
          return;
        }

        // Priority 5: Default Boot Auto-Resume (no valid explicit deep-link params)
        const bootTracks = isAdminMode ? tracks : assignedTracks;
        if (bootTracks.length > 0) {
          const defaultTrack = resolveProfileActiveTrack(
            bootTracks,
            activeProfile
          );
          if (defaultTrack) {
            setActiveTrackId(defaultTrack.manifest.id);
            activeTrackRef.current = defaultTrack;

            const bootSteps = getResolvedTrackSteps(defaultTrack);
            const resume = getNextUncompletedModuleId(
              defaultTrack,
              activeProfile
            );
            const targetStep: TrackStepSpec | undefined =
              resume.step ?? bootSteps[0];
            if (targetStep) {
              const launchedDefault = await launchTrackStep(
                targetStep,
                defaultTrack.manifest.id,
                {
                  smartResume: true,
                  profileOverride: activeProfile,
                  skipPersistActiveTrack: true,
                  silent: true,
                }
              );
              if (launchedDefault || cancelled) return;
            }
          }
        }

        if (!isAdminMode) {
          redirectHome();
          return;
        }

        const firstActiveSummary = visibleModuleSummaries[0];
        const initialCartridge =
          (firstActiveSummary
            ? await trackCatalogRepository.getModule(firstActiveSummary.id)
            : null) ??
          resolveModulePriority(
            BUILT_IN_CARTRIDGES[0].manifest.id,
            customCartridges,
            BUILT_IN_CARTRIDGES,
            null,
            { preferPublished: !paramPlaytest }
          ) ??
          BUILT_IN_CARTRIDGES[0];

        setActiveTrackId(null);
        activeTrackRef.current = null;
        if (cancelled) return;

        // Staying on initialCartridge Stage 0/1: land silently until explicit user tap
        activeCartridgeRef.current = initialCartridge;
        setActiveCartridge(initialCartridge);
        const firstStage = initialCartridge.stages[0];
        const freshState = createInitialPrimitiveState(firstStage);
        stageNumberRef.current = firstStage.stageNumber;
        primitiveStateRef.current = freshState;
        setStageNumber(firstStage.stageNumber);
        setPrimitiveState(freshState);

        if (initialCartridge.introLesson?.type === "AI_STORYBOARD") {
          const firstBeat = initialCartridge.introLesson.beats[0];
          activeViewRef.current = "INTRO";
          hasStartedPracticeRef.current = false;
          introBeatIndexRef.current = 0;
          isIntroPausedRef.current = true;
          setActiveView("INTRO");
          setIntroBeatIndex(0);
          setIsIntroPaused(true);
          setIsAutoplayBlocked(true);
          setCurrentSpeech(firstBeat.narration);
          setCoachNote(
            `Concept Lesson · Beat 1 of ${initialCartridge.introLesson.beats.length} · Tap Play Lesson`
          );
        } else if (initialCartridge.introLesson?.type === "HUMAN_VIDEO") {
          activeViewRef.current = "INTRO";
          hasStartedPracticeRef.current = false;
          setActiveView("INTRO");
          enterHumanVideoIntro(initialCartridge);
        } else if (initialCartridge.introLesson?.type === "THEATER_BUNDLE") {
          activeViewRef.current = "INTRO";
          hasStartedPracticeRef.current = false;
          setActiveView("INTRO");
          enterTheaterBundleIntro(initialCartridge);
        } else {
          activeViewRef.current = "STAGE";
          hasStartedPracticeRef.current = true;
          setActiveView("STAGE");
          stageSpeechRef.current = STAGE_COACH_NUDGE;
          stageCoachNoteRef.current = firstStage.playbook.coachNote;
          setCurrentSpeech(STAGE_COACH_NUDGE);
          setCoachNote(firstStage.playbook.coachNote);
        }
      } finally {
        if (!cancelled && !didRedirect) {
          hasCompletedInitialBootRef.current = true;
          setIsStudioReady(true);
        }
      }
    };

    void runInitialBoot();

    return () => {
      cancelled = true;
      if (bootSpeechTimerRef.current) {
        clearTimeout(bootSpeechTimerRef.current);
        bootSpeechTimerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHydrated, catalogIndex]);

  // Sync active lesson coordinates to URL via router.replace (never re-triggers boot)
  useEffect(() => {
    if (!isStudioReady || !hasCompletedInitialBootRef.current) return;

    const nextParams = new URLSearchParams();
    if (isPlaytestMode) {
      nextParams.set("module", activeCartridge.manifest.id);
      nextParams.set("playtest", "1");
    } else if (activeTrackId && activePaperCheckpointId) {
      nextParams.set("track", activeTrackId);
      nextParams.set("checkpoint", activePaperCheckpointId);
    } else if (activeTrackId) {
      nextParams.set("track", activeTrackId);
      nextParams.set("module", activeCartridge.manifest.id);
    } else {
      nextParams.set("module", activeCartridge.manifest.id);
      nextParams.set("standalone", "1");
    }

    const nextQuery = nextParams.toString();
    if (nextQuery !== searchParams.toString()) {
      router.replace(`/studio?${nextQuery}`, { scroll: false });
    }
  }, [
    isStudioReady,
    isPlaytestMode,
    activeTrackId,
    activePaperCheckpointId,
    activeCartridge.manifest.id,
    searchParams,
    router,
  ]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleVisibilityOrHide = () => {
      if (isPlaytestModeRef.current) return;
      if (
        document.visibilityState === "hidden" &&
        activeSessionRef.current &&
        (activePaperCheckpointRef.current !== null ||
          activeViewRef.current === "STAGE")
      ) {
        const deltaSec = Math.round(
          (Date.now() - stageEnteredAtMsRef.current) / 1000
        );
        if (deltaSec > 0) {
          const cp = activePaperCheckpointRef.current;
          const st = activeStageRef.current;
          const updated = recordStageTimeDelta(
            activeSessionRef.current,
            cp
              ? {
                  stageNumber: 1,
                  stageTitle: cp.title,
                  primitive: "PAPER_CHECKPOINT",
                }
              : {
                  stageNumber: st.stageNumber,
                  stageTitle: st.title,
                  primitive: st.primitive,
                },
            deltaSec
          );
          activeSessionRef.current = updated;
          stageEnteredAtMsRef.current = Date.now();
          persistSessionLog(updated);
        }
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityOrHide);
    window.addEventListener("pagehide", handleVisibilityOrHide);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityOrHide);
      window.removeEventListener("pagehide", handleVisibilityOrHide);
    };
  }, [persistSessionLog]);

  const stopAudioPlayback = () => {
    // Advance speech epoch before cancelling so any async speechSynthesis.onend is ignored
    speechEpochRef.current += 1;
    isSpeakingRef.current = false;
    isBrowserSpeechPausedRef.current = false;
    if (audioRef.current) {
      audioRef.current.onplay = null;
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (audioObjectUrlRef.current) {
      URL.revokeObjectURL(audioObjectUrlRef.current);
      audioObjectUrlRef.current = null;
    }
    if (progressAnimRef.current) {
      cancelAnimationFrame(progressAnimRef.current);
      progressAnimRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlayingAudio(false);
  };

  const startAudioProgressLoop = (audio: HTMLAudioElement, epoch: number) => {
    if (progressAnimRef.current) {
      cancelAnimationFrame(progressAnimRef.current);
      progressAnimRef.current = null;
    }
    const tick = () => {
      if (
        epoch !== speechEpochRef.current ||
        audioRef.current !== audio ||
        audio.paused ||
        audio.ended
      ) {
        return;
      }
      if (audio.duration && Number.isFinite(audio.duration)) {
        setAudioProgress(Math.min(1, audio.currentTime / audio.duration));
      }
      progressAnimRef.current = requestAnimationFrame(tick);
    };
    progressAnimRef.current = requestAnimationFrame(tick);
  };

  const startBrowserProgressLoop = (
    epoch: number,
    durationMs: number,
    initialElapsedMs: number
  ) => {
    if (progressAnimRef.current) {
      cancelAnimationFrame(progressAnimRef.current);
      progressAnimRef.current = null;
    }
    browserSpeechDurationMsRef.current = durationMs;
    browserSpeechStartedAtRef.current = performance.now() - initialElapsedMs;
    const tick = () => {
      if (!isSpeakingRef.current || epoch !== speechEpochRef.current) return;
      const elapsed = performance.now() - browserSpeechStartedAtRef.current;
      browserSpeechPausedElapsedRef.current = elapsed;
      const frac = Math.min(1, elapsed / durationMs);
      setAudioProgress(frac);
      if (frac < 1) {
        progressAnimRef.current = requestAnimationFrame(tick);
      }
    };
    progressAnimRef.current = requestAnimationFrame(tick);
  };

  const abortInFlightRequestsAndAudio = () => {
    if (bootSpeechTimerRef.current) {
      clearTimeout(bootSpeechTimerRef.current);
      bootSpeechTimerRef.current = null;
    }
    if (stageTransitionTimerRef.current) {
      clearTimeout(stageTransitionTimerRef.current);
      stageTransitionTimerRef.current = null;
    }
    if (trackAdvanceTimerRef.current) {
      clearTimeout(trackAdvanceTimerRef.current);
      trackAdvanceTimerRef.current = null;
    }
    setAutoAdvanceTarget(null);
    if (introAdvanceTimerRef.current) {
      clearTimeout(introAdvanceTimerRef.current);
      introAdvanceTimerRef.current = null;
    }
    if (tutorAbortRef.current) {
      tutorAbortRef.current.abort();
      tutorAbortRef.current = null;
    }
    if (voiceAbortRef.current) {
      voiceAbortRef.current.abort();
      voiceAbortRef.current = null;
    }
    stopAudioPlayback();
    setIsLoadingTutor(false);
  };

  const handleToggleVoiceMute = () => {
    const nextMuted = toggleVoiceMute();
    isVoiceMutedRef.current = nextMuted;
    if (nextMuted) {
      if (introAdvanceTimerRef.current) {
        clearTimeout(introAdvanceTimerRef.current);
        introAdvanceTimerRef.current = null;
      }
      if (voiceAbortRef.current) {
        voiceAbortRef.current.abort();
        voiceAbortRef.current = null;
      }
      stopAudioPlayback();
      setAudioProgress(1);
      setVoiceEngineUsed("Muted (Read-Along)");
    } else {
      const activeOpenai = keysRef.current.openaiKey.trim();
      const activeGemini = keysRef.current.geminiKey.trim();
      setVoiceEngineUsed(
        activeOpenai
          ? "OpenAI Expressive"
          : activeGemini
            ? "Gemini Native Audio"
            : serverTtsUnavailableRef.current
              ? "Browser Voice"
              : "Cloud Voice"
      );
      if (
        activeViewRef.current === "INTRO" &&
        activeCartridgeRef.current.introLesson &&
        !isIntroPausedRef.current
      ) {
        playIntroBeat(introBeatIndexRef.current);
      }
    }
  };

  interface SpeakTextOptions {
    overrideOpenai?: string;
    overrideGemini?: string;
    playbackRate?: number;
    onEnded?: () => void;
    onAutoplayBlocked?: () => void;
  }

  const cacheAudioEntry = (
    cacheKey: string,
    entry: { blob: Blob; engine: string }
  ) => {
    if (audioCacheRef.current.size >= 50) {
      const oldest = audioCacheRef.current.keys().next().value;
      if (oldest) audioCacheRef.current.delete(oldest);
    }
    audioCacheRef.current.set(cacheKey, entry);
  };

  const prefetchVoiceAudio = async (rawText: string) => {
    if (!rawText || isVoiceMutedRef.current) return;
    const activeOpenai = keysRef.current.openaiKey.trim();
    const activeGemini = keysRef.current.geminiKey.trim();
    if (!activeOpenai && !activeGemini && serverTtsUnavailableRef.current) return;

    const voice = activeCartridgeRef.current.tutorPersona.voice || "coral";
    const keyTier = activeOpenai ? "oai" : activeGemini ? "gem" : "srv";
    const cacheKey = `${keyTier}:${voice}:${rawText}`;
    if (audioCacheRef.current.has(cacheKey)) return;

    try {
      const res = await fetch("/api/voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: rawText,
          openaiKey: activeOpenai,
          geminiKey: activeGemini,
          voice,
        }),
      });
      const contentType = res.headers.get("content-type") || "";
      if (res.ok && contentType.includes("audio")) {
        serverTtsUnavailableRef.current = false;
        const blob = await res.blob();
        const engineHeader =
          res.headers.get("X-Voice-Engine") || "Cloud Voice";
        cacheAudioEntry(cacheKey, { blob, engine: engineHeader });
      } else if (res.ok && contentType.includes("application/json")) {
        const json = (await res.json()) as {
          fallbackToBrowserTTS?: boolean;
          reason?: string;
        };
        if (json.reason === "no_keys" && !activeOpenai && !activeGemini) {
          serverTtsUnavailableRef.current = true;
        }
      }
    } catch {
      // silent background prefetch
    }
  };

  const playAudioBlob = async (
    blob: Blob,
    engineLabel: string,
    rawText: string,
    controller: AbortController,
    hasCloudKey: boolean,
    epoch: number,
    options?: SpeakTextOptions
  ) => {
    setVoiceEngineUsed(engineLabel);
    const url = URL.createObjectURL(blob);
    audioObjectUrlRef.current = url;
    const audio = getSharedAudioElement() ?? new Audio();
    audio.onplay = null;
    audio.onended = null;
    audio.onerror = null;
    audio.pause();
    audio.muted = false;
    audio.src = url;
    const rate = options?.playbackRate ?? 1.0;
    audio.playbackRate = rate;
    (audio as unknown as { preservesPitch?: boolean }).preservesPitch = true;
    audioRef.current = audio;

    audio.onplay = () => {
      startAudioProgressLoop(audio, epoch);
    };
    audio.onended = () => {
      if (audioObjectUrlRef.current === url) {
        URL.revokeObjectURL(url);
        audioObjectUrlRef.current = null;
      }
      if (progressAnimRef.current) {
        cancelAnimationFrame(progressAnimRef.current);
        progressAnimRef.current = null;
      }
      if (
        epoch !== speechEpochRef.current ||
        controller.signal.aborted ||
        isVoiceMutedRef.current
      ) {
        return;
      }
      audioRef.current = null;
      isSpeakingRef.current = false;
      setIsPlayingAudio(false);
      setAudioProgress(1);
      options?.onEnded?.();
    };
    audio.onerror = () => {
      if (audioObjectUrlRef.current === url) {
        URL.revokeObjectURL(url);
        audioObjectUrlRef.current = null;
      }
      if (progressAnimRef.current) {
        cancelAnimationFrame(progressAnimRef.current);
        progressAnimRef.current = null;
      }
      if (
        epoch !== speechEpochRef.current ||
        controller.signal.aborted ||
        isVoiceMutedRef.current
      ) {
        return;
      }
      audioRef.current = null;
      if (hasCloudKey) {
        isSpeakingRef.current = false;
        setIsPlayingAudio(false);
        setAudioProgress(1);
        setVoiceEngineUsed("Cloud TTS Busy (Read-Along)");
      } else {
        fallbackBrowserTTS(rawText, epoch, options);
      }
    };

    try {
      await audio.play();
      startAudioProgressLoop(audio, epoch);
    } catch (err: any) {
      if (audioObjectUrlRef.current === url) {
        URL.revokeObjectURL(url);
        audioObjectUrlRef.current = null;
      }
      audioRef.current = null;
      if (err?.name === "NotAllowedError") {
        isSpeakingRef.current = false;
        setIsPlayingAudio(false);
        setAudioProgress(0);
        options?.onAutoplayBlocked?.();
        return;
      }
      throw err;
    }
  };

  const speakText = async (rawText: string, options?: SpeakTextOptions) => {
    if (!rawText) return;

    stopAudioPlayback();
    if (voiceAbortRef.current) {
      voiceAbortRef.current.abort();
    }

    // Quiet Read-Along Mode when muted
    if (isVoiceMutedRef.current) {
      setAudioProgress(1);
      setIsPlayingAudio(false);
      setVoiceEngineUsed("Muted (Read-Along)");
      return;
    }

    const epoch = (speechEpochRef.current += 1);
    const controller = new AbortController();
    voiceAbortRef.current = controller;

    isSpeakingRef.current = true;
    setIsPlayingAudio(true);
    setAudioProgress(0);

    const activeOpenai = (
      options?.overrideOpenai ?? keysRef.current.openaiKey
    ).trim();
    const activeGemini = (
      options?.overrideGemini ?? keysRef.current.geminiKey
    ).trim();
    const hasClientKey = Boolean(activeOpenai || activeGemini);
    const voice = activeCartridgeRef.current.tutorPersona.voice || "coral";
    const keyTier = activeOpenai ? "oai" : activeGemini ? "gem" : "srv";
    const cacheKey = `${keyTier}:${voice}:${rawText}`;

    // 0. Instant 0ms replay if audio is already cached in memory
    const cached = audioCacheRef.current.get(cacheKey);
    if (cached) {
      try {
        await playAudioBlob(
          cached.blob,
          cached.engine,
          rawText,
          controller,
          true,
          epoch,
          options
        );
        return;
      } catch {
        // fall through to fresh fetch if playback failed
      }
    }

    // 1. Try backend high-fidelity TTS (client keys or server env keys)
    if (hasClientKey || !serverTtsUnavailableRef.current) {
      let allowBrowserFallback = false;
      try {
        const res = await fetch("/api/voice", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            text: rawText,
            openaiKey: activeOpenai,
            geminiKey: activeGemini,
            voice,
          }),
        });

        if (
          epoch !== speechEpochRef.current ||
          controller.signal.aborted ||
          isVoiceMutedRef.current
        ) {
          return;
        }

        if (res.status === 401) {
          redirectToUnlock();
          return;
        }
        if (res.status === 429) {
          isSpeakingRef.current = false;
          setIsPlayingAudio(false);
          setAudioProgress(1);
          setVoiceEngineUsed("Voice Cooldown (Read-Along)");
          return;
        }
        if (res.ok) {
          const contentType = res.headers.get("content-type") || "";
          const engineHeader =
            res.headers.get("X-Voice-Engine") || "Cloud Voice";
          if (contentType.includes("audio")) {
            serverTtsUnavailableRef.current = false;
            const blob = await res.blob();
            if (
              epoch !== speechEpochRef.current ||
              controller.signal.aborted ||
              isVoiceMutedRef.current
            ) {
              return;
            }

            cacheAudioEntry(cacheKey, { blob, engine: engineHeader });

            await playAudioBlob(
              blob,
              engineHeader,
              rawText,
              controller,
              true,
              epoch,
              options
            );
            return;
          }

          if (contentType.includes("application/json")) {
            const json = (await res.json()) as {
              fallbackToBrowserTTS?: boolean;
              reason?: string;
            };
            if (json.fallbackToBrowserTTS && json.reason === "no_keys") {
              if (!hasClientKey) {
                serverTtsUnavailableRef.current = true;
              }
              allowBrowserFallback = true;
            }
          }
        }
      } catch (e: any) {
        if (e?.name === "AbortError") return;
        console.warn("Cloud TTS unavailable:", e);
        if (!hasClientKey) {
          allowBrowserFallback = true;
        }
      }

      if (!allowBrowserFallback) {
        // Guard: when a cloud key is configured (client or server), never startle the student with robotic OS speech
        if (
          epoch === speechEpochRef.current &&
          !controller.signal.aborted &&
          !isVoiceMutedRef.current
        ) {
          isSpeakingRef.current = false;
          setIsPlayingAudio(false);
          setAudioProgress(1);
          setVoiceEngineUsed("Cloud TTS Busy (Read-Along)");
          options?.onAutoplayBlocked?.();
        }
        return;
      }
    }

    if (
      epoch === speechEpochRef.current &&
      !controller.signal.aborted &&
      !isVoiceMutedRef.current
    ) {
      fallbackBrowserTTS(rawText, epoch, options);
    }
  };

  const fallbackBrowserTTS = (
    text: string,
    epoch: number,
    options?: SpeakTextOptions
  ) => {
    if (
      typeof window === "undefined" ||
      !("speechSynthesis" in window) ||
      isVoiceMutedRef.current ||
      epoch !== speechEpochRef.current
    ) {
      isSpeakingRef.current = false;
      setIsPlayingAudio(false);
      setAudioProgress(1);
      return;
    }

    setVoiceEngineUsed("Browser Voice");
    const clean = normalizeMathForSpeech(text);
    const utterance = new SpeechSynthesisUtterance(clean);
    const rate = options?.playbackRate ?? 1.0;
    utterance.rate = Math.max(0.7, Math.min(1.2, 0.96 * rate));
    utterance.pitch = 1.02;

    const voices = window.speechSynthesis.getVoices();
    const preferredOrder = [
      "Samantha (Enhanced)",
      "Ava (Enhanced)",
      "Allison (Enhanced)",
      "Google US English",
      "Microsoft Aria",
      "Samantha",
      "Victoria",
      "Karen",
      "Natural",
    ];
    let friendlyVoice: SpeechSynthesisVoice | undefined;
    for (const nameHint of preferredOrder) {
      friendlyVoice = voices.find(
        (v) => v.lang.startsWith("en") && v.name.includes(nameHint)
      );
      if (friendlyVoice) break;
    }
    if (!friendlyVoice) {
      friendlyVoice = voices.find((v) => v.lang.startsWith("en"));
    }
    if (friendlyVoice) utterance.voice = friendlyVoice;

    const approxDurationMs = Math.max(
      1600,
      Math.round((clean.split(/\s+/).length * 360) / rate)
    );
    browserSpeechPausedElapsedRef.current = 0;
    startBrowserProgressLoop(epoch, approxDurationMs, 0);

    utterance.onend = () => {
      if (epoch !== speechEpochRef.current) return;
      isBrowserSpeechPausedRef.current = false;
      isSpeakingRef.current = false;
      setIsPlayingAudio(false);
      setAudioProgress(1);
      if (!isVoiceMutedRef.current) {
        options?.onEnded?.();
      }
    };
    utterance.onerror = () => {
      if (epoch !== speechEpochRef.current) return;
      isBrowserSpeechPausedRef.current = false;
      isSpeakingRef.current = false;
      setIsPlayingAudio(false);
      setAudioProgress(1);
    };
    window.speechSynthesis.speak(utterance);
  };

  // Push-to-Talk Mic with Live Interim Speech Display & iPad Error Recovery
  const handleToggleMic = () => {
    if (typeof window === "undefined") return;
    unlockSharedAudio();
    setMicFeedback(null);

    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setMicFeedback(
        "Voice mic isn't supported in this browser — tap 'Type instead' below!"
      );
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    try {
      pauseActiveIntroPlayback();
      abortInFlightRequestsAndAudio();

      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang =
        activeCartridgeRef.current.tutorPersona.language || "en-US";

      recognition.onstart = () => {
        setIsListening(true);
        setInterimText("");
        setMicFeedback(null);
      };

      recognition.onresult = (event: any) => {
        let transcript = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setInterimText(transcript);

        if (event.results[0].isFinal) {
          setIsListening(false);
          setInterimText("");
          handleImmediateStudentInput(transcript);
        }
      };

      recognition.onerror = (event: any) => {
        setIsListening(false);
        setInterimText("");
        const errCode = event?.error;
        if (errCode === "aborted") return;
        if (errCode === "not-allowed" || errCode === "service-not-allowed") {
          setMicFeedback(
            "Mic access is off — tap 'Type instead' or allow Microphone in Safari settings."
          );
        } else if (errCode === "no-speech") {
          setMicFeedback(
            "Didn't catch that — tap the mic again and speak clearly, or type below!"
          );
        } else {
          setMicFeedback(
            "Mic had a quick hiccup — tap again or type your answer below!"
          );
        }
      };
      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      setMicFeedback("Couldn't start mic — tap 'Type instead' below!");
    }
  };

  const stageToMeta = (st: StageSpec): StageMetaInput => ({
    stageNumber: st.stageNumber,
    stageTitle: st.title,
    primitive: st.primitive,
  });

  const ensureActiveSessionEntry = (options?: {
    forceNew?: boolean;
    cartridgeOverride?: TutorCartridge;
    paperCheckpointOverride?: PaperCheckpointStep;
    profileOverride?: ChildProfile;
    trackOverride?: TrackSpec | null;
  }): SessionLogEntry => {
    const profile = options?.profileOverride ?? activeProfileRef.current;
    const cp = options?.paperCheckpointOverride ?? activePaperCheckpointRef.current;
    const cartridge = options?.cartridgeOverride ?? activeCartridgeRef.current;
    const track =
      options?.trackOverride !== undefined
        ? options.trackOverride
        : activeTrackRef.current;
    const targetModuleId = cp ? cp.id : cartridge.manifest.id;
    const targetModuleTitle = cp ? cp.title : cartridge.manifest.title;
    const targetStepKind = cp ? "paper-checkpoint" : "module";
    const existing = activeSessionRef.current;
    if (
      !options?.forceNew &&
      existing &&
      existing.profileId === profile.id &&
      existing.moduleId === targetModuleId &&
      existing.stepKind === targetStepKind
    ) {
      return existing;
    }

    const created = createSessionLogEntry({
      profileId: profile.id,
      profileName: profile.name,
      trackId: track?.manifest.id,
      trackTitle: track?.manifest.title,
      moduleId: targetModuleId,
      moduleTitle: targetModuleTitle,
      stepKind: targetStepKind,
    });
    activeSessionRef.current = created;
    stageEnteredAtMsRef.current = Date.now();
    if (!isPlaytestModeRef.current) {
      persistSessionLog(created);
    }
    return created;
  };

  const mutateActiveSession = (
    updater: (session: SessionLogEntry) => SessionLogEntry
  ) => {
    if (isPlaytestModeRef.current) return;
    const base = ensureActiveSessionEntry();
    const next = updater(base);
    activeSessionRef.current = next;
    persistSessionLog(next);
  };

  const flushActiveStageElapsedTime = () => {
    if (isPlaytestModeRef.current) return;
    const currentSession = activeSessionRef.current;
    const cp = activePaperCheckpointRef.current;
    if (!currentSession || (!cp && activeViewRef.current !== "STAGE")) {
      stageEnteredAtMsRef.current = Date.now();
      return;
    }
    const deltaSec = Math.round(
      (Date.now() - stageEnteredAtMsRef.current) / 1000
    );
    stageEnteredAtMsRef.current = Date.now();
    if (deltaSec <= 0) return;
    const meta: StageMetaInput = cp
      ? {
          stageNumber: 1,
          stageTitle: cp.title,
          primitive: "PAPER_CHECKPOINT",
        }
      : stageToMeta(activeStageRef.current);
    const updated = recordStageTimeDelta(currentSession, meta, deltaSec);
    activeSessionRef.current = updated;
    persistSessionLog(updated);
  };

  const flushStageElapsedRef = useRef(flushActiveStageElapsedTime);
  flushStageElapsedRef.current = flushActiveStageElapsedTime;
  const abortOnUnmountRef = useRef(abortInFlightRequestsAndAudio);
  abortOnUnmountRef.current = abortInFlightRequestsAndAudio;

  useEffect(() => {
    return () => {
      flushStageElapsedRef.current();
      abortOnUnmountRef.current();
      try {
        recognitionRef.current?.stop?.();
      } catch {
        // ignore
      }
    };
  }, []);

  const scheduleTrackAutoAdvance = (
    currentTrack: TrackSpec,
    completedStepKey: string,
    updatedActiveProfile?: ChildProfile
  ) => {
    const nextInfo = getNextUncompletedModuleId(
      currentTrack,
      updatedActiveProfile
    );
    if (nextInfo.isComplete || !nextInfo.step) return;
    const nextKey =
      nextInfo.step.type === "paper_checkpoint"
        ? nextInfo.step.id
        : nextInfo.step.moduleId;
    if (nextKey === completedStepKey) return;

    const steps = getResolvedTrackSteps(currentTrack);
    const completedIdx = steps.findIndex((s) =>
      s.type === "paper_checkpoint"
        ? s.id === completedStepKey
        : s.moduleId === completedStepKey
    );
    const completedStepNum = Math.max(1, completedIdx + 1);
    const nextSummary =
      nextInfo.step.type === "module"
        ? moduleSummariesRef.current.find((m) => m.id === nextKey)
        : null;
    const target = {
      trackId: currentTrack.manifest.id,
      trackTitle: currentTrack.manifest.title,
      completedStepNum,
      nextStepNum: nextInfo.stepIndex + 1,
      step: nextInfo.step,
      moduleId: nextKey,
      title:
        nextInfo.step.type === "paper_checkpoint"
          ? nextInfo.step.title
          : nextSummary?.title || nextKey,
      icon:
        nextInfo.step.type === "paper_checkpoint"
          ? nextInfo.step.icon || "✏️"
          : nextSummary?.icon || "🧩",
    };
    setAutoAdvanceTarget(target);
    if (trackAdvanceTimerRef.current) {
      clearTimeout(trackAdvanceTimerRef.current);
    }
    trackAdvanceTimerRef.current = setTimeout(() => {
      trackAdvanceTimerRef.current = null;
      setAutoAdvanceTarget(null);
      void launchTrackStep(target.step, target.trackId, {
        smartResume: true,
        profileOverride: updatedActiveProfile,
      });
    }, 3200);
  };

  // Applies a validated VisualAction or stage change onto PrimitiveBoardState
  const applyTutorOutcome = (
    data: TutorTurnResponse,
    options?: { chainNextStagePrompt?: boolean }
  ) => {
    const cartridge = activeCartridgeRef.current;
    const currentStage = activeStageRef.current;
    const currentBoard = primitiveStateRef.current;
    const latestReferee = evaluateReferee(currentStage, currentBoard);

    // Client-side Two-Key Hard Stage Gate
    const canAdvance =
      !latestReferee.requiresBoardGoal || latestReferee.boardGoalReached;
    let targetStageNumber = data.stage ?? currentStage.stageNumber;
    let action: VisualActionType = data.visualAction ?? "NONE";
    let shouldCelebrate = Boolean(data.celebrate);

    if (
      !canAdvance &&
      (action === "ADVANCE_STAGE" ||
        targetStageNumber > currentStage.stageNumber)
    ) {
      targetStageNumber = currentStage.stageNumber;
      action = "NONE";
      shouldCelebrate = false;
    }

    const lastStageNum =
      cartridge.stages[cartridge.stages.length - 1]?.stageNumber ??
      currentStage.stageNumber;
    const isFinalStageMastered =
      currentStage.stageNumber === lastStageNum &&
      (shouldCelebrate || action === "FIX_MATH_BOT_WHITEBOARD");

    if (targetStageNumber !== currentStage.stageNumber) {
      flushActiveStageElapsedTime();
      mutateActiveSession((s) =>
        markSessionStageOutcome(s, stageToMeta(currentStage), {
          completed: true,
        })
      );

      if (!isPlaytestModeRef.current) {
        const updatedProfiles = recordStageProgress(
          activeProfileIdRef.current,
          cartridge,
          currentStage.stageNumber,
          false,
          moduleHadThreeStrikesRef.current
        );
        setProfilesState(updatedProfiles);
      }

      const nextStageObj =
        cartridge.stages.find((s) => s.stageNumber === targetStageNumber) ||
        currentStage;
      mutateActiveSession(
        (s) => ensureStageDiagnostic(s, stageToMeta(nextStageObj)).session
      );
      stageEnteredAtMsRef.current = Date.now();
      const freshNextState = createInitialPrimitiveState(nextStageObj);
      stageNumberRef.current = nextStageObj.stageNumber;
      primitiveStateRef.current = freshNextState;
      boardSolvedTriggeredRef.current = false;
      consecutiveErrorsRef.current = 0;
      stageAttemptsRef.current = 0;
      key2MissCountRef.current = 0;
      fluencyRepIndexRef.current = 0;
      pendingActionsRef.current = [];
      setHasCheckedBoard(false);
      setTriedOptionIds([]);
      setFluencyRepIndex(0);
      setActiveVideoPeekSec(undefined);
      setIsVideoPeekOpen(false);
      setStageNumber(nextStageObj.stageNumber);
      setPrimitiveState(freshNextState);

      // When advancing deterministically (e.g. Key 2 MULTIPLE_CHOICE / SHORT_INPUT),
      // play the celebration beat briefly and then transition cleanly into the
      // new stage's initialSpeech and coachNote.
      if (options?.chainNextStagePrompt) {
        const delayMs = isVoiceMutedRef.current ? 1100 : 2400;
        stageTransitionTimerRef.current = setTimeout(() => {
          stageTransitionTimerRef.current = null;
          if (
            activeCartridgeRef.current.manifest.id !== cartridge.manifest.id ||
            stageNumberRef.current !== nextStageObj.stageNumber
          ) {
            return;
          }
          const nextSpeech = STAGE_COACH_NUDGE;
          const nextNote = nextStageObj.playbook.coachNote;
          stageSpeechRef.current = nextSpeech;
          stageCoachNoteRef.current = nextNote;
          setCurrentSpeech(nextSpeech);
          setCoachNote(nextNote);
          const nextMsgs = [
            ...messagesRef.current,
            { role: "assistant" as const, content: nextSpeech },
          ];
          messagesRef.current = nextMsgs;
          setMessages(nextMsgs);
          speakText(nextSpeech);
        }, delayMs);
      }
    } else {
      if (isFinalStageMastered) {
        flushActiveStageElapsedTime();
        mutateActiveSession((s) => {
          const withStage = markSessionStageOutcome(
            s,
            stageToMeta(currentStage),
            { completed: true }
          );
          return markSessionCompleted(withStage, {
            completed: true,
            cleanCompletion: !moduleHadThreeStrikesRef.current,
          });
        });

        setJustCompletedModule(true);
        if (!isPlaytestModeRef.current) {
          const updatedProfiles = recordStageProgress(
            activeProfileIdRef.current,
            cartridge,
            currentStage.stageNumber,
            true,
            moduleHadThreeStrikesRef.current
          );
          setProfilesState(updatedProfiles);
          const updatedActiveProfile =
            updatedProfiles.find((p) => p.id === activeProfileIdRef.current) ||
            updatedProfiles[0];
          if (updatedActiveProfile) {
            activeProfileRef.current = updatedActiveProfile;
          }

          const currentTrack = activeTrackRef.current;
          if (currentTrack) {
            scheduleTrackAutoAdvance(
              currentTrack,
              cartridge.manifest.id,
              updatedActiveProfile
            );
          }
        }
      }
      if (action !== "NONE") {
        setPrimitiveState((prev) => {
          const next = applyVisualActionToBoard(prev, action);
          primitiveStateRef.current = next;
          return next;
        });
      }
    }

    if (shouldCelebrate) {
      try {
        confetti({
          particleCount: 90,
          spread: 80,
          origin: { y: 0.65 },
          colors: ["#6366F1", "#F59E0B", "#10B981", "#EC4899", "#3B82F6"],
        });
      } catch {
        // ignore
      }
    }
  };

  const completeActivePaperCheckpoint = (
    step: PaperCheckpointStep,
    speech: string,
    coachNoteLabel: string
  ) => {
    const currentTrack = activeTrackRef.current;
    if (!currentTrack) return;

    flushActiveStageElapsedTime();
    const cpMeta: StageMetaInput = {
      stageNumber: 1,
      stageTitle: step.title,
      primitive: "PAPER_CHECKPOINT",
    };
    mutateActiveSession((s) => {
      const withStage = markSessionStageOutcome(s, cpMeta, { completed: true });
      return markSessionCompleted(withStage, {
        completed: true,
        cleanCompletion: !moduleHadThreeStrikesRef.current,
      });
    });

    setJustCompletedModule(true);
    let updatedActiveProfile = activeProfileRef.current;
    if (!isPlaytestModeRef.current) {
      const updatedProfiles = recordPaperCheckpointCompletion(
        activeProfileIdRef.current,
        currentTrack.manifest.id,
        step.id,
        !moduleHadThreeStrikesRef.current
      );
      setProfilesState(updatedProfiles);
      const found =
        updatedProfiles.find((p) => p.id === activeProfileIdRef.current) ||
        updatedProfiles[0];
      if (found) {
        activeProfileRef.current = found;
        updatedActiveProfile = found;
      }
    }

    setCurrentSpeech(speech);
    setCoachNote(coachNoteLabel);
    try {
      confetti({
        particleCount: 90,
        spread: 80,
        origin: { y: 0.65 },
        colors: ["#6366F1", "#F59E0B", "#10B981", "#EC4899", "#3B82F6"],
      });
    } catch {
      // ignore
    }

    scheduleTrackAutoAdvance(currentTrack, step.id, updatedActiveProfile);
  };

  const handleMarkPaperReady = () => {
    unlockSharedAudio();
    const step = activePaperCheckpointRef.current;
    if (!step) return;
    abortInFlightRequestsAndAudio();
    paperReadyRef.current = true;
    setPaperReady(true);
    setTriedOptionIds([]);
    key2MissCountRef.current = 0;

    const cpMeta: StageMetaInput = {
      stageNumber: 1,
      stageTitle: step.title,
      primitive: "PAPER_CHECKPOINT",
    };
    mutateActiveSession((s) => {
      let next = recordSessionStageCheck(s, cpMeta, { passed: true });
      next = appendSessionTurn(next, {
        role: "student",
        view: "STAGE",
        stageNumber: 1,
        content: "[I Finished My Paper Work]",
        source: "check-action",
      });
      return appendSessionTurn(next, {
        role: "tutor",
        view: "STAGE",
        stageNumber: 1,
        content: step.debriefPrompt,
        source: "deterministic",
        coachNote: step.coachNote || "Paper Debrief",
        providerUsed: "0ms Paper Checkpoint",
      });
    });

    paperCheckpointMessagesRef.current = [
      ...paperCheckpointMessagesRef.current,
      { role: "assistant", content: step.debriefPrompt },
    ];
    setCurrentSpeech(step.debriefPrompt);
    setCoachNote(step.coachNote || "Paper Debrief");
    setProviderUsed("Paper Checkpoint Ready");
    speakText(step.debriefPrompt);
  };

  const redirectToUnlock = () => {
    if (typeof window === "undefined") return;
    const nextPath = `${window.location.pathname}${window.location.search}`;
    router.replace(`/unlock?next=${encodeURIComponent(nextPath)}`);
  };

  const handleNonOkTutorResponse = (res: Response) => {
    if (res.status === 401) {
      redirectToUnlock();
      return;
    }
    if (res.status === 429) {
      setCurrentSpeech(
        "Whoa, we're moving super fast! Take a quick breath and try again in a few seconds."
      );
      setCoachNote("Quick Cooldown");
      setProviderUsed("Rate Limit Cooldown");
    }
  };

  const sendPaperCheckpointTurn = async (inputText: string) => {
    const step = activePaperCheckpointRef.current;
    const track = activeTrackRef.current;
    if (!step || !track) return;

    abortInFlightRequestsAndAudio();
    const controller = new AbortController();
    tutorAbortRef.current = controller;
    const { geminiKey: gKey, openaiKey: oKey } = keysRef.current;

    const nextMsgs = [
      ...paperCheckpointMessagesRef.current,
      { role: "user" as const, content: inputText },
    ];
    paperCheckpointMessagesRef.current = nextMsgs;
    setIsLoadingTutor(true);

    mutateActiveSession((s) =>
      appendSessionTurn(s, {
        role: "student",
        view: "STAGE",
        stageNumber: 1,
        content: inputText,
      })
    );

    try {
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          messages: nextMsgs,
          paperCheckpointContext: {
            trackTitle: track.manifest.title,
            step,
            paperReady: paperReadyRef.current,
          },
          attemptCount: stageAttemptsRef.current,
          studentContext: studentContextRef.current,
          geminiKey: gKey,
          openaiKey: oKey,
          provider: gKey ? "gemini" : oKey ? "openai" : "gemini",
        }),
      });

      if (controller.signal.aborted) return;

      if (res.ok) {
        const data: TutorTurnResponse & { usedProvider?: string } =
          await res.json();
        if (controller.signal.aborted) return;

        stageAttemptsRef.current += 1;
        setCurrentSpeech(data.speech);
        setCoachNote(data.coachNote);
        if (data.usedProvider) setProviderUsed(data.usedProvider);

        paperCheckpointMessagesRef.current = [
          ...nextMsgs,
          { role: "assistant", content: data.speech },
        ];
        mutateActiveSession((s) =>
          appendSessionTurn(s, {
            role: "tutor",
            view: "STAGE",
            stageNumber: 1,
            content: data.speech,
            source: "llm",
            coachNote: data.coachNote,
            providerUsed: data.usedProvider,
          })
        );

        speakText(data.speech);
        if (
          paperReadyRef.current &&
          (data.celebrate || data.visualAction === "ADVANCE_STAGE")
        ) {
          completeActivePaperCheckpoint(
            step,
            data.speech,
            data.coachNote || "Paper Checkpoint Mastered!"
          );
        }
      } else {
        handleNonOkTutorResponse(res);
      }
    } catch (err: any) {
      if (err?.name !== "AbortError") {
        console.error(err);
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsLoadingTutor(false);
      }
    }
  };

  const sendTutorTurn = async (
    inputText: string,
    circuitBreakerEvent: CircuitBreakerEvent = "NONE"
  ) => {
    abortInFlightRequestsAndAudio();

    const controller = new AbortController();
    tutorAbortRef.current = controller;

    const cartridge = activeCartridgeRef.current;
    const currentStage = activeStageRef.current;
    const currentBoard = primitiveStateRef.current;
    const { geminiKey: gKey, openaiKey: oKey } = keysRef.current;

    const newMessages = [
      ...messagesRef.current,
      { role: "user" as const, content: inputText },
    ];
    messagesRef.current = newMessages;
    setMessages(newMessages);
    setIsLoadingTutor(true);

    mutateActiveSession((s) =>
      appendSessionTurn(s, {
        role: "student",
        view: "STAGE",
        stageNumber: currentStage.stageNumber,
        content: inputText,
        source: circuitBreakerEvent === "NONE" ? undefined : "check-action",
        circuitBreakerEvent,
      })
    );

    try {
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          messages: newMessages,
          cartridge,
          stageNumber: currentStage.stageNumber,
          primitiveState: currentBoard,
          circuitBreakerEvent,
          consecutiveErrors: consecutiveErrorsRef.current,
          attemptCount: stageAttemptsRef.current,
          studentContext: studentContextRef.current,
          geminiKey: gKey,
          openaiKey: oKey,
          provider: gKey ? "gemini" : oKey ? "openai" : "gemini",
        }),
      });

      if (controller.signal.aborted) return;

      if (res.ok) {
        const data: TutorTurnResponse & { usedProvider?: string } =
          await res.json();
        if (controller.signal.aborted) return;

        stageAttemptsRef.current += 1;
        setCurrentSpeech(data.speech);
        setCoachNote(data.coachNote);
        if (data.usedProvider) setProviderUsed(data.usedProvider);

        mutateActiveSession((s) =>
          appendSessionTurn(s, {
            role: "tutor",
            view: "STAGE",
            stageNumber: currentStage.stageNumber,
            content: data.speech,
            source: "llm",
            circuitBreakerEvent,
            coachNote: data.coachNote,
            providerUsed: data.usedProvider,
          })
        );

        setMessages((prev) => {
          const updated = [
            ...prev,
            { role: "assistant" as const, content: data.speech },
          ];
          messagesRef.current = updated;
          return updated;
        });

        speakText(data.speech);
        applyTutorOutcome(data);
      } else {
        handleNonOkTutorResponse(res);
      }
    } catch (err: any) {
      if (err?.name !== "AbortError") {
        console.error(err);
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsLoadingTutor(false);
      }
    }
  };

  /**
   * Strict Quiet Manipulation Mode:
   * Routine piece movements never interrupt the student or spoil the board.
   * Actions are logged silently until she clicks Check My Work, Help / Hint, or talks.
   */
  const queueScreenAction = (summary: string) => {
    pendingActionsRef.current.push(summary);
    setHasCheckedBoard(false);
    boardSolvedTriggeredRef.current = false;
  };

  const maybeSetVideoPeek = (peekSec?: number) => {
    const introType = activeCartridgeRef.current.introLesson?.type;
    if (
      (introType === "HUMAN_VIDEO" || introType === "THEATER_BUNDLE") &&
      peekSec !== undefined
    ) {
      setActiveVideoPeekSec(peekSec);
    }
  };

  /**
   * Shared Strike & 3-Strike Scaffold handler used by both Key 1 (Check My Work)
   * and deterministic Key 2 attempts (MULTIPLE_CHOICE / SHORT_INPUT) so
   * 3-Strike Scaffolds and Living Profile deficits work identically in 0-LLM mode.
   */
  const recordStrikeAndCheckThreeStrikes = (currentStage: StageSpec): boolean => {
    consecutiveErrorsRef.current += 1;
    if (consecutiveErrorsRef.current >= 3) {
      moduleHadThreeStrikesRef.current = true;
      if (!isPlaytestModeRef.current) {
        const updatedProfiles = recordThreeStrikeDeficit(
          activeProfileIdRef.current,
          activeCartridgeRef.current,
          currentStage
        );
        setProfilesState(updatedProfiles);
      }
      maybeSetVideoPeek(
        currentStage.playbook.trapCards[0]?.videoPeekSec ??
          currentStage.playbook.videoPeekSec
      );

      const scaffold = currentStage.referee.strikeScaffoldAction;
      if (scaffold !== "NONE") {
        setPrimitiveState((prev) => {
          const next = applyVisualActionToBoard(prev, scaffold);
          primitiveStateRef.current = next;
          return next;
        });
      }
      return true;
    }
    return false;
  };

  /**
   * Delivers a 0ms deterministic tutor turn locally (used for Key 2 MULTIPLE_CHOICE,
   * SHORT_INPUT, and deterministic BOARD_SOLVED prompts).
   */
  const deliverDeterministicTurn = (
    outcome: TutorTurnResponse,
    userTranscript?: string,
    logMeta?: { trapId?: string; circuitBreakerEvent?: CircuitBreakerEvent }
  ) => {
    abortInFlightRequestsAndAudio();
    const currentStage = activeStageRef.current;
    const updatedMessages = [...messagesRef.current];
    if (userTranscript) {
      updatedMessages.push({ role: "user", content: userTranscript });
    }
    updatedMessages.push({ role: "assistant", content: outcome.speech });
    messagesRef.current = updatedMessages;
    setMessages(updatedMessages);

    mutateActiveSession((s) => {
      let next = s;
      if (userTranscript) {
        next = appendSessionTurn(next, {
          role: "student",
          view: "STAGE",
          stageNumber: currentStage.stageNumber,
          content: userTranscript,
          source: "check-action",
          circuitBreakerEvent: logMeta?.circuitBreakerEvent,
          trapId: logMeta?.trapId,
        });
      }
      return appendSessionTurn(next, {
        role: "tutor",
        view: "STAGE",
        stageNumber: currentStage.stageNumber,
        content: outcome.speech,
        source: "deterministic",
        circuitBreakerEvent: logMeta?.circuitBreakerEvent,
        coachNote: outcome.coachNote,
        providerUsed: "0ms Deterministic Referee",
        trapId: logMeta?.trapId,
      });
    });

    stageAttemptsRef.current += 1;
    setCurrentSpeech(outcome.speech);
    setCoachNote(outcome.coachNote);
    setProviderUsed("0ms Deterministic Referee");

    speakText(outcome.speech);
    applyTutorOutcome(outcome, { chainNextStagePrompt: true });
  };

  /**
   * Explicit "Check My Work" Circuit Breaker:
   * Evaluates board state in 0ms, reveals the referee badge, increments the
   * 3-Strike counter if incomplete/misconception, and triggers the AI tutor.
   */
  const handleCheckMyBoard = () => {
    unlockSharedAudio();
    setMicFeedback(null);
    setHasCheckedBoard(true);
    const currentStage = activeStageRef.current;
    const currentBoard = primitiveStateRef.current;
    const latestReferee = evaluateReferee(currentStage, currentBoard);
    const queuedActions = pendingActionsRef.current.splice(0);
    const boardSummary = serializeStageStateForAI(currentStage, currentBoard);

    const isSolved =
      (!latestReferee.requiresBoardGoal || latestReferee.boardGoalReached) &&
      !latestReferee.activeMisconception;

    let breakerEvent: CircuitBreakerEvent = "EXPLICIT_CHECK";

    if (isSolved) {
      consecutiveErrorsRef.current = 0;
      if (!boardSolvedTriggeredRef.current && latestReferee.requiresBoardGoal) {
        boardSolvedTriggeredRef.current = true;
        breakerEvent = "BOARD_SOLVED";
      }

      mutateActiveSession((s) =>
        recordSessionStageCheck(s, stageToMeta(currentStage), {
          passed: true,
        })
      );

      const fluencyReps = currentStage.playbook.fluencyReps ?? [];
      if (
        fluencyReps.length > 0 &&
        fluencyRepIndexRef.current < fluencyReps.length
      ) {
        const rep = fluencyReps[fluencyRepIndexRef.current];
        const checkSummary =
          queuedActions.length > 0
            ? `[Check My Board — Recent actions: ${queuedActions.join(" -> ")}]`
            : undefined;
        deliverDeterministicTurn(
          {
            speech: rep.prompt,
            stage: currentStage.stageNumber,
            visualAction: latestReferee.bonusNudge
              ? "NONE"
              : currentStage.playbook.onBoardSolvedVisualAction,
            coachNote: `Quick Check ${fluencyRepIndexRef.current + 1} of ${fluencyReps.length}`,
          },
          checkSummary,
          { circuitBreakerEvent: breakerEvent }
        );
        return;
      }

      // When Key 2 uses MULTIPLE_CHOICE or SHORT_INPUT, display/speak the authored
      // onBoardSolvedSpeech deterministically so the question matches the UI controls.
      if (currentStage.playbook.masteryCheck.type !== "OPEN_SOCRATIC") {
        const promptSpeech =
          latestReferee.bonusNudge?.speech ??
          currentStage.playbook.onBoardSolvedSpeech;
        const promptNote =
          latestReferee.bonusNudge?.coachNote ??
          currentStage.playbook.onBoardSolvedCoachNote ??
          currentStage.playbook.coachNote;
        const promptAction = latestReferee.bonusNudge
          ? "NONE"
          : currentStage.playbook.onBoardSolvedVisualAction;

        const checkSummary =
          queuedActions.length > 0
            ? `[Check My Board — Recent actions: ${queuedActions.join(" -> ")}]`
            : undefined;

        deliverDeterministicTurn(
          {
            speech: promptSpeech,
            stage: currentStage.stageNumber,
            visualAction: promptAction,
            coachNote: promptNote,
          },
          checkSummary,
          { circuitBreakerEvent: breakerEvent }
        );
        return;
      }
    } else {
      if (latestReferee.activeMisconception) {
        const matchingTrap = currentStage.playbook.trapCards.find(
          (t) => t.id === latestReferee.activeMisconception?.id
        );
        maybeSetVideoPeek(
          matchingTrap?.videoPeekSec ?? currentStage.playbook.videoPeekSec
        );
      }
      const hitThreeStrikes = recordStrikeAndCheckThreeStrikes(currentStage);
      if (hitThreeStrikes) {
        breakerEvent = "THREE_STRIKES";
      }
      mutateActiveSession((s) =>
        recordSessionStageCheck(s, stageToMeta(currentStage), {
          passed: false,
          hitThreeStrikes,
          trapId: latestReferee.activeMisconception?.id,
        })
      );
    }

    const actionContext =
      queuedActions.length > 0
        ? `[Check My Board — Recent actions: ${queuedActions.join(" -> ")}]`
        : `[Check My Board — Current board:\n${boardSummary}]`;

    sendTutorTurn(actionContext, breakerEvent);
  };

  /**
   * Explicit "Help / Hint" button:
   * Requests a gentle Socratic clue from the active Playbook without grading
   * the board or adding a wrong-check strike.
   */
  const handleRequestHelp = () => {
    unlockSharedAudio();
    setMicFeedback(null);
    const cp = activePaperCheckpointRef.current;
    if (cp) {
      mutateActiveSession((s) =>
        recordSessionStageCheck(
          s,
          {
            stageNumber: 1,
            stageTitle: cp.title,
            primitive: "PAPER_CHECKPOINT",
          },
          { isHelp: true }
        )
      );
      void sendPaperCheckpointTurn(
        `[Help / Hint requested — Give one brief Socratic clue for this paper checkpoint without giving away the answer.]`
      );
      return;
    }

    const currentStage = activeStageRef.current;
    maybeSetVideoPeek(currentStage.playbook.videoPeekSec);
    mutateActiveSession((s) =>
      recordSessionStageCheck(s, stageToMeta(currentStage), { isHelp: true })
    );
    const currentBoard = primitiveStateRef.current;
    const queuedActions = pendingActionsRef.current.splice(0);
    const boardSummary = serializeStageStateForAI(currentStage, currentBoard);

    const helpContext =
      queuedActions.length > 0
        ? `[Help / Hint requested — Recent actions: ${queuedActions.join(
          " -> "
        )}]\nCurrent board:\n${boardSummary}`
        : `[Help / Hint requested — Give one brief Socratic clue based on the current board without advancing the stage]\n${boardSummary}`;

    sendTutorTurn(helpContext, "NONE");
  };

  const applyKey2DeterministicOutcome = (
    currentStage: StageSpec,
    outcome: ReturnType<typeof evaluateKey2Deterministic>,
    transcript: string
  ) => {
    const cartridge = activeCartridgeRef.current;
    const totalStages = cartridge.stages.length;
    const nextStage = outcome.advanceStage
      ? Math.min(currentStage.stageNumber + 1, totalStages)
      : currentStage.stageNumber;

    if (outcome.passed) {
      consecutiveErrorsRef.current = 0;
      key2MissCountRef.current = 0;
      mutateActiveSession((s) =>
        recordSessionStageCheck(s, stageToMeta(currentStage), {
          passed: true,
        })
      );
      deliverDeterministicTurn(
        {
          speech: outcome.speech,
          stage: nextStage,
          visualAction: outcome.visualAction,
          celebrate: outcome.celebrate,
          coachNote: outcome.coachNote,
        },
        transcript
      );
    } else {
      key2MissCountRef.current += 1;
      const matchedTrap = outcome.triggeredTrapId
        ? currentStage.playbook.trapCards.find(
            (t) => t.id === outcome.triggeredTrapId
          )
        : undefined;
      maybeSetVideoPeek(
        matchedTrap?.videoPeekSec ?? currentStage.playbook.videoPeekSec
      );
      const hitThreeStrikes = recordStrikeAndCheckThreeStrikes(currentStage);
      mutateActiveSession((s) =>
        recordSessionStageCheck(s, stageToMeta(currentStage), {
          passed: false,
          hitThreeStrikes,
          trapId: outcome.triggeredTrapId,
        })
      );
      deliverDeterministicTurn(
        {
          speech: outcome.speech,
          stage: currentStage.stageNumber,
          visualAction: outcome.visualAction,
          coachNote: outcome.coachNote,
        },
        transcript,
        {
          trapId: outcome.triggeredTrapId,
          circuitBreakerEvent: hitThreeStrikes ? "THREE_STRIKES" : "NONE",
        }
      );
    }
  };

  const applyPaperCheckpointDeterministicOutcome = (
    step: PaperCheckpointStep,
    outcome: ReturnType<typeof evaluatePaperCheckpointDeterministic>,
    transcript: string
  ) => {
    abortInFlightRequestsAndAudio();
    const cpMeta: StageMetaInput = {
      stageNumber: 1,
      stageTitle: step.title,
      primitive: "PAPER_CHECKPOINT",
    };
    paperCheckpointMessagesRef.current = [
      ...paperCheckpointMessagesRef.current,
      { role: "user", content: transcript },
      { role: "assistant", content: outcome.speech },
    ];
    stageAttemptsRef.current += 1;
    setProviderUsed("0ms Paper Checkpoint");

    if (outcome.passed) {
      consecutiveErrorsRef.current = 0;
      key2MissCountRef.current = 0;
      mutateActiveSession((s) => {
        let next = recordSessionStageCheck(s, cpMeta, { passed: true });
        next = appendSessionTurn(next, {
          role: "student",
          view: "STAGE",
          stageNumber: 1,
          content: transcript,
          source: "check-action",
        });
        return appendSessionTurn(next, {
          role: "tutor",
          view: "STAGE",
          stageNumber: 1,
          content: outcome.speech,
          source: "deterministic",
          coachNote: outcome.coachNote,
          providerUsed: "0ms Paper Checkpoint",
        });
      });
      speakText(outcome.speech);
      completeActivePaperCheckpoint(step, outcome.speech, outcome.coachNote);
    } else {
      key2MissCountRef.current += 1;
      consecutiveErrorsRef.current += 1;
      const hitThreeStrikes = consecutiveErrorsRef.current >= 3;
      if (hitThreeStrikes) {
        moduleHadThreeStrikesRef.current = true;
      }
      mutateActiveSession((s) => {
        let next = recordSessionStageCheck(s, cpMeta, {
          passed: false,
          hitThreeStrikes,
          trapId: outcome.triggeredTrapId,
        });
        next = appendSessionTurn(next, {
          role: "student",
          view: "STAGE",
          stageNumber: 1,
          content: transcript,
          source: "check-action",
          trapId: outcome.triggeredTrapId,
        });
        return appendSessionTurn(next, {
          role: "tutor",
          view: "STAGE",
          stageNumber: 1,
          content: outcome.speech,
          source: "deterministic",
          coachNote: outcome.coachNote,
          providerUsed: "0ms Paper Checkpoint",
          trapId: outcome.triggeredTrapId,
        });
      });
      setCurrentSpeech(outcome.speech);
      setCoachNote(outcome.coachNote);
      speakText(outcome.speech);
    }
  };

  const handleSelectMasteryOption = (optionId: string) => {
    unlockSharedAudio();
    setMicFeedback(null);
    const cp = activePaperCheckpointRef.current;
    if (cp) {
      const check = cp.masteryCheck;
      const opt =
        check.type === "MULTIPLE_CHOICE"
          ? check.options.find((o) => o.id === optionId)
          : undefined;
      const transcript = `[Selected choice: "${opt?.label || optionId}"]`;
      const outcome = evaluatePaperCheckpointDeterministic(
        cp,
        { optionId },
        key2MissCountRef.current
      );
      if (!outcome.passed) {
        setTriedOptionIds((prev) =>
          prev.includes(optionId) ? prev : [...prev, optionId]
        );
      }
      applyPaperCheckpointDeterministicOutcome(cp, outcome, transcript);
      return;
    }

    const currentStage = activeStageRef.current;
    const fluencyReps = currentStage.playbook.fluencyReps ?? [];
    if (
      fluencyReps.length > 0 &&
      fluencyRepIndexRef.current < fluencyReps.length
    ) {
      const rep = fluencyReps[fluencyRepIndexRef.current];
      const opt =
        rep.type === "MULTIPLE_CHOICE"
          ? rep.options.find((o) => o.id === optionId)
          : undefined;
      const transcript = `[Quick Check choice: "${opt?.label || optionId}"]`;
      const outcome = evaluateFluencyRepDeterministic(
        currentStage,
        fluencyRepIndexRef.current,
        { optionId },
        key2MissCountRef.current
      );
      if (outcome.passed) {
        const nextIdx = outcome.nextRepIndex ?? fluencyReps.length;
        fluencyRepIndexRef.current = nextIdx;
        setFluencyRepIndex(nextIdx);
        setTriedOptionIds([]);
      } else {
        setTriedOptionIds((prev) =>
          prev.includes(optionId) ? prev : [...prev, optionId]
        );
      }
      applyKey2DeterministicOutcome(currentStage, outcome, transcript);
      return;
    }

    const check = currentStage.playbook.masteryCheck;
    const opt =
      check.type === "MULTIPLE_CHOICE"
        ? check.options.find((o) => o.id === optionId)
        : undefined;
    const transcript = `[Selected choice: "${opt?.label || optionId}"]`;

    const outcome = evaluateKey2Deterministic(
      currentStage,
      { optionId },
      key2MissCountRef.current
    );

    if (!outcome.passed) {
      setTriedOptionIds((prev) =>
        prev.includes(optionId) ? prev : [...prev, optionId]
      );
    }

    // MULTIPLE_CHOICE option clicks are always handled deterministically
    applyKey2DeterministicOutcome(currentStage, outcome, transcript);
  };

  const pauseActiveIntroPlayback = () => {
    if (activeViewRef.current !== "INTRO") {
      abortInFlightRequestsAndAudio();
      return;
    }
    const intro = activeCartridgeRef.current.introLesson;
    if (intro?.type === "AI_STORYBOARD" && !isIntroPausedRef.current) {
      handleIntroTogglePlay();
    } else {
      abortInFlightRequestsAndAudio();
    }
    if (intro?.type === "HUMAN_VIDEO") {
      humanVideoRef.current?.pauseVideo();
    } else if (intro?.type === "THEATER_BUNDLE") {
      mediaTheaterRef.current?.pause();
    }
  };

  const buildActiveIntroContext = (): IntroTurnContext | null => {
    const intro = activeCartridgeRef.current.introLesson;
    if (!intro) return null;
    if (intro.type === "AI_STORYBOARD") {
      const idx = Math.max(
        0,
        Math.min(introBeatIndexRef.current, intro.beats.length - 1)
      );
      const beat = intro.beats[idx];
      return {
        mode: "AI_STORYBOARD",
        title: intro.title,
        beatIndex: idx,
        totalBeats: intro.beats.length,
        beatHeadline: beat.headline,
        beatNarration: beat.narration,
        visualSummary: serializeIntroBeatVisual(beat.visual),
      };
    }
    if (intro.type === "THEATER_BUNDLE") {
      return (
        mediaTheaterRef.current?.getIntroTurnContext() ?? {
          mode: "THEATER_BUNDLE",
          title: intro.title,
          keyTakeaways: intro.keyTakeaways,
          coachPrompt: intro.coachPrompt,
        }
      );
    }
    const currentTimeSec = humanVideoRef.current?.getCurrentTimeSec();
    let resolvedChapter = activeChapterLabelRef.current;
    if (
      currentTimeSec !== undefined &&
      intro.chapters &&
      intro.chapters.length > 0
    ) {
      let best: { label: string; timeSec: number } | undefined;
      for (const ch of intro.chapters) {
        if (ch.timeSec <= currentTimeSec + 0.5) {
          if (!best || ch.timeSec >= best.timeSec) best = ch;
        }
      }
      if (best) resolvedChapter = best.label;
    }
    return {
      mode: "HUMAN_VIDEO",
      title: intro.title,
      currentTimeSec,
      activeChapterLabel: resolvedChapter,
      keyTakeaways: intro.keyTakeaways,
      coachPrompt: intro.coachPrompt,
    };
  };

  const sendIntroQuestion = async (inputText: string) => {
    const introCtx = buildActiveIntroContext();
    if (!introCtx) return;

    // Pause storyboard or YouTube player cleanly without resetting progress
    pauseActiveIntroPlayback();

    const controller = new AbortController();
    tutorAbortRef.current = controller;

    const cartridge = activeCartridgeRef.current;
    const { geminiKey: gKey, openaiKey: oKey } = keysRef.current;

    const nextIntroMsgs = [
      ...introMessagesRef.current,
      { role: "user" as const, content: inputText },
    ];
    introMessagesRef.current = nextIntroMsgs;
    setIntroMessages(nextIntroMsgs);
    setIsLoadingTutor(true);

    mutateActiveSession((s) =>
      appendSessionTurn(s, {
        role: "student",
        view: "INTRO",
        stageNumber: cartridge.stages[0]?.stageNumber ?? 1,
        content: inputText,
        source: "intro-qa",
      })
    );

    try {
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          messages: nextIntroMsgs,
          cartridge,
          introContext: introCtx,
          studentContext: studentContextRef.current,
          geminiKey: gKey,
          openaiKey: oKey,
          provider: gKey ? "gemini" : oKey ? "openai" : "gemini",
        }),
      });

      if (controller.signal.aborted) return;

      if (res.ok) {
        const data: TutorTurnResponse & { usedProvider?: string } =
          await res.json();
        if (controller.signal.aborted) return;

        setCurrentSpeech(data.speech);
        setCoachNote(data.coachNote || "Stage 0 Q&A");
        if (data.usedProvider) setProviderUsed(data.usedProvider);

        const updated = [
          ...nextIntroMsgs,
          { role: "assistant" as const, content: data.speech },
        ];
        introMessagesRef.current = updated;
        setIntroMessages(updated);

        mutateActiveSession((s) =>
          appendSessionTurn(s, {
            role: "tutor",
            view: "INTRO",
            stageNumber: cartridge.stages[0]?.stageNumber ?? 1,
            content: data.speech,
            source: "intro-qa",
            coachNote: data.coachNote || "Stage 0 Q&A",
            providerUsed: data.usedProvider,
          })
        );

        // Speak reply without auto-advancing beats; student stays paused until Resume/Next
        speakText(data.speech, {
          playbackRate: introPlaybackRateRef.current,
        });
      } else {
        handleNonOkTutorResponse(res);
      }
    } catch (err: any) {
      if (err?.name !== "AbortError") {
        console.error(err);
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsLoadingTutor(false);
      }
    }
  };

  const handleSelectIntroOption = (optionId: string) => {
    unlockSharedAudio();
    setMicFeedback(null);
    const intro = activeCartridgeRef.current.introLesson;
    if (
      !intro ||
      (intro.type !== "HUMAN_VIDEO" && intro.type !== "THEATER_BUNDLE") ||
      !intro.comprehensionCheck
    ) {
      return;
    }

    abortInFlightRequestsAndAudio();
    const res = evaluateComprehensionCheck(intro.comprehensionCheck, {
      optionId,
    });
    if (!res.handled) return;

    if (res.passed) {
      setIntroCheckPassed(true);
    } else {
      setTriedIntroOptionIds((prev) =>
        prev.includes(optionId) ? prev : [...prev, optionId]
      );
    }

    const opt =
      intro.comprehensionCheck.type === "MULTIPLE_CHOICE"
        ? intro.comprehensionCheck.options.find((o) => o.id === optionId)
        : undefined;
    const stageNum = activeCartridgeRef.current.stages[0]?.stageNumber ?? 1;
    mutateActiveSession((s) => {
      const withStudent = appendSessionTurn(s, {
        role: "student",
        view: "INTRO",
        stageNumber: stageNum,
        content: `[Stage 0 Quick Check: "${opt?.label || optionId}"]`,
        source: "intro-check",
      });
      return appendSessionTurn(withStudent, {
        role: "tutor",
        view: "INTRO",
        stageNumber: stageNum,
        content: res.speech,
        source: "intro-check",
        coachNote: res.coachNote,
        providerUsed: "0ms Quick Check",
      });
    });

    setCurrentSpeech(res.speech);
    setCoachNote(res.coachNote);
    setProviderUsed("0ms Quick Check");
    speakText(res.speech);
  };

  const handleImmediateStudentInput = (inputText: string) => {
    unlockSharedAudio();
    setMicFeedback(null);
    const cp = activePaperCheckpointRef.current;
    if (cp) {
      if (
        paperReadyRef.current &&
        cp.masteryCheck.type !== "OPEN_SOCRATIC"
      ) {
        const outcome = evaluatePaperCheckpointDeterministic(
          cp,
          { text: inputText },
          key2MissCountRef.current
        );
        if (outcome.handled) {
          applyPaperCheckpointDeterministicOutcome(cp, outcome, inputText);
          return;
        }
      }
      void sendPaperCheckpointTurn(inputText);
      return;
    }

    if (activeViewRef.current === "INTRO") {
      const intro = activeCartridgeRef.current.introLesson;
      if (
        (intro?.type === "HUMAN_VIDEO" || intro?.type === "THEATER_BUNDLE") &&
        intro.comprehensionCheck &&
        !introCheckPassed &&
        intro.comprehensionCheck.type !== "OPEN_SOCRATIC"
      ) {
        const outcome = evaluateComprehensionCheck(intro.comprehensionCheck, {
          text: inputText,
        });
        if (outcome.handled) {
          abortInFlightRequestsAndAudio();
          if (outcome.passed) setIntroCheckPassed(true);
          const stageNum = activeCartridgeRef.current.stages[0]?.stageNumber ?? 1;
          mutateActiveSession((s) => {
            const withStudent = appendSessionTurn(s, {
              role: "student",
              view: "INTRO",
              stageNumber: stageNum,
              content: inputText,
              source: "intro-check",
            });
            return appendSessionTurn(withStudent, {
              role: "tutor",
              view: "INTRO",
              stageNumber: stageNum,
              content: outcome.speech,
              source: "intro-check",
              coachNote: outcome.coachNote,
              providerUsed: "0ms Quick Check",
            });
          });
          setCurrentSpeech(outcome.speech);
          setCoachNote(outcome.coachNote);
          setProviderUsed("0ms Quick Check");
          speakText(outcome.speech);
          return;
        }
      }
      void sendIntroQuestion(inputText);
      return;
    }

    const currentStage = activeStageRef.current;
    const currentBoard = primitiveStateRef.current;
    const latestReferee = evaluateReferee(currentStage, currentBoard);
    const key2Active =
      (!latestReferee.requiresBoardGoal || latestReferee.boardGoalReached) &&
      !latestReferee.activeMisconception;

    const fluencyReps = currentStage.playbook.fluencyReps ?? [];
    if (
      key2Active &&
      fluencyReps.length > 0 &&
      fluencyRepIndexRef.current < fluencyReps.length
    ) {
      const outcome = evaluateFluencyRepDeterministic(
        currentStage,
        fluencyRepIndexRef.current,
        { text: inputText },
        key2MissCountRef.current
      );
      if (outcome.handled) {
        if (outcome.passed) {
          const nextIdx = outcome.nextRepIndex ?? fluencyReps.length;
          fluencyRepIndexRef.current = nextIdx;
          setFluencyRepIndex(nextIdx);
          setTriedOptionIds([]);
        }
        applyKey2DeterministicOutcome(currentStage, outcome, inputText);
        return;
      }
    }

    if (
      key2Active &&
      currentStage.playbook.masteryCheck.type !== "OPEN_SOCRATIC"
    ) {
      const outcome = evaluateKey2Deterministic(
        currentStage,
        { text: inputText },
        key2MissCountRef.current
      );
      if (outcome.handled) {
        applyKey2DeterministicOutcome(currentStage, outcome, inputText);
        return;
      }
    }

    const queuedActions = pendingActionsRef.current.splice(0);
    const combinedInput =
      queuedActions.length > 0 && !inputText.startsWith("[Student action")
        ? `[Recent board actions: ${queuedActions.join(" -> ")}] ${inputText}`
        : inputText;

    sendTutorTurn(combinedInput, "NONE");
  };

  const handleUpdateBoardState = (partial: Partial<PrimitiveBoardState>) => {
    setHasCheckedBoard(false);
    setPrimitiveState((prev) => {
      const next = { ...prev, ...partial } as PrimitiveBoardState;
      primitiveStateRef.current = next;
      const latest = evaluateReferee(activeStageRef.current, next);
      if (!latest.boardGoalReached) {
        setTriedOptionIds([]);
        setFluencyRepIndex(0);
        fluencyRepIndexRef.current = 0;
        key2MissCountRef.current = 0;
      }
      return next;
    });
  };

  const resetToStage = (
    cartridge: TutorCartridge,
    targetStageNum: number,
    options?: { forceNewSession?: boolean; silent?: boolean }
  ) => {
    flushActiveStageElapsedTime();
    const switchingModule =
      cartridge.manifest.id !== activeCartridgeRef.current.manifest.id;
    pendingActionsRef.current = [];
    boardSolvedTriggeredRef.current = false;
    consecutiveErrorsRef.current = 0;
    stageAttemptsRef.current = 0;
    key2MissCountRef.current = 0;
    fluencyRepIndexRef.current = 0;
    if (
      switchingModule ||
      targetStageNum === cartridge.stages[0].stageNumber
    ) {
      moduleHadThreeStrikesRef.current = false;
    }
    setHasCheckedBoard(false);
    setTriedOptionIds([]);
    setFluencyRepIndex(0);
    setIntroMessages([]);
    introMessagesRef.current = [];
    setActiveChapterLabel(undefined);
    activeChapterLabelRef.current = undefined;
    setIntroCheckPassed(false);
    setTriedIntroOptionIds([]);
    setActiveVideoPeekSec(undefined);
    setIsVideoPeekOpen(false);
    setJustCompletedModule(false);
    setIsIntroPaused(false);
    isIntroPausedRef.current = false;
    setIsAutoplayBlocked(false);
    abortInFlightRequestsAndAudio();

    const targetStage =
      cartridge.stages.find((s) => s.stageNumber === targetStageNum) ||
      cartridge.stages[0];
    const freshState = createInitialPrimitiveState(targetStage);

    activeCartridgeRef.current = cartridge;
    stageNumberRef.current = targetStage.stageNumber;
    primitiveStateRef.current = freshState;
    messagesRef.current = [];
    activeViewRef.current = "STAGE";
    hasStartedPracticeRef.current = true;
    stageSpeechRef.current = STAGE_COACH_NUDGE;
    stageCoachNoteRef.current = targetStage.playbook.coachNote;

    ensureActiveSessionEntry({
      forceNew: switchingModule || Boolean(options?.forceNewSession),
      cartridgeOverride: cartridge,
    });
    mutateActiveSession(
      (s) => ensureStageDiagnostic(s, stageToMeta(targetStage)).session
    );
    stageEnteredAtMsRef.current = Date.now();

    setActiveCartridge(cartridge);
    setActiveView("STAGE");
    setStageNumber(targetStage.stageNumber);
    setPrimitiveState(freshState);
    setMessages([]);
    setCurrentSpeech(STAGE_COACH_NUDGE);
    setCoachNote(targetStage.playbook.coachNote);
    if (!options?.silent) {
      speakText(STAGE_COACH_NUDGE);
    }
  };

  const playIntroBeat = (
    beatIdx: number,
    cartridgeOverride?: TutorCartridge,
    overrideOpenai?: string,
    overrideGemini?: string
  ) => {
    const cartridge = cartridgeOverride ?? activeCartridgeRef.current;
    const intro = cartridge.introLesson;
    if (!intro || intro.type !== "AI_STORYBOARD") return;

    const clampedIdx = Math.max(0, Math.min(beatIdx, intro.beats.length - 1));
    const beat = intro.beats[clampedIdx];
    const nextBeat = intro.beats[clampedIdx + 1];

    abortInFlightRequestsAndAudio();
    introBeatIndexRef.current = clampedIdx;
    isIntroPausedRef.current = false;
    setIntroBeatIndex(clampedIdx);
    setIsIntroPaused(false);
    setIsAutoplayBlocked(false);
    setCurrentSpeech(beat.narration);
    setCoachNote(`Concept Lesson · Beat ${clampedIdx + 1} of ${intro.beats.length}`);

    if (nextBeat && !isVoiceMutedRef.current) {
      void prefetchVoiceAudio(nextBeat.narration);
    }

    const COMPLEX_INTRO_VISUALS = new Set([
      "COORDINATE_WALK",
      "NUMBER_LINE_DEMO",
      "TREE_SPLIT_DEMO",
      "DIAGRAM_SPOTLIGHT",
    ]);
    const breathingMs = COMPLEX_INTRO_VISUALS.has(beat.visual.type)
      ? 1500
      : 1200;

    speakText(beat.narration, {
      overrideOpenai,
      overrideGemini,
      playbackRate: introPlaybackRateRef.current,
      onAutoplayBlocked: () => {
        if (activeViewRef.current !== "INTRO") return;
        isIntroPausedRef.current = true;
        setIsIntroPaused(true);
        setIsAutoplayBlocked(true);
      },
      onEnded: () => {
        if (
          activeViewRef.current !== "INTRO" ||
          isIntroPausedRef.current ||
          isVoiceMutedRef.current ||
          introBeatIndexRef.current !== clampedIdx
        ) {
          return;
        }
        introAdvanceTimerRef.current = setTimeout(() => {
          introAdvanceTimerRef.current = null;
          if (
            activeViewRef.current !== "INTRO" ||
            isIntroPausedRef.current ||
            isVoiceMutedRef.current ||
            introBeatIndexRef.current !== clampedIdx
          ) {
            return;
          }
          if (clampedIdx + 1 < intro.beats.length) {
            playIntroBeat(clampedIdx + 1);
          } else {
            exitIntroToStage();
          }
        }, breathingMs);
      },
    });
  };

  const enterHumanVideoIntro = (cartridge: TutorCartridge) => {
    const intro = cartridge.introLesson;
    if (!intro || intro.type !== "HUMAN_VIDEO") return;
    abortInFlightRequestsAndAudio();
    isIntroPausedRef.current = false;
    setIsIntroPaused(false);
    setIsAutoplayBlocked(false);
    setAudioProgress(1);
    setCurrentSpeech(
      intro.coachPrompt ||
        "Watch this short video lesson, then click Start Practice when you're ready!"
    );
    setCoachNote("Stage 0 · Video Lesson");
  };

  const enterTheaterBundleIntro = (cartridge: TutorCartridge) => {
    const intro = cartridge.introLesson;
    if (!intro || intro.type !== "THEATER_BUNDLE") return;
    abortInFlightRequestsAndAudio();
    isIntroPausedRef.current = false;
    setIsIntroPaused(false);
    setIsAutoplayBlocked(false);
    setAudioProgress(1);
    setCurrentSpeech(
      intro.coachPrompt ||
        "Tap Play Concept Lesson when you're ready—you can pause anytime to ask me a question!"
    );
    setCoachNote("Stage 0 · Concept Theater");
  };

  const activeTheaterBeatRef = useRef<{
    beatIndex: number;
    totalBeats: number;
    headline: string;
    narration: string;
  } | null>(null);

  const handleMediaTheaterBeatChange = useCallback(
    (
      beatInfo: {
        beatIndex: number;
        totalBeats: number;
        headline: string;
        narration: string;
        hasStarted: boolean;
      } | null
    ) => {
      activeTheaterBeatRef.current = beatInfo;
      if (!beatInfo || activeViewRef.current !== "INTRO") return;
      setCoachNote(
        `Concept Theater · Beat ${beatInfo.beatIndex + 1} of ${beatInfo.totalBeats}`
      );
      if (beatInfo.hasStarted) {
        setCurrentSpeech(
          `Beat ${beatInfo.beatIndex + 1}: ${beatInfo.headline} — Pause anytime to ask me a question!`
        );
      }
    },
    []
  );

  const handleMediaTheaterCheckpointChange = useCallback(
    (checkpoint: { id: string; question: string } | null) => {
      if (activeViewRef.current !== "INTRO") return;
      if (checkpoint) {
        setCoachNote("Pause & Predict");
        setCurrentSpeech(checkpoint.question);
        return;
      }
      const beatInfo = activeTheaterBeatRef.current;
      if (beatInfo) {
        setCoachNote(
          `Concept Theater · Beat ${beatInfo.beatIndex + 1} of ${beatInfo.totalBeats}`
        );
        setCurrentSpeech(
          `Beat ${beatInfo.beatIndex + 1}: ${beatInfo.headline} — Pause anytime to ask me a question!`
        );
      }
    },
    []
  );

  const startCartridge = (
    cartridge: TutorCartridge,
    options?: {
      resumeStageNumber?: number;
      forceStageView?: boolean;
      silent?: boolean;
    }
  ) => {
    flushActiveStageElapsedTime();
    const firstStageNum = cartridge.stages[0]?.stageNumber ?? 1;
    const targetResume = options?.resumeStageNumber;
    if (
      !cartridge.introLesson ||
      options?.forceStageView ||
      (targetResume !== undefined && targetResume > firstStageNum)
    ) {
      resetToStage(cartridge, targetResume ?? firstStageNum, {
        forceNewSession: true,
        silent: options?.silent,
      });
      return;
    }

    pendingActionsRef.current = [];
    boardSolvedTriggeredRef.current = false;
    consecutiveErrorsRef.current = 0;
    stageAttemptsRef.current = 0;
    key2MissCountRef.current = 0;
    fluencyRepIndexRef.current = 0;
    moduleHadThreeStrikesRef.current = false;
    setHasCheckedBoard(false);
    setTriedOptionIds([]);
    setFluencyRepIndex(0);
    setIntroMessages([]);
    introMessagesRef.current = [];
    setActiveChapterLabel(undefined);
    activeChapterLabelRef.current = undefined;
    setIntroCheckPassed(false);
    setTriedIntroOptionIds([]);
    setActiveVideoPeekSec(undefined);
    setIsVideoPeekOpen(false);
    setJustCompletedModule(false);
    abortInFlightRequestsAndAudio();

    const firstStage = cartridge.stages[0];
    const freshState = createInitialPrimitiveState(firstStage);

    activeCartridgeRef.current = cartridge;
    stageNumberRef.current = firstStage.stageNumber;
    primitiveStateRef.current = freshState;
    messagesRef.current = [];
    activeViewRef.current = "INTRO";
    hasStartedPracticeRef.current = false;
    stageSpeechRef.current = STAGE_COACH_NUDGE;
    stageCoachNoteRef.current = firstStage.playbook.coachNote;

    ensureActiveSessionEntry({ forceNew: true, cartridgeOverride: cartridge });

    setActiveCartridge(cartridge);
    setStageNumber(firstStage.stageNumber);
    setPrimitiveState(freshState);
    setMessages([]);
    setActiveView("INTRO");
    if (cartridge.introLesson.type === "HUMAN_VIDEO") {
      enterHumanVideoIntro(cartridge);
    } else if (cartridge.introLesson.type === "THEATER_BUNDLE") {
      enterTheaterBundleIntro(cartridge);
    } else if (options?.silent) {
      const firstBeat = cartridge.introLesson.beats[0];
      introBeatIndexRef.current = 0;
      isIntroPausedRef.current = true;
      setIntroBeatIndex(0);
      setIsIntroPaused(true);
      setIsAutoplayBlocked(true);
      setCurrentSpeech(firstBeat.narration);
      setCoachNote(
        `Concept Lesson · Beat 1 of ${cartridge.introLesson.beats.length} · Tap Play Lesson`
      );
    } else {
      playIntroBeat(0, cartridge);
    }
  };

  const launchModuleById = async (
    moduleId: string,
    nextTrackId?: string | null,
    options?: {
      smartResume?: boolean;
      stageOverride?: number;
      profileOverride?: ChildProfile;
      skipPersistActiveTrack?: boolean;
      silent?: boolean;
    }
  ): Promise<boolean> => {
    setIsLoadingModule(true);
    try {
      if (!isAdminMode && inactiveModuleIds.has(moduleId)) {
        return false;
      }
      const resolved = await trackCatalogRepository.getModule(
        moduleId,
        undefined,
        { preferPublished: !isPlaytestModeRef.current }
      );
      if (!resolved) return false;
      setActivePaperCheckpointId(null);
      activePaperCheckpointIdRef.current = null;
      activePaperCheckpointRef.current = null;
      setPaperReady(false);
      paperReadyRef.current = false;
      paperCheckpointMessagesRef.current = [];

      const profileForResume =
        options?.profileOverride ?? activeProfileRef.current;
      let resolvedNextTrackId: string | null | undefined = nextTrackId;
      if (nextTrackId !== undefined) {
        setActiveTrackId(nextTrackId);
        activeTrackRef.current = nextTrackId
          ? allowedTracks.find((t) => t.manifest.id === nextTrackId) ?? null
          : null;
      } else if (
        activeTrackRef.current &&
        !getResolvedTrackSteps(activeTrackRef.current).some(
          (s) => s.type === "module" && s.moduleId === resolved.manifest.id
        )
      ) {
        setActiveTrackId(null);
        activeTrackRef.current = null;
        resolvedNextTrackId = null;
      }
      if (
        !isPlaytestModeRef.current &&
        !options?.skipPersistActiveTrack &&
        typeof resolvedNextTrackId === "string" &&
        profileForResume
      ) {
        const updatedProfiles = setChildActiveTrack(
          profileForResume.id,
          resolvedNextTrackId
        );
        setProfilesState(updatedProfiles);
      }
      const resumeStageNumber =
        options?.stageOverride !== undefined
          ? options.stageOverride
          : options?.smartResume
            ? getResumeStageNumber(resolved, profileForResume)
            : undefined;
      startCartridge(resolved, {
        resumeStageNumber,
        forceStageView: options?.stageOverride !== undefined,
        silent: options?.silent,
      });
      return true;
    } finally {
      setIsLoadingModule(false);
    }
  };

  const launchTrackStep = async (
    step: TrackStepSpec,
    trackId: string,
    options?: {
      smartResume?: boolean;
      stageOverride?: number;
      profileOverride?: ChildProfile;
      skipPersistActiveTrack?: boolean;
      silent?: boolean;
    }
  ): Promise<boolean> => {
    if (step.type === "module") {
      return await launchModuleById(step.moduleId, trackId, options);
    }

    flushActiveStageElapsedTime();
    abortInFlightRequestsAndAudio();
    handleCancelAutoAdvance();

    const profileForStep =
      options?.profileOverride ?? activeProfileRef.current;
    const track =
      allowedTracks.find((t) => t.manifest.id === trackId) ??
      activeTrackRef.current;
    setActiveTrackId(trackId);
    activeTrackRef.current = track ?? null;
    if (
      !isPlaytestModeRef.current &&
      !options?.skipPersistActiveTrack &&
      profileForStep
    ) {
      const updatedProfiles = setChildActiveTrack(profileForStep.id, trackId);
      setProfilesState(updatedProfiles);
    }

    activePaperCheckpointIdRef.current = step.id;
    activePaperCheckpointRef.current = step;
    paperReadyRef.current = false;
    paperCheckpointMessagesRef.current = [];
    consecutiveErrorsRef.current = 0;
    stageAttemptsRef.current = 0;
    key2MissCountRef.current = 0;
    moduleHadThreeStrikesRef.current = false;

    setActivePaperCheckpointId(step.id);
    setPaperReady(false);
    setJustCompletedModule(false);
    setTriedOptionIds([]);
    setIsVideoPeekOpen(false);
    setActiveVideoPeekSec(undefined);

    ensureActiveSessionEntry({
      forceNew: true,
      paperCheckpointOverride: step,
      profileOverride: profileForStep,
      trackOverride: track,
    });
    mutateActiveSession(
      (s) =>
        ensureStageDiagnostic(s, {
          stageNumber: 1,
          stageTitle: step.title,
          primitive: "PAPER_CHECKPOINT",
        }).session
    );
    stageEnteredAtMsRef.current = Date.now();

    const introSpeech = `Grab your pencil and paper for "${step.title}"! Tap I Finished My Paper Work when you're ready to share.`;
    setCurrentSpeech(introSpeech);
    setCoachNote(step.coachNote || "Paper Checkpoint");
    setProviderUsed("Paper Checkpoint");
    if (!options?.silent) {
      speakText(introSpeech);
    }
    return true;
  };

  const switchToChildWorkspace = (
    targetProfileId: string,
    updatedProfilesOverride?: ChildProfile[]
  ) => {
    flushActiveStageElapsedTime();
    activeSessionRef.current = null;
    selectActiveProfile(targetProfileId);
    activeProfileIdRef.current = targetProfileId;

    const sourceList = updatedProfilesOverride ?? profiles;
    const targetProfile = sourceList.find((p) => p.id === targetProfileId);
    if (!targetProfile) return;
    activeProfileRef.current = targetProfile;

    const bootTracks = isAdminMode ? tracks : assignedTracks;
    if (bootTracks.length > 0) {
      const targetTrack = resolveProfileActiveTrack(bootTracks, targetProfile);
      if (targetTrack) {
        const resume = getNextUncompletedModuleId(targetTrack, targetProfile);
        const targetStep =
          resume.step ?? getResolvedTrackSteps(targetTrack)[0];
        if (targetStep) {
          void launchTrackStep(targetStep, targetTrack.manifest.id, {
            smartResume: true,
            profileOverride: targetProfile,
            skipPersistActiveTrack: true,
          });
          return;
        }
      }
      setActivePaperCheckpointId(null);
      activePaperCheckpointIdRef.current = null;
      activePaperCheckpointRef.current = null;
      setActiveTrackId(null);
      activeTrackRef.current = null;
    }
  };

  const handleCancelAutoAdvance = () => {
    if (trackAdvanceTimerRef.current) {
      clearTimeout(trackAdvanceTimerRef.current);
      trackAdvanceTimerRef.current = null;
    }
    setAutoAdvanceTarget(null);
  };

  const handleSkipStage = () => {
    const cp = activePaperCheckpointRef.current;
    const currentTrack = activeTrackRef.current;
    if (cp && currentTrack) {
      flushActiveStageElapsedTime();
      mutateActiveSession((s) =>
        markSessionStageOutcome(
          s,
          {
            stageNumber: 1,
            stageTitle: cp.title,
            primitive: "PAPER_CHECKPOINT",
          },
          { skipped: true }
        )
      );
      const steps = getResolvedTrackSteps(currentTrack);
      const cpIdx = steps.findIndex(
        (s) => s.type === "paper_checkpoint" && s.id === cp.id
      );
      if (cpIdx !== -1 && cpIdx + 1 < steps.length) {
        void launchTrackStep(steps[cpIdx + 1], currentTrack.manifest.id, {
          smartResume: true,
        });
      }
      return;
    }

    const cartridge = activeCartridgeRef.current;
    const currentStage = activeStageRef.current;
    flushActiveStageElapsedTime();
    mutateActiveSession((s) =>
      markSessionStageOutcome(s, stageToMeta(currentStage), { skipped: true })
    );
    const currentIdx = cartridge.stages.findIndex(
      (s) => s.stageNumber === stageNumberRef.current
    );
    if (currentIdx !== -1 && currentIdx + 1 < cartridge.stages.length) {
      // Advance to the next stage without marking the skipped stage completed
      resetToStage(cartridge, cartridge.stages[currentIdx + 1].stageNumber);
      return;
    }

    // Final stage Skip guardrail: move to next Track step WITHOUT marking this module completed
    if (currentTrack) {
      const steps = getResolvedTrackSteps(currentTrack);
      const trackIdx = steps.findIndex(
        (s) => s.type === "module" && s.moduleId === cartridge.manifest.id
      );
      if (trackIdx !== -1 && trackIdx + 1 < steps.length) {
        void launchTrackStep(steps[trackIdx + 1], currentTrack.manifest.id, {
          smartResume: true,
        });
      }
    }
  };

  const openIntroReview = () => {
    const cartridge = activeCartridgeRef.current;
    if (!cartridge.introLesson) return;
    if (activeViewRef.current === "STAGE") {
      flushActiveStageElapsedTime();
      stageSpeechRef.current = currentSpeech;
      stageCoachNoteRef.current = coachNote;
    }
    setIntroMessages([]);
    introMessagesRef.current = [];
    setActiveChapterLabel(undefined);
    activeChapterLabelRef.current = undefined;
    setIntroCheckPassed(false);
    setTriedIntroOptionIds([]);
    setIsVideoPeekOpen(false);
    activeViewRef.current = "INTRO";
    setActiveView("INTRO");
    if (cartridge.introLesson.type === "HUMAN_VIDEO") {
      enterHumanVideoIntro(cartridge);
    } else if (cartridge.introLesson.type === "THEATER_BUNDLE") {
      enterTheaterBundleIntro(cartridge);
    } else {
      playIntroBeat(0, cartridge);
    }
  };

  const exitIntroToStage = (targetStageNum?: number) => {
    const cartridge = activeCartridgeRef.current;
    if (
      targetStageNum !== undefined &&
      targetStageNum !== stageNumberRef.current
    ) {
      resetToStage(cartridge, targetStageNum);
      return;
    }

    abortInFlightRequestsAndAudio();
    isIntroPausedRef.current = false;
    setIsIntroPaused(false);
    setIsAutoplayBlocked(false);
    activeViewRef.current = "STAGE";
    setActiveView("STAGE");
    stageEnteredAtMsRef.current = Date.now();
    mutateActiveSession(
      (s) => ensureStageDiagnostic(s, stageToMeta(activeStageRef.current)).session
    );

    if (!hasStartedPracticeRef.current) {
      hasStartedPracticeRef.current = true;
      const firstStage = activeStageRef.current;
      stageSpeechRef.current = STAGE_COACH_NUDGE;
      stageCoachNoteRef.current = firstStage.playbook.coachNote;
      setCurrentSpeech(STAGE_COACH_NUDGE);
      setCoachNote(firstStage.playbook.coachNote);
      speakText(STAGE_COACH_NUDGE);
    } else {
      setCurrentSpeech(stageSpeechRef.current);
      setCoachNote(stageCoachNoteRef.current);
      setAudioProgress(1);
    }
  };

  const handleIntroPrev = () => {
    unlockSharedAudio();
    if (introBeatIndexRef.current > 0) {
      playIntroBeat(introBeatIndexRef.current - 1);
    }
  };

  const handleIntroNext = () => {
    unlockSharedAudio();
    const intro = activeCartridgeRef.current.introLesson;
    if (!intro || intro.type !== "AI_STORYBOARD") return;
    if (introBeatIndexRef.current + 1 < intro.beats.length) {
      playIntroBeat(introBeatIndexRef.current + 1);
    } else {
      exitIntroToStage();
    }
  };

  const handleIntroTogglePlay = () => {
    unlockSharedAudio();
    if (isVoiceMutedRef.current) return;
    const intro = activeCartridgeRef.current.introLesson;
    if (!intro || intro.type !== "AI_STORYBOARD") return;

    if (isIntroPausedRef.current || isAutoplayBlocked) {
      // Resume from exact paused timestamp if Cloud TTS audio is still loaded
      const audio = audioRef.current;
      if (audio && !audio.ended && !isAutoplayBlocked) {
        isIntroPausedRef.current = false;
        setIsIntroPaused(false);
        audio.playbackRate = introPlaybackRateRef.current;
        isSpeakingRef.current = true;
        setIsPlayingAudio(true);
        void audio
          .play()
          .then(() => {
            startAudioProgressLoop(audio, speechEpochRef.current);
          })
          .catch(() => {
            playIntroBeat(introBeatIndexRef.current);
          });
        return;
      }

      // Resume Browser speechSynthesis if still paused
      if (
        isBrowserSpeechPausedRef.current &&
        typeof window !== "undefined" &&
        "speechSynthesis" in window &&
        window.speechSynthesis.paused
      ) {
        isBrowserSpeechPausedRef.current = false;
        isIntroPausedRef.current = false;
        setIsIntroPaused(false);
        isSpeakingRef.current = true;
        setIsPlayingAudio(true);
        window.speechSynthesis.resume();
        startBrowserProgressLoop(
          speechEpochRef.current,
          browserSpeechDurationMsRef.current,
          browserSpeechPausedElapsedRef.current
        );
        return;
      }

      // If beat already finished speaking before pause, advance cleanly
      if (audio?.ended) {
        if (introBeatIndexRef.current + 1 < intro.beats.length) {
          playIntroBeat(introBeatIndexRef.current + 1);
        } else {
          exitIntroToStage();
        }
        return;
      }

      // Autoplay was blocked or audio element isn't loaded -> start current beat
      playIntroBeat(introBeatIndexRef.current);
      return;
    }

    // Pause in-place without destroying audio or snapping progress to 100%
    isIntroPausedRef.current = true;
    setIsIntroPaused(true);
    if (introAdvanceTimerRef.current) {
      clearTimeout(introAdvanceTimerRef.current);
      introAdvanceTimerRef.current = null;
    }
    if (progressAnimRef.current) {
      cancelAnimationFrame(progressAnimRef.current);
      progressAnimRef.current = null;
    }
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
      isSpeakingRef.current = false;
      setIsPlayingAudio(false);
    } else if (
      typeof window !== "undefined" &&
      "speechSynthesis" in window &&
      window.speechSynthesis.speaking
    ) {
      isBrowserSpeechPausedRef.current = true;
      window.speechSynthesis.pause();
      isSpeakingRef.current = false;
      setIsPlayingAudio(false);
    } else if (voiceAbortRef.current) {
      // Cloud TTS fetch hadn't finished yet -> cancel cleanly so resume restarts beat
      voiceAbortRef.current.abort();
      voiceAbortRef.current = null;
      isSpeakingRef.current = false;
      setIsPlayingAudio(false);
      setAudioProgress(0);
    }
  };

  const handleChangeIntroSpeed = (nextRate: 0.75 | 0.95 | 1) => {
    introPlaybackRateRef.current = nextRate;
    setIntroPlaybackRate(nextRate);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextRate;
      (
        audioRef.current as unknown as { preservesPitch?: boolean }
      ).preservesPitch = true;
    } else if (
      activeViewRef.current === "INTRO" &&
      !isVoiceMutedRef.current &&
      !isIntroPausedRef.current &&
      isSpeakingRef.current
    ) {
      playIntroBeat(introBeatIndexRef.current);
    }
  };

  const activeModuleProgress = activeProfile?.moduleProgress[activeCartridge.manifest.id];
  const completedStageIdSet = new Set(
    activeModuleProgress?.completedStageIds || []
  );
  const currentStageIdx = activeCartridge.stages.findIndex(
    (s) => s.stageNumber === stageNumber
  );
  const hasNextStageInModule =
    currentStageIdx !== -1 && currentStageIdx + 1 < activeCartridge.stages.length;
  const currentTrackIdx = activeTrack
    ? activePaperCheckpoint
      ? activeTrackSteps.findIndex(
          (s) =>
            s.type === "paper_checkpoint" && s.id === activePaperCheckpoint.id
        )
      : activeTrackSteps.findIndex(
          (s) =>
            s.type === "module" && s.moduleId === activeCartridge.manifest.id
        )
    : -1;
  const nextTrackStep =
    activeTrack &&
    currentTrackIdx !== -1 &&
    currentTrackIdx + 1 < activeTrackSteps.length
      ? activeTrackSteps[currentTrackIdx + 1]
      : null;
  const canSkipStage = activePaperCheckpoint
    ? Boolean(nextTrackStep)
    : activeView === "STAGE" &&
      (hasNextStageInModule || Boolean(nextTrackStep));
  const activeTrackProgress = activeTrack
    ? getNextUncompletedModuleId(activeTrack, activeProfile)
    : null;
  const activeTrackTotalSteps = activeTrackSteps.length;

  const activeIntroBeats =
    activeCartridge.introLesson?.type === "AI_STORYBOARD"
      ? activeCartridge.introLesson.beats
      : null;
  const hasMoreIntroBeats = Boolean(
    activeIntroBeats && introBeatIndex + 1 < activeIntroBeats.length
  );
  const activeStepShortLabel = activePaperCheckpoint
    ? activePaperCheckpoint.title.split(":")[0].trim()
    : activeCartridge.manifest.title.split(":")[0].trim();
  const activeStepIcon = activePaperCheckpoint
    ? activePaperCheckpoint.icon || "✏️"
    : activeCartridge.manifest.icon;
  const showQuietCoachNote =
    !(activeView === "INTRO" && !activePaperCheckpoint) && Boolean(coachNote);

  if (!isStudioReady) {
    return (
      <main className="min-h-[100dvh] canvas-dot-grid flex items-center justify-center p-6">
        <div className="rounded-[28px] bg-white px-8 py-6 text-center tactile-card space-y-2">
          <div className="text-3xl animate-bounce">🧭</div>
          <p className="text-sm font-black text-slate-700">
            Preparing your learning studio...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[100dvh] canvas-dot-grid flex flex-col overflow-x-hidden">
      {/* Adaptive Slim Studio Header */}
      <header className="relative z-40 w-full px-4 pt-3 md:px-6">
        <div className="mx-auto max-w-[1400px] space-y-2">
          {isPlaytestMode && (
            <div className="flex items-center gap-2 rounded-2xl border-2 border-amber-300 bg-amber-50 px-4 py-2 text-xs font-black text-amber-950 shadow-sm">
              <FlaskConical className="h-4 w-4 text-amber-700 shrink-0" />
              <span>
                Draft Playtest Mode — Progress, trophies &amp; session logs are
                not saved to learner profiles.
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E7E2D8] bg-white/95 px-3 py-2 shadow-sm">
            {/* Left Area: Back to Kid Home + Compact Track Step / Module Popover */}
            <div className="flex items-center gap-1.5 min-w-0">
              <Link
                href={isPlaytestMode ? "/admin/modules" : "/home"}
                onClick={() => {
                  setShowTrackMenu(false);
                  flushActiveStageElapsedTime();
                }}
                title={
                  isPlaytestMode
                    ? "Return to Admin Modules Editor"
                    : "Return to Kid Home Dashboard"
                }
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/90 px-2.5 text-xs font-black text-slate-700 hover:bg-slate-100 hover:text-indigo-700 transition-colors shrink-0 touch-manipulation"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-slate-500" />
                <span className="max-w-[130px] sm:max-w-[170px] xl:max-w-[230px] truncate">
                  {isPlaytestMode
                    ? "Back to Modules"
                    : activeTrack
                      ? activeTrack.manifest.title
                      : "Home"}
                </span>
              </Link>

              <div className="relative min-w-0">
                <button
                  type="button"
                  aria-expanded={showTrackMenu}
                  onClick={() => {
                    if (activeTrack || isAdminMode) {
                      setShowTrackMenu((v) => !v);
                    } else {
                      flushActiveStageElapsedTime();
                      router.push(isPlaytestMode ? "/admin/modules" : "/home");
                    }
                  }}
                  title={
                    activePaperCheckpoint
                      ? activePaperCheckpoint.title
                      : activeCartridge.manifest.title
                  }
                  className={`relative flex min-h-[44px] items-center gap-1.5 rounded-xl border px-2.5 text-xs font-black transition-colors cursor-pointer touch-manipulation ${
                    showTrackMenu
                      ? "z-40 border-indigo-300 bg-indigo-50 text-indigo-800"
                      : "border-indigo-200/80 bg-indigo-50/60 text-indigo-900 hover:bg-indigo-100/70"
                  }`}
                >
                  <span className="shrink-0">{activeStepIcon}</span>
                  <span className="max-w-[120px] sm:max-w-[160px] truncate">
                    {activeStepShortLabel}
                  </span>
                  {activeTrack && (
                    <span className="rounded-md bg-white/80 px-1.5 py-0.5 text-[10px] font-black text-indigo-700">
                      {Math.max(1, currentTrackIdx + 1)}/{activeTrackTotalSteps}
                    </span>
                  )}
                  {(activeTrack || isAdminMode) && (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                  )}
                </button>

                {showTrackMenu && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setShowTrackMenu(false)}
                    />
                    <div className="absolute left-0 top-12 z-40 w-80 sm:w-96 max-w-[calc(100vw-2rem)] rounded-2xl border-2 border-[#E7E2D8] bg-white p-2.5 shadow-xl space-y-2">
                      {activeTrack ? (
                        <>
                          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2 px-1">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <Layers className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                                <span className="truncate text-xs font-black text-slate-800">
                                  {activeTrack.manifest.title}
                                </span>
                              </div>
                              <p className="text-[11px] font-semibold text-slate-400">
                                {activeTrack.manifest.gradeLevel}
                                {activeTrackProgress
                                  ? ` · ${activeTrackProgress.completedCount}/${activeTrackTotalSteps} Done`
                                  : ""}
                              </p>
                            </div>
                          </div>

                          <div className="space-y-1 max-h-64 overflow-y-auto">
                            {activeTrackSteps.map((step, idx) => {
                              const isStepCompleted = isTrackStepCompleted(
                                activeTrack.manifest.id,
                                step,
                                activeProfile
                              );
                              const isCurrentStep =
                                step.type === "paper_checkpoint"
                                  ? activePaperCheckpoint?.id === step.id
                                  : !activePaperCheckpoint &&
                                    step.moduleId === activeCartridge.manifest.id;
                              const summary =
                                step.type === "module"
                                  ? moduleSummaries.find(
                                      (m) => m.id === step.moduleId
                                    )
                                  : undefined;
                              const stepTitle =
                                step.type === "paper_checkpoint"
                                  ? step.title
                                  : summary?.title || step.moduleId;
                              const stepIcon =
                                step.type === "paper_checkpoint"
                                  ? step.icon || "✏️"
                                  : summary?.icon || "🧩";
                              return (
                                <button
                                  key={
                                    step.type === "paper_checkpoint"
                                      ? `cp:${step.id}`
                                      : `mod:${step.moduleId}`
                                  }
                                  type="button"
                                  disabled={isLoadingModule}
                                  onClick={() => {
                                    setShowTrackMenu(false);
                                    void launchTrackStep(
                                      step,
                                      activeTrack.manifest.id,
                                      { smartResume: !isStepCompleted }
                                    );
                                  }}
                                  className={`flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-bold transition-colors cursor-pointer ${
                                    isCurrentStep
                                      ? "bg-indigo-600 text-white"
                                      : isStepCompleted
                                        ? "bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
                                        : "text-slate-700 hover:bg-slate-50"
                                  }`}
                                >
                                  <span
                                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black ${
                                      isCurrentStep
                                        ? "bg-white/25 text-white"
                                        : isStepCompleted
                                          ? "bg-emerald-500 text-white"
                                          : "bg-slate-200 text-slate-600"
                                    }`}
                                  >
                                    {isStepCompleted ? "✓" : idx + 1}
                                  </span>
                                  <span className="shrink-0">{stepIcon}</span>
                                  <span className="min-w-0 flex-1 line-clamp-2 leading-snug">
                                    {stepTitle}
                                  </span>
                                </button>
                              );
                            })}
                          </div>

                          {activeTrack.pdfs.length > 0 && (
                            <div className="border-t border-slate-100 pt-2 space-y-1">
                              {activeTrack.pdfs.map((pdf) => (
                                <a
                                  key={pdf.id}
                                  href={pdf.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => setShowTrackMenu(false)}
                                  className="flex w-full items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-2 text-xs font-black text-amber-900 hover:bg-amber-100"
                                >
                                  <span className="flex items-center gap-1.5 min-w-0">
                                    <FileText className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                                    <span className="truncate">
                                      {pdf.title || "Field Guide PDF"}
                                    </span>
                                  </span>
                                  <ExternalLink className="h-3 w-3 shrink-0 text-amber-600" />
                                </a>
                              ))}
                            </div>
                          )}
                        </>
                      ) : (
                        isAdminMode && (
                          <div className="space-y-1">
                            <div className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-slate-400">
                              Quick Switch Module
                            </div>
                            {quickSwitchCartridges.map((cartridge) => {
                              const isSelected =
                                cartridge.manifest.id ===
                                activeCartridge.manifest.id;
                              return (
                                <button
                                  key={cartridge.manifest.id}
                                  type="button"
                                  onClick={() => {
                                    setShowTrackMenu(false);
                                    void launchModuleById(cartridge.manifest.id);
                                  }}
                                  className={`flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-black transition-colors cursor-pointer ${
                                    isSelected
                                      ? "bg-indigo-600 text-white"
                                      : "text-slate-700 hover:bg-slate-50"
                                  }`}
                                >
                                  <span className="shrink-0">
                                    {cartridge.manifest.icon}
                                  </span>
                                  <span className="truncate">
                                    {cartridge.manifest.title}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Center Area: Compact Stage Stepper Pills (full label on active pill, compact numbers on inactive) */}
            {activePaperCheckpoint ? (
              <div className="flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs font-black text-amber-900">
                <span>{activePaperCheckpoint.icon || "✏️"}</span>
                <span>Paper Checkpoint</span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {activeCartridge.introLesson && (
                  <button
                    type="button"
                    title="Watch or review the Stage 0 Concept Lesson"
                    onClick={() => {
                      unlockSharedAudio();
                      if (activeView === "INTRO") {
                        if (activeCartridge.introLesson?.type === "HUMAN_VIDEO") {
                          enterHumanVideoIntro(activeCartridge);
                        } else if (
                          activeCartridge.introLesson?.type === "THEATER_BUNDLE"
                        ) {
                          enterTheaterBundleIntro(activeCartridge);
                        } else {
                          playIntroBeat(0);
                        }
                      } else {
                        openIntroReview();
                      }
                    }}
                    className={`flex h-8 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 text-xs font-black transition-all cursor-pointer ${
                      activeView === "INTRO"
                        ? "tactile-btn-primary text-white shadow-sm"
                        : hasStartedPracticeRef.current
                          ? "bg-emerald-500 text-white shadow-sm hover:bg-emerald-600"
                          : "border border-slate-200 bg-slate-50 text-slate-600 hover:text-indigo-700"
                    }`}
                  >
                    <Play className="h-3 w-3 shrink-0 fill-current" />
                    <span>0</span>
                    {activeView === "INTRO" && <span>Intro</span>}
                  </button>
                )}
                {activeCartridge.stages.map((s) => {
                  const active =
                    activeView === "STAGE" && stageNumber === s.stageNumber;
                  const done = completedStageIdSet.has(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      title={
                        done
                          ? `${s.title} (Completed — click to redo)`
                          : s.title
                      }
                      onClick={() => {
                        unlockSharedAudio();
                        if (activeView === "INTRO") {
                          exitIntroToStage(s.stageNumber);
                        } else {
                          resetToStage(activeCartridge, s.stageNumber);
                        }
                      }}
                      className={`flex h-8 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 text-xs font-black transition-all cursor-pointer ${
                        active
                          ? "tactile-btn-primary text-white shadow-sm"
                          : done
                            ? "bg-emerald-500 text-white shadow-sm hover:bg-emerald-600"
                            : "border border-slate-200 bg-slate-50 text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {done ? (
                        <Check className="h-3.5 w-3.5 shrink-0 stroke-[3]" />
                      ) : (
                        <span>{s.stageNumber}</span>
                      )}
                      {active && <span>{s.tabLabel}</span>}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Right Area: Profile Pill + Sound Toggle + Parent/Admin Gear */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={openProfileModal}
                title="Switch learner profile or view strengths"
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50/90 px-2.5 text-xs font-black text-amber-950 hover:bg-amber-100 cursor-pointer transition-colors touch-manipulation"
              >
                <span>{activeProfile.avatar}</span>
                <span className="hidden sm:inline">{activeProfile.name}</span>
              </button>

              <button
                onClick={handleToggleVoiceMute}
                title={
                  isVoiceMuted
                    ? "Unmute Tutor Voice"
                    : "Silence Voice (Read-Along Mode)"
                }
                className={`flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-black cursor-pointer transition-colors touch-manipulation ${
                  isVoiceMuted
                    ? "bg-rose-50 text-rose-600 border-rose-200 hover:bg-rose-100"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {isVoiceMuted ? (
                  <VolumeX className="h-4 w-4 text-rose-500" />
                ) : (
                  <Volume2 className="h-4 w-4 text-emerald-600" />
                )}
                <span className="hidden xl:inline">
                  {isVoiceMuted ? "Muted" : "Sound On"}
                </span>
              </button>

              {/* Tucked Parent / Admin Menu */}
              <AdminMenuPopover
                onBeforeNavigate={flushActiveStageElapsedTime}
                onRestartModule={() => startCartridge(activeCartridge)}
              />
            </div>
          </div>

          {isAdminMode &&
            (inactiveModuleIds.has(activeCartridge.manifest.id) ||
              (activeTrack &&
                (activeTrack.manifest.status ?? "active") === "inactive")) && (
              <div className="flex items-center gap-2 rounded-2xl border border-slate-300 bg-slate-100 px-4 py-1.5 text-xs font-black text-slate-700 shadow-sm">
                <span>
                  Inactive Content (Admin Only) — Hidden from learner views &amp; assignments.
                </span>
              </div>
            )}

          {!isPlaytestMode && !activeTrack && !isAdminMode && activeTracks.length > 0 && assignedTracks.length === 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-2 text-xs font-semibold text-amber-900">
              <span>
                No Learning Tracks assigned to {activeProfile.name} yet.
              </span>
              <Link
                href="/admin/learners"
                onClick={() => flushActiveStageElapsedTime()}
                className="flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-black text-indigo-700 hover:bg-indigo-100"
              >
                <Shield className="h-3.5 w-3.5" />
                Assign Tracks in Admin Console
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* Wide-Screen 70/30 Split Studio (Left: Mode-Aware Mission + Canvas + Unified Transport, Right: Sticky Coach Mia Rail) */}
      <section className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-3 md:px-6 md:py-4">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-5 items-start">
          {/* Left (~70%): Persistent Mission Goal (STAGE / PAPER only) + Stage Workspace */}
          <div className="min-w-0 space-y-3">
            {(activePaperCheckpoint || activeView === "STAGE") && (
              <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-indigo-200/80 bg-white/95 px-4 py-2.5 shadow-sm">
                <span className="shrink-0 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                  {activePaperCheckpoint
                    ? "Mission · Paper"
                    : `Challenge ${activeStage.stageNumber}`}
                </span>
                <p className="min-w-0 flex-1 text-sm md:text-[15px] font-bold leading-snug text-slate-800">
                  {activePaperCheckpoint
                    ? paperReady
                      ? activePaperCheckpoint.debriefPrompt
                      : activePaperCheckpoint.instructions[0]
                    : activeStage.playbook.initialSpeech}
                </p>
              </div>
            )}

            {/* Interactive Canvas, Paper Checkpoint, or Stage 0 Concept Theater */}
            <div className="flex justify-center">
              <AnimatePresence mode="wait">
                {activePaperCheckpoint ? (
                  <motion.div
                    key={`paper-${activePaperCheckpoint.id}`}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.25 }}
                    className="w-full"
                  >
                    <PaperCheckpointScene
                      step={activePaperCheckpoint}
                      linkedPdf={
                        activeTrack?.pdfs.find(
                          (p) => p.id === activePaperCheckpoint.pdfId
                        ) ??
                        activeTrack?.pdfs[0] ??
                        null
                      }
                      paperReady={paperReady}
                      completed={
                        activeTrack
                          ? isTrackStepCompleted(
                              activeTrack.manifest.id,
                              activePaperCheckpoint,
                              activeProfile
                            )
                          : false
                      }
                      onMarkPaperReady={handleMarkPaperReady}
                    />
                  </motion.div>
                ) : activeView === "INTRO" &&
                activeCartridge.introLesson?.type === "AI_STORYBOARD" ? (
                  <motion.div
                    key={`${activeCartridge.manifest.id}-intro`}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.25 }}
                    className="w-full flex justify-center"
                  >
                    <ConceptStoryboardScene
                      intro={activeCartridge.introLesson}
                      fallbackVisualPack={
                        activeCartridge.stages[0]?.theme.visualPack
                      }
                      beatIndex={introBeatIndex}
                      audioProgress={audioProgress}
                      isPlayingAudio={isPlayingAudio}
                      isPaused={isIntroPaused}
                      isAutoplayBlocked={isAutoplayBlocked}
                      muted={isVoiceMuted}
                      playbackRate={introPlaybackRate}
                      onSelectBeat={(idx) => {
                        unlockSharedAudio();
                        playIntroBeat(idx);
                      }}
                      onReplayBeat={() => {
                        unlockSharedAudio();
                        playIntroBeat(introBeatIndex);
                      }}
                      onChangeSpeed={handleChangeIntroSpeed}
                    />
                  </motion.div>
                ) : activeView === "INTRO" &&
                  activeCartridge.introLesson?.type === "THEATER_BUNDLE" ? (
                  <motion.div
                    key={`${activeCartridge.manifest.id}-theater-intro`}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.25 }}
                    className="w-full flex justify-center"
                  >
                    <MediaTheaterScene
                      ref={mediaTheaterRef}
                      intro={activeCartridge.introLesson}
                      fallbackVisualPack={
                        activeCartridge.stages[0]?.theme.visualPack
                      }
                      muted={isVoiceMuted}
                      exitLabel={
                        hasStartedPracticeRef.current
                          ? `Back to Stage ${stageNumber} →`
                          : "Start Practice →"
                      }
                      onExitIntro={() => exitIntroToStage()}
                      onBeatChange={handleMediaTheaterBeatChange}
                      onCheckpointChange={handleMediaTheaterCheckpointChange}
                    />
                  </motion.div>
                ) : activeView === "INTRO" &&
                  activeCartridge.introLesson?.type === "HUMAN_VIDEO" ? (
                  <motion.div
                    key={`${activeCartridge.manifest.id}-video-intro`}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.25 }}
                    className="w-full flex justify-center"
                  >
                    <HumanVideoScene
                      ref={humanVideoRef}
                      intro={activeCartridge.introLesson}
                      fallbackVisualPack={
                        activeCartridge.stages[0]?.theme.visualPack
                      }
                      muted={isVoiceMuted}
                      exitLabel={
                        hasStartedPracticeRef.current
                          ? `Back to Stage ${stageNumber} →`
                          : "Start Practice →"
                      }
                      activeChapterLabel={activeChapterLabel}
                      onSelectChapter={(ch) => {
                        setActiveChapterLabel(ch.label);
                        activeChapterLabelRef.current = ch.label;
                      }}
                      onExitIntro={() => exitIntroToStage()}
                    />
                  </motion.div>
                ) : (
                  <motion.div
                    key={`${activeCartridge.manifest.id}-${activeStage.id}`}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.25 }}
                    className="w-full flex justify-center"
                  >
                    <PrimitiveStageRenderer
                      stage={activeStage}
                      boardState={primitiveState}
                      refereeResult={refereeResult}
                      hasCheckedBoard={hasCheckedBoard}
                      isChecking={isLoadingTutor}
                      onUpdateState={handleUpdateBoardState}
                      onAction={queueScreenAction}
                      onImmediateAction={handleCheckMyBoard}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Unified Bottom Transport Bar (Stage 0 Storyboard Intro) */}
            {activeView === "INTRO" &&
              !activePaperCheckpoint &&
              activeCartridge.introLesson?.type === "AI_STORYBOARD" && (
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleIntroPrev}
                    disabled={introBeatIndex <= 0}
                    className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-black text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-40 cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Prev</span>
                  </button>

                  {!isVoiceMuted && (
                    <button
                      type="button"
                      onClick={handleIntroTogglePlay}
                      className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black shadow-sm cursor-pointer transition-colors ${
                        isAutoplayBlocked || isIntroPaused
                          ? "tactile-btn-primary text-white"
                          : "border border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                      }`}
                    >
                      {isAutoplayBlocked ? (
                        <>
                          <Play className="h-3.5 w-3.5 fill-current" />
                          <span>Play Lesson</span>
                        </>
                      ) : isIntroPaused ? (
                        <>
                          <Play className="h-3.5 w-3.5 fill-current" />
                          <span>Resume</span>
                        </>
                      ) : (
                        <>
                          <Pause className="h-3.5 w-3.5" />
                          <span>Pause</span>
                        </>
                      )}
                    </button>
                  )}

                  {hasMoreIntroBeats && (
                    <button
                      type="button"
                      onClick={handleIntroNext}
                      className={`flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-black shadow-sm cursor-pointer transition-colors ${
                        isVoiceMuted || isIntroPaused || isAutoplayBlocked
                          ? "tactile-btn-primary text-white"
                          : "border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                      }`}
                    >
                      <span>Next Beat</span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      unlockSharedAudio();
                      exitIntroToStage();
                    }}
                    className={`flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-black cursor-pointer transition-colors ${
                      !hasMoreIntroBeats
                        ? "tactile-btn-emerald text-white shadow-sm"
                        : "border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                    }`}
                  >
                    <span>
                      {hasStartedPracticeRef.current
                        ? `Back to Stage ${stageNumber} →`
                        : "Start Practice →"}
                    </span>
                  </button>
                </div>
              )}
          </div>

          {/* Right (360px sticky on desktop): Coach Mia Rail + Transition Banners */}
          <aside className="lg:sticky lg:top-4 min-w-0 space-y-3">
            {autoAdvanceTarget ? (
              <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-3.5 shadow-sm space-y-2.5">
                <div className="text-sm font-black text-emerald-950">
                  🎉 Step {autoAdvanceTarget.completedStepNum} Complete! Loading
                  Step {autoAdvanceTarget.nextStepNum}: {autoAdvanceTarget.icon}{" "}
                  {autoAdvanceTarget.title}…
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const target = autoAdvanceTarget;
                      handleCancelAutoAdvance();
                      void launchTrackStep(target.step, target.trackId, {
                        smartResume: true,
                      });
                    }}
                    className="tactile-btn-emerald flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-black text-white cursor-pointer"
                  >
                    <span>Go Now</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelAutoAdvance}
                    className="rounded-xl border border-emerald-300 bg-white px-3 py-1.5 text-xs font-black text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                  >
                    Stay &amp; Redo
                  </button>
                </div>
              </div>
            ) : justCompletedModule && isPlaytestMode ? (
              <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-3.5 shadow-sm space-y-2.5">
                <div className="text-sm font-black text-amber-950">
                  🧪 Draft Playtest Complete! &ldquo;
                  {activeCartridge.manifest.title}&rdquo; passed all stages.
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href="/admin/modules"
                    className="tactile-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black text-white"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back to Modules
                  </Link>
                  <button
                    type="button"
                    onClick={() => startCartridge(activeCartridge)}
                    className="rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-black text-amber-900 hover:bg-amber-100 cursor-pointer"
                  >
                    Replay Draft
                  </button>
                </div>
              </div>
            ) : justCompletedModule &&
              activeTrack &&
              activeTrackProgress?.isComplete ? (
              <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-3.5 shadow-sm space-y-2.5">
                <div className="text-sm font-black text-amber-950">
                  🏆 Track Complete! You finished {activeTrack.manifest.title}!
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href="/home"
                    className="tactile-btn-emerald inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black text-white"
                  >
                    <Home className="h-3.5 w-3.5" />
                    Back to Home
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      const firstStep = activeTrackSteps[0];
                      if (firstStep) {
                        void launchTrackStep(
                          firstStep,
                          activeTrack.manifest.id,
                          { smartResume: true }
                        );
                      }
                    }}
                    className="rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-black text-amber-900 hover:bg-amber-100 cursor-pointer"
                  >
                    Redo Track
                  </button>
                </div>
              </div>
            ) : justCompletedModule && nextTrackModuleSummary && activeTrack ? (
              <button
                type="button"
                onClick={() =>
                  void launchTrackStep(
                    nextTrackModuleSummary.step,
                    activeTrack.manifest.id,
                    { smartResume: true }
                  )
                }
                className="tactile-btn-emerald flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-black text-white shadow-md cursor-pointer"
              >
                <span>
                  🎉 Step Complete! Next: {nextTrackModuleSummary.icon}{" "}
                  {nextTrackModuleSummary.title} &rarr;
                </span>
              </button>
            ) : justCompletedModule ? (
              <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-3.5 shadow-sm space-y-2.5">
                <div className="text-sm font-black text-emerald-950">
                  🎉 Module Complete! Great job on{" "}
                  {activeCartridge.manifest.title}!
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href="/home"
                    className="tactile-btn-emerald inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black text-white"
                  >
                    <Home className="h-3.5 w-3.5" />
                    Back to Home
                  </Link>
                  {nextUpRecommendation && (
                    <button
                      type="button"
                      onClick={() =>
                        void launchModuleById(
                          nextUpRecommendation.item.module.id,
                          null
                        )
                      }
                      className="rounded-xl border border-emerald-300 bg-white px-3 py-2 text-xs font-black text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                    >
                      Up Next: {nextUpRecommendation.item.module.icon}{" "}
                      {nextUpRecommendation.item.module.title} &rarr;
                    </button>
                  )}
                </div>
              </div>
            ) : null}

            <TutorDock
              speech={currentSpeech}
              progress={audioProgress}
              speaking={isPlayingAudio}
              thinking={isLoadingTutor}
              listening={isListening}
              interim={interimText}
              muted={isVoiceMuted}
              showCheckBoardButton={
                activeView === "STAGE" && !activePaperCheckpoint
              }
              masteryCheck={
                activePaperCheckpoint
                  ? activePaperCheckpoint.masteryCheck
                  : !activePaperCheckpoint &&
                      activeView === "STAGE" &&
                      (activeStage.playbook.fluencyReps?.length ?? 0) > 0 &&
                      fluencyRepIndex <
                        (activeStage.playbook.fluencyReps?.length ?? 0)
                    ? fluencyRepToMasteryCheck(
                        activeStage.playbook.fluencyReps![fluencyRepIndex]
                      )
                    : activeStage.playbook.masteryCheck
              }
              fluencyProgress={
                !activePaperCheckpoint &&
                activeView === "STAGE" &&
                (activeStage.playbook.fluencyReps?.length ?? 0) > 0 &&
                fluencyRepIndex <
                  (activeStage.playbook.fluencyReps?.length ?? 0) &&
                !refereeResult.activeMisconception &&
                (!refereeResult.requiresBoardGoal ||
                  (refereeResult.boardGoalReached && hasCheckedBoard))
                  ? {
                      index: fluencyRepIndex,
                      total: activeStage.playbook.fluencyReps!.length,
                      prompt:
                        activeStage.playbook.fluencyReps![fluencyRepIndex]
                          .prompt,
                    }
                  : null
              }
              key2Ready={
                activePaperCheckpoint
                  ? paperReady
                  : activeView === "STAGE" &&
                    !refereeResult.activeMisconception &&
                    (!refereeResult.requiresBoardGoal ||
                      (refereeResult.boardGoalReached && hasCheckedBoard))
              }
              triedOptionIds={triedOptionIds}
              onSelectOption={handleSelectMasteryOption}
              onCheckBoard={handleCheckMyBoard}
              onHelp={handleRequestHelp}
              onMic={handleToggleMic}
              onSubmit={(t) => handleImmediateStudentInput(t)}
              onReplay={() => {
                unlockSharedAudio();
                if (activeView === "INTRO" && !activePaperCheckpoint) {
                  playIntroBeat(introBeatIndex);
                } else {
                  speakText(currentSpeech);
                }
              }}
              isIntroView={activeView === "INTRO" && !activePaperCheckpoint}
              introKind={activeCartridge.introLesson?.type}
              introComprehensionCheck={
                activeCartridge.introLesson?.type === "HUMAN_VIDEO" ||
                activeCartridge.introLesson?.type === "THEATER_BUNDLE"
                  ? activeCartridge.introLesson.comprehensionCheck
                  : undefined
              }
              introCheckPassed={introCheckPassed}
              triedIntroOptionIds={triedIntroOptionIds}
              onSelectIntroOption={handleSelectIntroOption}
              introExitLabel={
                hasStartedPracticeRef.current
                  ? `Back to Stage ${stageNumber} →`
                  : "Start Practice →"
              }
              onIntroExit={() => exitIntroToStage()}
              onIntroInteractionStart={pauseActiveIntroPlayback}
              videoPeekSec={activeVideoPeekSec}
              onOpenVideoPeek={(sec) => {
                abortInFlightRequestsAndAudio();
                setActiveVideoPeekSec(sec);
                setIsVideoPeekOpen(true);
              }}
              showSkipButton={canSkipStage}
              onSkipStage={handleSkipStage}
              micFeedback={micFeedback}
            />

            {/* Quiet Coach Pill (Telemetry tucked behind Parent/Admin Mode) */}
            {(showQuietCoachNote || isAdminMode) && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-2 text-[11px] font-bold text-slate-400">
                <span>{showQuietCoachNote ? `💡 ${coachNote}` : ""}</span>
                {isAdminMode && (
                  <div className="flex items-center gap-3 font-mono">
                    <span>🔊 {voiceEngineUsed}</span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                      {providerUsed}
                    </span>
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>
      </section>

      {isVideoPeekOpen &&
        activeVideoPeekSec !== undefined &&
        activeView === "STAGE" &&
        (activeCartridge.introLesson?.type === "HUMAN_VIDEO" ||
          activeCartridge.introLesson?.type === "THEATER_BUNDLE") && (
          <VideoPeekPip
            intro={activeCartridge.introLesson}
            peekSec={activeVideoPeekSec}
            muted={isVoiceMuted}
            onClose={() => setIsVideoPeekOpen(false)}
          />
        )}

      {/* Kid-Friendly Learner Switcher Modal */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={closeProfileModal}
        profiles={profiles}
        activeProfileId={activeProfile.id}
        tracks={allowedTracks}
        onSelectProfile={(id) => switchToChildWorkspace(id)}
        onOpenParentHub={() => flushActiveStageElapsedTime()}
      />
    </main>
  );
}

export default function StudentStudioPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-[100dvh] canvas-dot-grid flex items-center justify-center p-6">
          <div className="rounded-[28px] bg-white px-8 py-6 text-center tactile-card space-y-2">
            <div className="text-3xl">🧭</div>
            <p className="text-sm font-black text-slate-700">
              Loading WonderMath Studio...
            </p>
          </div>
        </main>
      }
    >
      <StudentStudioContent />
    </Suspense>
  );
}
