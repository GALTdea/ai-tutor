"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { BUILT_IN_CARTRIDGES } from "@/cartridges";
import {
  createInitialPrimitiveState,
  PrimitiveBoardState,
  StageSpec,
  TutorCartridge,
  TutorTurnResponse,
  VisualActionType,
} from "@/lib/cartridge/schema";
import { evaluateReferee } from "@/lib/cartridge/referee";
import { loadCustomCartridges } from "@/lib/cartridge/libraryStore";
import { normalizeMathForSpeech } from "@/lib/speech";
import { PrimitiveStageRenderer } from "@/components/PrimitiveStageRenderer";
import { ModuleLibraryModal } from "@/components/ModuleLibraryModal";
import { TutorDock } from "@/components/TutorDock";
import confetti from "canvas-confetti";
import { BookOpen, RotateCcw, KeyRound, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const ROLLING_BATCH_MS = 1800;
const MILESTONE_BATCH_MS = 650;

export default function Home() {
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
    BUILT_IN_CARTRIDGES[0].stages[0].pedagogy.initialSpeech
  );
  const [coachNote, setCoachNote] = useState<string | undefined>(
    BUILT_IN_CARTRIDGES[0].stages[0].pedagogy.coachNote
  );

  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [isLoadingTutor, setIsLoadingTutor] = useState(false);

  // Key Settings & Library Modal
  const [customCartridges, setCustomCartridges] = useState<TutorCartridge[]>([]);
  const [showLibraryModal, setShowLibraryModal] = useState(false);
  const [geminiKey, setGeminiKey] = useState("");
  const [openaiKey, setOpenaiKey] = useState("");
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [providerUsed, setProviderUsed] = useState<string>(
    "Scripted Socratic Engine"
  );

  const allCartridges = useMemo(
    () => [...BUILT_IN_CARTRIDGES, ...customCartridges],
    [customCartridges]
  );

  const quickSwitchCartridges = useMemo(() => {
    const base = allCartridges.slice(0, 3);
    if (
      !base.some((c) => c.manifest.id === activeCartridge.manifest.id)
    ) {
      return [activeCartridge, ...base.slice(0, 2)];
    }
    return base;
  }, [allCartridges, activeCartridge]);

  // Refs for audio, abort controllers, and Action Batcher
  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const progressAnimRef = useRef<number | null>(null);
  const isSpeakingRef = useRef(false);

  const tutorAbortRef = useRef<AbortController | null>(null);
  const voiceAbortRef = useRef<AbortController | null>(null);
  const pendingActionsRef = useRef<string[]>([]);
  const batchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Latest-state refs so async Action Batcher flushes never read stale closures
  const activeCartridgeRef = useRef(activeCartridge);
  const activeStageRef = useRef(activeStage);
  const primitiveStateRef = useRef(primitiveState);
  const messagesRef = useRef(messages);
  const keysRef = useRef({ geminiKey, openaiKey });

  activeCartridgeRef.current = activeCartridge;
  activeStageRef.current = activeStage;
  primitiveStateRef.current = primitiveState;
  messagesRef.current = messages;
  keysRef.current = { geminiKey, openaiKey };

  // Load saved keys and custom cartridges from localStorage on mount & start intro
  useEffect(() => {
    if (typeof window !== "undefined") {
      setCustomCartridges(loadCustomCartridges());
      const savedGemini = localStorage.getItem("GEMINI_KEY") || "";
      const savedOpenai = localStorage.getItem("OPENAI_KEY") || "";
      if (savedGemini) setGeminiKey(savedGemini);
      if (savedOpenai) setOpenaiKey(savedOpenai);

      const timer = setTimeout(() => {
        speakText(
          BUILT_IN_CARTRIDGES[0].stages[0].pedagogy.initialSpeech,
          savedOpenai,
          savedGemini
        );
      }, 600);

      return () => {
        clearTimeout(timer);
        if (batchTimerRef.current) clearTimeout(batchTimerRef.current);
        abortInFlightRequestsAndAudio();
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopAudioPlayback = () => {
    isSpeakingRef.current = false;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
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

  const abortInFlightRequestsAndAudio = () => {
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

  const speakText = async (
    rawText: string,
    overrideOpenai?: string,
    overrideGemini?: string
  ) => {
    if (!rawText) return;

    stopAudioPlayback();
    if (voiceAbortRef.current) {
      voiceAbortRef.current.abort();
    }
    const controller = new AbortController();
    voiceAbortRef.current = controller;

    isSpeakingRef.current = true;
    setIsPlayingAudio(true);
    setAudioProgress(0);

    const activeOpenai = (overrideOpenai ?? keysRef.current.openaiKey).trim();
    const activeGemini = (overrideGemini ?? keysRef.current.geminiKey).trim();
    const voice = activeCartridgeRef.current.tutorPersona.voice || "coral";

    // 1. Try backend high-fidelity TTS (OpenAI or Gemini)
    if (activeOpenai || activeGemini) {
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

        if (controller.signal.aborted) return;

        if (res.ok) {
          const contentType = res.headers.get("content-type") || "";
          if (contentType.includes("audio")) {
            const blob = await res.blob();
            if (controller.signal.aborted) return;

            const url = URL.createObjectURL(blob);
            const audio = new Audio(url);
            audioRef.current = audio;

            audio.ontimeupdate = () => {
              if (audio.duration) {
                setAudioProgress(audio.currentTime / audio.duration);
              }
            };
            audio.onended = () => {
              isSpeakingRef.current = false;
              setIsPlayingAudio(false);
              setAudioProgress(1);
              URL.revokeObjectURL(url);
            };
            audio.onerror = () => {
              URL.revokeObjectURL(url);
              if (!controller.signal.aborted) {
                fallbackBrowserTTS(rawText);
              }
            };

            await audio.play();
            return;
          }
        }
      } catch (e: any) {
        if (e?.name === "AbortError") return;
        console.warn("TTS API failed, falling back to browser:", e);
      }
    }

    if (!controller.signal.aborted) {
      fallbackBrowserTTS(rawText);
    }
  };

  const fallbackBrowserTTS = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      isSpeakingRef.current = false;
      setIsPlayingAudio(false);
      return;
    }
    const clean = normalizeMathForSpeech(text);
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.rate = 1.0;
    utterance.pitch = 1.08;

    const voices = window.speechSynthesis.getVoices();
    const friendlyVoice = voices.find(
      (v) =>
        v.lang.startsWith("en") &&
        (v.name.includes("Samantha") ||
          v.name.includes("Victoria") ||
          v.name.includes("Karen") ||
          v.name.includes("Natural"))
    );
    if (friendlyVoice) utterance.voice = friendlyVoice;

    const approxDurationMs = Math.max(1600, clean.split(/\s+/).length * 360);
    const start = performance.now();
    const tick = () => {
      if (!isSpeakingRef.current) return;
      const elapsed = performance.now() - start;
      const frac = Math.min(1, elapsed / approxDurationMs);
      setAudioProgress(frac);
      if (frac < 1) {
        progressAnimRef.current = requestAnimationFrame(tick);
      }
    };
    progressAnimRef.current = requestAnimationFrame(tick);

    utterance.onend = () => {
      isSpeakingRef.current = false;
      setIsPlayingAudio(false);
      setAudioProgress(1);
    };
    utterance.onerror = () => {
      isSpeakingRef.current = false;
      setIsPlayingAudio(false);
      setAudioProgress(1);
    };
    window.speechSynthesis.speak(utterance);
  };

  // Push-to-Talk Mic with Live Interim Speech Display
  const handleToggleMic = () => {
    if (typeof window === "undefined") return;

    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert(
        "Speech recognition isn't available in this browser. You can click 'Type instead' below!"
      );
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    try {
      abortInFlightRequestsAndAudio();

      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang =
        activeCartridgeRef.current.tutorPersona.language || "en-US";

      recognition.onstart = () => {
        setIsListening(true);
        setInterimText("");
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

      recognition.onerror = () => {
        setIsListening(false);
        setInterimText("");
      };
      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  // Applies a validated VisualAction or stage change onto PrimitiveBoardState
  const applyTutorOutcome = (data: TutorTurnResponse) => {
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

    if (targetStageNumber !== currentStage.stageNumber) {
      const nextStageObj =
        cartridge.stages.find((s) => s.stageNumber === targetStageNumber) ||
        currentStage;
      const freshNextState = createInitialPrimitiveState(nextStageObj);
      stageNumberRef.current = nextStageObj.stageNumber;
      primitiveStateRef.current = freshNextState;
      setStageNumber(nextStageObj.stageNumber);
      setPrimitiveState(freshNextState);
    } else {
      setPrimitiveState((prev) => {
        let next = prev;
        if (prev.primitive === "FRACTION_BAR_SLICER") {
          switch (action) {
            case "SHOW_TWO_SIXTHS_COMPARISON":
              next = { ...prev, showMisconceptionComparison: true };
              break;
            case "HIGHLIGHT_SLICE_TOOL":
              next = { ...prev, showMisconceptionComparison: false };
              break;
            case "SLICE_BAR_A_TO_FOURTHS":
              next = { ...prev, barASubdivisions: 2 };
              break;
            case "COMBINE_INTO_TARGET":
            case "COMBINE_BOWLS":
              next = { ...prev, combinedInTarget: true };
              break;
            case "SHOW_RED_GUIDE_WIRE":
              next = { ...prev, showAlignmentWire: true };
              break;
            case "ALIGN_BOWLS_TO_SIXTHS":
              next = {
                ...prev,
                barASubdivisions: 3,
                barBSubdivisions: 2,
                showAlignmentWire: false,
              };
              break;
          }
        } else if (prev.primitive === "BOSS_ERROR_WHITEBOARD") {
          switch (action) {
            case "SHOW_MATH_BOT_KNIFE_HINT":
              next = { ...prev, showSliceHint: true };
              break;
            case "FIX_MATH_BOT_WHITEBOARD":
              next = {
                ...prev,
                fixed: true,
                pieceSliced: true,
                showSliceHint: false,
              };
              break;
          }
        }
        primitiveStateRef.current = next;
        return next;
      });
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

  const stageNumberRef = useRef(stageNumber);
  stageNumberRef.current = stageNumber;

  const sendTutorTurn = async (inputText: string) => {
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
        setCoachNote(data.coachNote);
        if (data.usedProvider) setProviderUsed(data.usedProvider);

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

  // Host Action Batcher: buffers rapid manipulations (~1.8s rolling, ~650ms on milestone)
  const queueScreenAction = (summary: string) => {
    abortInFlightRequestsAndAudio();
    pendingActionsRef.current.push(summary);

    if (batchTimerRef.current) {
      clearTimeout(batchTimerRef.current);
    }

    const latestReferee = evaluateReferee(
      activeStageRef.current,
      primitiveStateRef.current
    );
    const delayMs =
      latestReferee.boardGoalReached || latestReferee.activeMisconception
        ? MILESTONE_BATCH_MS
        : ROLLING_BATCH_MS;

    batchTimerRef.current = setTimeout(() => {
      batchTimerRef.current = null;
      const actions = pendingActionsRef.current.splice(0);
      if (actions.length === 0) return;

      const batchedText =
        actions.length === 1
          ? `[Student action on screen: ${actions[0]}]`
          : `[Student actions on screen: ${actions
              .map((a, idx) => `${idx + 1}. ${a}`)
              .join(" -> ")}]`;

      sendTutorTurn(batchedText);
    }, delayMs);
  };

  const handleImmediateStudentInput = (inputText: string) => {
    if (batchTimerRef.current) {
      clearTimeout(batchTimerRef.current);
      batchTimerRef.current = null;
    }
    const queuedActions = pendingActionsRef.current.splice(0);
    const combinedInput =
      queuedActions.length > 0 && !inputText.startsWith("[Student action")
        ? `[Recent board actions: ${queuedActions.join(" -> ")}] ${inputText}`
        : inputText;

    sendTutorTurn(combinedInput);
  };

  const handleUpdateBoardState = (partial: Partial<PrimitiveBoardState>) => {
    setPrimitiveState((prev) => {
      const next = { ...prev, ...partial } as PrimitiveBoardState;
      primitiveStateRef.current = next;
      return next;
    });
  };

  const resetToStage = (cartridge: TutorCartridge, targetStageNum: number) => {
    if (batchTimerRef.current) {
      clearTimeout(batchTimerRef.current);
      batchTimerRef.current = null;
    }
    pendingActionsRef.current = [];
    abortInFlightRequestsAndAudio();

    const targetStage =
      cartridge.stages.find((s) => s.stageNumber === targetStageNum) ||
      cartridge.stages[0];
    const freshState = createInitialPrimitiveState(targetStage);

    activeCartridgeRef.current = cartridge;
    stageNumberRef.current = targetStage.stageNumber;
    primitiveStateRef.current = freshState;
    messagesRef.current = [];

    setActiveCartridge(cartridge);
    setStageNumber(targetStage.stageNumber);
    setPrimitiveState(freshState);
    setMessages([]);
    setCurrentSpeech(targetStage.pedagogy.initialSpeech);
    setCoachNote(targetStage.pedagogy.coachNote);
    speakText(targetStage.pedagogy.initialSpeech);
  };

  const handleSaveKeys = () => {
    localStorage.setItem("GEMINI_KEY", geminiKey.trim());
    localStorage.setItem("OPENAI_KEY", openaiKey.trim());
    setShowKeyModal(false);
  };

  return (
    <main className="min-h-screen canvas-dot-grid flex flex-col justify-between overflow-x-hidden">
      {/* Top Studio Header */}
      <header className="w-full px-4 pt-4 md:px-8">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          {/* Dynamic Cartridge Badge */}
          <div className="flex items-center gap-3">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-2xl text-xl font-black text-amber-950 tactile-card"
              style={{
                background: "linear-gradient(135deg, #FDE68A 0%, #F59E0B 100%)",
              }}
            >
              {activeCartridge.manifest.icon}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg md:text-xl font-black tracking-tight text-slate-800">
                  {activeCartridge.manifest.title}
                </h1>
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-black text-amber-800">
                  {activeCartridge.manifest.gradeLevel}
                </span>
              </div>
              <p className="text-xs font-bold text-slate-400">
                {activeCartridge.manifest.subtitle}
              </p>
            </div>
          </div>

          {/* Dynamic Module Switcher + Stage Stepper */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <div className="flex items-center rounded-2xl bg-white/80 p-1 tactile-card">
              {quickSwitchCartridges.map((cartridge) => {
                const isSelected =
                  cartridge.manifest.id === activeCartridge.manifest.id;
                const shortLabel =
                  cartridge.manifest.id === "oranges"
                    ? "Oranges"
                    : cartridge.manifest.id === "bars"
                    ? "Bars"
                    : cartridge.manifest.title.split(":")[0].slice(0, 14);
                return (
                  <button
                    key={cartridge.manifest.id}
                    onClick={() =>
                      resetToStage(cartridge, cartridge.stages[0].stageNumber)
                    }
                    className={`rounded-xl px-2.5 py-1.5 text-xs font-black transition-all cursor-pointer ${
                      isSelected
                        ? "bg-indigo-500 text-white shadow-sm"
                        : "text-slate-400 hover:text-slate-600"
                    }`}
                  >
                    {cartridge.manifest.icon} {shortLabel}
                  </button>
                );
              })}
            </div>

            {/* Dynamic Stage Stepper */}
            <div className="flex items-center gap-1.5 md:gap-2">
              {activeCartridge.stages.map((s) => {
                const active = stageNumber === s.stageNumber;
                const done = stageNumber > s.stageNumber;
                return (
                  <button
                    key={s.id}
                    onClick={() => resetToStage(activeCartridge, s.stageNumber)}
                    className={`flex h-10 items-center gap-1.5 rounded-2xl px-3 text-xs md:text-sm font-black transition-all cursor-pointer ${
                      active
                        ? "tactile-btn-primary text-white scale-105"
                        : done
                        ? "tactile-btn-emerald text-white"
                        : "tactile-card text-slate-400 hover:text-slate-600"
                    }`}
                  >
                    {done ? <Check className="h-4 w-4 stroke-[3]" /> : s.stageNumber}
                    <span className="hidden sm:inline">{s.tabLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowLibraryModal(true)}
              title="Browse, import, or export .tutor.json modules"
              className="flex h-10 items-center gap-1.5 rounded-2xl bg-white px-3 text-xs font-black text-slate-700 tactile-card hover:bg-slate-50 cursor-pointer"
            >
              <BookOpen className="h-4 w-4 text-indigo-500" />
              <span className="hidden sm:inline">Library</span>
              <span className="rounded-full bg-indigo-100 px-1.5 py-0.5 text-[10px] font-black text-indigo-700">
                {allCartridges.length}
              </span>
            </button>
            <button
              onClick={() => setShowKeyModal(true)}
              title="Configure API Keys"
              className="flex h-10 items-center gap-1.5 rounded-2xl bg-white px-3 text-xs font-black text-slate-700 tactile-card hover:bg-slate-50 cursor-pointer"
            >
              <KeyRound className="h-4 w-4 text-amber-500" />
              <span className="hidden sm:inline">Keys</span>
            </button>
            <button
              onClick={() =>
                resetToStage(
                  activeCartridge,
                  activeCartridge.stages[0].stageNumber
                )
              }
              title="Reset module"
              className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-slate-600 tactile-card hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Interactive Stage Area */}
      <section className="flex flex-1 items-center justify-center px-4 py-6 md:py-8">
        <AnimatePresence mode="wait">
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
              onUpdateState={handleUpdateBoardState}
              onAction={queueScreenAction}
              onImmediateAction={(summary) =>
                handleImmediateStudentInput(`[Student action on screen: ${summary}]`)
              }
            />
          </motion.div>
        </AnimatePresence>
      </section>

      {/* Bottom Tutor Dock */}
      <footer className="w-full pb-6 pt-2">
        <TutorDock
          speech={currentSpeech}
          progress={audioProgress}
          speaking={isPlayingAudio}
          thinking={isLoadingTutor}
          listening={isListening}
          interim={interimText}
          onMic={handleToggleMic}
          onSubmit={(t) => handleImmediateStudentInput(t)}
          onReplay={() => speakText(currentSpeech)}
        />

        {/* Quiet Coach Pill & Engine badge */}
        <div className="mx-auto mt-2 flex max-w-4xl items-center justify-between px-6 text-[11px] font-bold text-slate-400">
          <span>{coachNote ? `💡 ${coachNote}` : ""}</span>
          <span className="flex items-center gap-1.5 font-mono">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            {providerUsed}
          </span>
        </div>
      </footer>

      {/* Module Library Modal */}
      <ModuleLibraryModal
        isOpen={showLibraryModal}
        onClose={() => setShowLibraryModal(false)}
        builtInCartridges={BUILT_IN_CARTRIDGES}
        customCartridges={customCartridges}
        activeCartridgeId={activeCartridge.manifest.id}
        onSelectCartridge={(cartridge) =>
          resetToStage(cartridge, cartridge.stages[0].stageNumber)
        }
        onCustomCartridgesChange={(updated) => {
          setCustomCartridges(updated);
          const stillExists = [...BUILT_IN_CARTRIDGES, ...updated].some(
            (c) => c.manifest.id === activeCartridge.manifest.id
          );
          if (!stillExists) {
            resetToStage(
              BUILT_IN_CARTRIDGES[0],
              BUILT_IN_CARTRIDGES[0].stages[0].stageNumber
            );
          }
        }}
      />

      {/* Keys Modal */}
      {showKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[28px] bg-white p-6 tactile-card space-y-4">
            <div className="flex items-center justify-between border-b-2 border-[#E7E2D8] pb-3">
              <h3 className="flex items-center gap-2 text-lg font-black text-slate-800">
                <KeyRound className="h-5 w-5 text-amber-500" />
                API Keys
              </h3>
              <button
                onClick={() => setShowKeyModal(false)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs font-semibold text-slate-500 leading-relaxed">
              Add your OpenAI or Gemini key to hear <strong>real human-like voices</strong> and talk with live AI! Keys are saved locally in your browser.
            </p>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-black uppercase tracking-wider text-slate-600">
                  OpenAI Key (Expressive Voice TTS + GPT-4o-mini)
                </label>
                <input
                  type="password"
                  value={openaiKey}
                  onChange={(e) => setOpenaiKey(e.target.value)}
                  placeholder="sk-..."
                  className="w-full rounded-xl border-2 border-[#E7E2D8] px-3 py-2 text-sm font-mono text-slate-800 outline-none focus:border-indigo-400"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-black uppercase tracking-wider text-slate-600">
                  Gemini Key (Gemini 2.5 Flash + Native Aoede Voice)
                </label>
                <input
                  type="password"
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full rounded-xl border-2 border-[#E7E2D8] px-3 py-2 text-sm font-mono text-slate-800 outline-none focus:border-indigo-400"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowKeyModal(false)}
                className="rounded-xl px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveKeys}
                className="tactile-btn-primary rounded-xl px-5 py-2 text-xs font-black text-white"
              >
                Save Keys
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
