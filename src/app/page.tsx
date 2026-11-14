"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  BoardState,
  ModuleId,
  ORANGE_STAGE_METADATA,
  StageNumber,
  STAGE_METADATA,
  getInitialBoardState,
  getInitialOrangePieces,
  TutorResponse,
} from "@/lib/lessonPrompt";
import { normalizeMathForSpeech } from "@/lib/speech";
import { FractionSortingPlate } from "@/components/scenes/FractionSortingPlate";
import { JiuJitsuScene } from "@/components/scenes/JiuJitsuScene";
import { WaterBowlScene } from "@/components/scenes/WaterBowlScene";
import { MathBotScene } from "@/components/scenes/MathBotScene";
import { TutorDock } from "@/components/TutorDock";
import confetti from "canvas-confetti";
import { RotateCcw, KeyRound, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function Home() {
  const [boardState, setBoardState] = useState<BoardState>(
    getInitialBoardState(1)
  );
  const [messages, setMessages] = useState<
    { role: "user" | "assistant"; content: string }[]
  >([]);
  const [currentSpeech, setCurrentSpeech] = useState<string>(
    ORANGE_STAGE_METADATA[1].initialSpeech
  );
  const [coachNote, setCoachNote] = useState<string | undefined>(
    "Submodule 1: Like-Size Grouping"
  );

  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [isLoadingTutor, setIsLoadingTutor] = useState(false);

  // Key Settings
  const [geminiKey, setGeminiKey] = useState("");
  const [openaiKey, setOpenaiKey] = useState("");
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [providerUsed, setProviderUsed] = useState<string>(
    "Scripted Socratic Engine"
  );

  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const progressAnimRef = useRef<number | null>(null);

  // Load saved keys from localStorage on mount & start intro
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedGemini = localStorage.getItem("GEMINI_KEY") || "";
      const savedOpenai = localStorage.getItem("OPENAI_KEY") || "";
      if (savedGemini) setGeminiKey(savedGemini);
      if (savedOpenai) setOpenaiKey(savedOpenai);

      const timer = setTimeout(() => {
        speakText(ORANGE_STAGE_METADATA[1].initialSpeech, savedOpenai, savedGemini);
      }, 600);

      return () => clearTimeout(timer);
    }
  }, []);

  const speakText = async (
    rawText: string,
    overrideOpenai?: string,
    overrideGemini?: string
  ) => {
    if (!rawText) return;

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (progressAnimRef.current) {
      cancelAnimationFrame(progressAnimRef.current);
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    setIsPlayingAudio(true);
    setAudioProgress(0);

    const activeOpenai = (overrideOpenai ?? openaiKey).trim();
    const activeGemini = (overrideGemini ?? geminiKey).trim();

    // 1. Try backend high-fidelity TTS (OpenAI gpt-4o-mini-tts/nova or Gemini Aoede)
    if (activeOpenai || activeGemini) {
      try {
        const res = await fetch("/api/voice", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: rawText,
            openaiKey: activeOpenai,
            geminiKey: activeGemini,
            voice: "coral",
          }),
        });

        if (res.ok) {
          const contentType = res.headers.get("content-type") || "";
          if (contentType.includes("audio")) {
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            const audio = new Audio(url);
            audioRef.current = audio;

            audio.ontimeupdate = () => {
              if (audio.duration) {
                setAudioProgress(audio.currentTime / audio.duration);
              }
            };
            audio.onended = () => {
              setIsPlayingAudio(false);
              setAudioProgress(1);
            };
            audio.onerror = () => {
              fallbackBrowserTTS(rawText);
            };

            await audio.play();
            return;
          }
        }
      } catch (e) {
        console.warn("TTS API failed, falling back to browser:", e);
      }
    }

    // 2. Fallback to browser SpeechSynthesis (with normalized math words)
    fallbackBrowserTTS(rawText);
  };

  const fallbackBrowserTTS = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setIsPlayingAudio(false);
      return;
    }
    const clean = normalizeMathForSpeech(text);
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.rate = 1.0;
    utterance.pitch = 1.08;

    // Pick a natural English voice if present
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

    // Fake smooth progress for karaoke readout
    const approxDurationMs = Math.max(1600, clean.split(/\s+/).length * 360);
    const start = performance.now();
    const tick = () => {
      const elapsed = performance.now() - start;
      const frac = Math.min(1, elapsed / approxDurationMs);
      setAudioProgress(frac);
      if (frac < 1 && isPlayingAudio) {
        progressAnimRef.current = requestAnimationFrame(tick);
      }
    };
    progressAnimRef.current = requestAnimationFrame(tick);

    utterance.onend = () => {
      setIsPlayingAudio(false);
      setAudioProgress(1);
    };
    utterance.onerror = () => {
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
      alert("Speech recognition isn't available in this browser. You can click 'Type instead' below!");
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    try {
      if (audioRef.current) audioRef.current.pause();
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      setIsPlayingAudio(false);

      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = "en-US";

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
          handleSendStudentInput(transcript);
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

  // Socratic Turn: Send child's input or screen action to AI
  const handleSendStudentInput = async (
    inputText: string,
    overrideBoard?: BoardState
  ) => {
    const currentBoard = overrideBoard || boardState;
    const newMessages = [
      ...messages,
      { role: "user" as const, content: inputText },
    ];
    setMessages(newMessages);
    setIsLoadingTutor(true);

    try {
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: newMessages,
          boardState: currentBoard,
          geminiKey,
          openaiKey,
          provider: geminiKey ? "gemini" : openaiKey ? "openai" : "gemini",
        }),
      });

      if (res.ok) {
        const data: TutorResponse & { usedProvider?: string } = await res.json();
        setCurrentSpeech(data.speech);
        setCoachNote(data.coachNote);
        if (data.usedProvider) setProviderUsed(data.usedProvider);

        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.speech },
        ]);

        speakText(data.speech);
        applyVisualAction(data.visualAction, data.stage, data.celebrate);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingTutor(false);
    }
  };

  const applyVisualAction = (
    action: string,
    nextStage: StageNumber,
    celebrate?: boolean
  ) => {
    setBoardState((prev) => {
      const updated: BoardState = { ...prev, stage: nextStage };

      switch (action) {
        case "SHOW_TWO_SIXTHS_COMPARISON":
          updated.showTwoSixthsComparison = true;
          break;
        case "HIGHLIGHT_SLICE_TOOL":
          updated.showTwoSixthsComparison = false;
          break;
        case "SLICE_BAR_A_TO_FOURTHS":
          updated.barASubdivisions = 2;
          break;
        case "COMBINE_INTO_TARGET":
          updated.combinedInTarget = true;
          break;
        case "SHOW_RED_GUIDE_WIRE":
          updated.showRedGuideWire = true;
          break;
        case "ALIGN_BOWLS_TO_SIXTHS":
          updated.bowlTopSubdivisions = 3;
          updated.bowlBottomSubdivisions = 2;
          updated.showRedGuideWire = false;
          break;
        case "COMBINE_BOWLS":
          updated.bowlCombined = true;
          break;
        case "SHOW_MATH_BOT_KNIFE_HINT":
          updated.showMathBotKnifeHint = true;
          break;
        case "FIX_MATH_BOT_WHITEBOARD":
          updated.mathBotFixed = true;
          updated.botThirdSliced = true;
          updated.showMathBotKnifeHint = false;
          updated.lessonCompleted = true;
          break;
        case "ADVANCE_STAGE":
          if (prev.moduleId === "oranges") {
            updated.pieces = getInitialOrangePieces(nextStage);
            updated.selectedPieceId = null;
          } else if (nextStage === 3) {
            updated.bowlTopSubdivisions = 1;
            updated.bowlBottomSubdivisions = 1;
          }
          break;
      }
      return updated;
    });

    if (celebrate) {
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

  const handleSwitchModule = (nextModule: ModuleId) => {
    const fresh = getInitialBoardState(1, nextModule);
    setBoardState(fresh);
    setMessages([]);
    const speech =
      nextModule === "oranges"
        ? ORANGE_STAGE_METADATA[1].initialSpeech
        : STAGE_METADATA[1].initialSpeech;
    setCurrentSpeech(speech);
    setCoachNote(
      nextModule === "oranges"
        ? "Submodule 1: Like-Size Grouping"
        : "Socratic Hook: Intuition of same-size pieces"
    );
    speakText(speech);
  };

  const handleReset = () => {
    const fresh = getInitialBoardState(1, boardState.moduleId);
    setBoardState(fresh);
    setMessages([]);
    const speech =
      boardState.moduleId === "oranges"
        ? ORANGE_STAGE_METADATA[1].initialSpeech
        : STAGE_METADATA[1].initialSpeech;
    setCurrentSpeech(speech);
    setCoachNote(
      boardState.moduleId === "oranges"
        ? "Submodule 1: Like-Size Grouping"
        : "Socratic Hook: Intuition of same-size pieces"
    );
    speakText(speech);
  };

  const handleSaveKeys = () => {
    localStorage.setItem("GEMINI_KEY", geminiKey.trim());
    localStorage.setItem("OPENAI_KEY", openaiKey.trim());
    setShowKeyModal(false);
  };

  const sceneProps = {
    board: boardState,
    update: (u: Partial<BoardState>) => setBoardState((p) => ({ ...p, ...u })),
    onAction: (summary: string) =>
      handleSendStudentInput(`[Student action on screen: ${summary}]`),
  };

  return (
    <main className="min-h-screen canvas-dot-grid flex flex-col justify-between overflow-x-hidden">
      {/* Top Studio Header */}
      <header className="w-full px-4 pt-4 md:px-8">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          {/* Logo / Badge */}
          <div className="flex items-center gap-3">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-2xl text-xl font-black text-amber-950 tactile-card"
              style={{
                background: "linear-gradient(135deg, #FDE68A 0%, #F59E0B 100%)",
              }}
            >
              ½
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg md:text-xl font-black tracking-tight text-slate-800">
                  WonderMath
                </h1>
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-black text-amber-800">
                  5th Grade
                </span>
              </div>
              <p className="text-xs font-bold text-slate-400">
                Fraction Addition Studio
              </p>
            </div>
          </div>

          {/* Module Switcher + Stepper */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {/* Compact Module Switcher */}
            <div className="flex items-center rounded-2xl bg-white/80 p-1 tactile-card">
              <button
                onClick={() => handleSwitchModule("oranges")}
                className={`rounded-xl px-2.5 py-1.5 text-xs font-black transition-all cursor-pointer ${
                  boardState.moduleId === "oranges"
                    ? "bg-amber-400 text-amber-950 shadow-sm"
                    : "text-slate-400 hover:text-slate-600"
                }`}
              >
                🍊 Oranges
              </button>
              <button
                onClick={() => handleSwitchModule("bars")}
                className={`rounded-xl px-2.5 py-1.5 text-xs font-black transition-all cursor-pointer ${
                  boardState.moduleId === "bars"
                    ? "bg-indigo-500 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-600"
                }`}
              >
                🥋 Bars
              </button>
            </div>

            {/* Stepper */}
            <div className="flex items-center gap-1.5 md:gap-2">
              {(boardState.moduleId === "oranges"
                ? ([1, 2, 3] as StageNumber[])
                : ([1, 2, 3, 4] as StageNumber[])
              ).map((step) => {
                const active = boardState.stage === step;
                const done = boardState.stage > step;
                const label =
                  boardState.moduleId === "oranges"
                    ? ORANGE_STAGE_METADATA[step as 1 | 2 | 3].tabLabel
                    : step === 1
                    ? "Puzzle"
                    : step === 2
                    ? "Slice"
                    : step === 3
                    ? "Bowls"
                    : "Math Bot";
                return (
                  <button
                    key={step}
                    onClick={() => {
                      if (boardState.moduleId === "oranges") {
                        const orangeStep = step as 1 | 2 | 3;
                        setBoardState((p) => ({
                          ...p,
                          stage: orangeStep,
                          pieces: getInitialOrangePieces(orangeStep),
                          selectedPieceId: null,
                        }));
                        setCurrentSpeech(
                          ORANGE_STAGE_METADATA[orangeStep].initialSpeech
                        );
                        speakText(
                          ORANGE_STAGE_METADATA[orangeStep].initialSpeech
                        );
                      } else {
                        setBoardState((p) => ({ ...p, stage: step }));
                        setCurrentSpeech(STAGE_METADATA[step].initialSpeech);
                        speakText(STAGE_METADATA[step].initialSpeech);
                      }
                    }}
                    className={`flex h-10 items-center gap-1.5 rounded-2xl px-3 text-xs md:text-sm font-black transition-all cursor-pointer ${
                      active
                        ? "tactile-btn-primary text-white scale-105"
                        : done
                        ? "tactile-btn-emerald text-white"
                        : "tactile-card text-slate-400 hover:text-slate-600"
                    }`}
                  >
                    {done ? <Check className="h-4 w-4 stroke-[3]" /> : step}
                    <span className="hidden sm:inline">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowKeyModal(true)}
              title="Configure API Keys"
              className="flex h-10 items-center gap-1.5 rounded-2xl bg-white px-3 text-xs font-black text-slate-700 tactile-card hover:bg-slate-50"
            >
              <KeyRound className="h-4 w-4 text-amber-500" />
              <span className="hidden sm:inline">Keys</span>
            </button>
            <button
              onClick={handleReset}
              title="Reset sprint"
              className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-slate-600 tactile-card hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Interactive Stage Area */}
      <section className="flex flex-1 items-center justify-center px-4 py-6 md:py-8">
        <AnimatePresence mode="wait">
          {boardState.moduleId === "oranges" ? (
            <motion.div
              key={`oranges-${boardState.stage}`}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.25 }}
              className="w-full flex justify-center"
            >
              <FractionSortingPlate {...sceneProps} />
            </motion.div>
          ) : boardState.stage === 1 || boardState.stage === 2 ? (
            <motion.div
              key="jiujitsu"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.25 }}
              className="w-full flex justify-center"
            >
              <JiuJitsuScene {...sceneProps} />
            </motion.div>
          ) : boardState.stage === 3 ? (
            <motion.div
              key="bowls"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.25 }}
              className="w-full flex justify-center"
            >
              <WaterBowlScene {...sceneProps} />
            </motion.div>
          ) : (
            <motion.div
              key="mathbot"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.25 }}
              className="w-full flex justify-center"
            >
              <MathBotScene {...sceneProps} />
            </motion.div>
          )}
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
          onSubmit={(t) => handleSendStudentInput(t)}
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
