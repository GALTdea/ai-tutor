"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MasteryCheck } from "@/lib/cartridge/schema";
import {
  Mic,
  RotateCcw,
  Keyboard,
  Send,
  Sparkles,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  CheckCircle2,
  SkipForward,
} from "lucide-react";

interface TutorDockProps {
  speech: string;
  progress: number; // 0..1 how much of the speech has been spoken/revealed
  speaking: boolean;
  thinking: boolean;
  listening: boolean;
  interim: string;
  muted: boolean;
  showCheckBoardButton?: boolean;
  masteryCheck?: MasteryCheck;
  fluencyProgress?: { index: number; total: number; prompt: string } | null;
  key2Ready?: boolean;
  triedOptionIds?: string[];
  onSelectOption?: (optionId: string) => void;
  onCheckBoard: () => void;
  onHelp: () => void;
  onMic: () => void;
  onSubmit: (text: string) => void;
  onReplay: () => void;
  isIntroView?: boolean;
  introKind?: "AI_STORYBOARD" | "HUMAN_VIDEO";
  introComprehensionCheck?: MasteryCheck;
  introCheckPassed?: boolean;
  triedIntroOptionIds?: string[];
  onSelectIntroOption?: (optionId: string) => void;
  isIntroPaused?: boolean;
  isAutoplayBlocked?: boolean;
  canGoPrevBeat?: boolean;
  hasMoreBeats?: boolean;
  introExitLabel?: string;
  onIntroPrev?: () => void;
  onIntroNext?: () => void;
  onIntroTogglePlay?: () => void;
  onIntroExit?: () => void;
  onIntroInteractionStart?: () => void;
  videoPeekSec?: number;
  onOpenVideoPeek?: (sec: number) => void;
  showSkipButton?: boolean;
  onSkipStage?: () => void;
}

export function TutorDock({
  speech,
  progress,
  speaking,
  thinking,
  listening,
  interim,
  muted,
  showCheckBoardButton = true,
  masteryCheck = { type: "OPEN_SOCRATIC" },
  fluencyProgress = null,
  key2Ready = false,
  triedOptionIds = [],
  onSelectOption,
  onCheckBoard,
  onHelp,
  onMic,
  onSubmit,
  onReplay,
  isIntroView = false,
  introKind = "AI_STORYBOARD",
  introComprehensionCheck,
  introCheckPassed = false,
  triedIntroOptionIds = [],
  onSelectIntroOption,
  isIntroPaused = false,
  isAutoplayBlocked = false,
  canGoPrevBeat = false,
  hasMoreBeats = false,
  introExitLabel = "Start Practice ->",
  onIntroPrev,
  onIntroNext,
  onIntroTogglePlay,
  onIntroExit,
  onIntroInteractionStart,
  videoPeekSec,
  onOpenVideoPeek,
  showSkipButton = false,
  onSkipStage,
}: TutorDockProps) {
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState("");

  const showIntroMultipleChoice =
    isIntroView &&
    introKind === "HUMAN_VIDEO" &&
    !introCheckPassed &&
    introComprehensionCheck?.type === "MULTIPLE_CHOICE";
  const showIntroShortInput =
    isIntroView &&
    introKind === "HUMAN_VIDEO" &&
    !introCheckPassed &&
    introComprehensionCheck?.type === "SHORT_INPUT";

  const showMultipleChoice =
    (!isIntroView && key2Ready && masteryCheck.type === "MULTIPLE_CHOICE") ||
    showIntroMultipleChoice;
  const activeMcOptions = showIntroMultipleChoice
    ? introComprehensionCheck?.type === "MULTIPLE_CHOICE"
      ? introComprehensionCheck.options
      : []
    : masteryCheck.type === "MULTIPLE_CHOICE"
      ? masteryCheck.options
      : [];
  const activeTriedIds = showIntroMultipleChoice
    ? triedIntroOptionIds
    : triedOptionIds;
  const activeOnSelectOption = showIntroMultipleChoice
    ? onSelectIntroOption
    : onSelectOption;

  const showShortInput =
    (!isIntroView && key2Ready && masteryCheck.type === "SHORT_INPUT") ||
    showIntroShortInput;
  const showInlineKeyboard = typing || muted || showShortInput;
  const hideLargeMic = showMultipleChoice || showShortInput || muted;

  const words = speech.split(/\s+/).filter(Boolean);
  const revealed = speaking
    ? Math.max(1, Math.ceil(progress * words.length))
    : words.length;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSubmit(text.trim());
    setText("");
  };

  return (
    <div className="w-full">
      <div className="flex flex-col gap-3 rounded-[28px] border-2 border-[#E7E2D8] bg-[#FCFBF8]/95 p-4 md:p-5 shadow-sm">
        {/* Coach Mia Header Row */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <TutorAvatar
              speaking={speaking && !muted}
              thinking={thinking}
              listening={listening}
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-slate-800">
                  Coach Mia
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                    listening
                      ? "bg-rose-100 text-rose-700"
                      : thinking
                        ? "bg-amber-100 text-amber-800"
                        : speaking && !muted
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-indigo-100 text-indigo-700"
                  }`}
                >
                  {listening
                    ? "Listening"
                    : thinking
                      ? "Thinking"
                      : speaking && !muted
                        ? "Speaking"
                        : isIntroView
                          ? "Lesson Guide"
                          : "Socratic Coach"}
                </span>
              </div>
              <p className="text-[11px] font-semibold text-slate-400">
                {isIntroView
                  ? "Ask a question anytime"
                  : "Check work, ask for a hint, or explain why"}
              </p>
            </div>
          </div>

          {!muted && !(isIntroView && introKind === "HUMAN_VIDEO") && (
            <button
              onClick={onReplay}
              title="Say it again"
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-400 hover:bg-slate-50 hover:text-slate-700 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Speech bubble */}
        <div className="relative w-full min-w-0">
          <div className="relative rounded-[24px] bg-white px-5 py-4 tactile-card">
            <AnimatePresence mode="wait">
              {listening ? (
                <motion.div
                  key="listen"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="min-h-[52px]"
                >
                  <div className="text-xs font-black uppercase tracking-widest text-rose-500">
                    I&apos;m listening…
                  </div>
                  <p className="mt-1 text-base md:text-lg font-bold text-slate-700">
                    {interim || (
                      <span className="text-slate-300">
                        Say your answer out loud!
                      </span>
                    )}
                  </p>
                </motion.div>
              ) : thinking ? (
                <motion.div
                  key="think"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex min-h-[52px] items-center gap-2"
                >
                  {[0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      className="h-2.5 w-2.5 rounded-full bg-amber-400"
                      animate={{ y: [0, -8, 0] }}
                      transition={{
                        repeat: Infinity,
                        duration: 0.8,
                        delay: i * 0.15,
                      }}
                    />
                  ))}
                  <span className="ml-2 text-sm font-bold text-slate-400">
                    Hmm, let me think…
                  </span>
                </motion.div>
              ) : (
                <motion.p
                  key={speech}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="min-h-[52px] text-base md:text-[17px] font-bold leading-snug text-slate-800"
                >
                  {words.map((w, i) => (
                    <span
                      key={i}
                      className={`transition-colors duration-200 ${
                        i < revealed ? "text-slate-800" : "text-slate-300"
                      }`}
                    >
                      {w}{" "}
                    </span>
                  ))}
                </motion.p>
              )}
            </AnimatePresence>

            {/* Diagnostic Multiple-Choice Pills (Key 2 OR HUMAN_VIDEO comprehensionCheck) */}
            {showMultipleChoice && activeMcOptions.length > 0 && (
              <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3">
                {showIntroMultipleChoice &&
                introComprehensionCheck?.type === "MULTIPLE_CHOICE" ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-indigo-700">
                      Quick Check
                    </span>
                    {introComprehensionCheck.question && (
                      <p className="text-sm md:text-base font-black text-slate-800">
                        {introComprehensionCheck.question}
                      </p>
                    )}
                  </div>
                ) : fluencyProgress ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-indigo-700">
                      Quick Check {fluencyProgress.index + 1} of{" "}
                      {fluencyProgress.total}
                    </span>
                    <p className="text-sm md:text-base font-black text-slate-800">
                      {fluencyProgress.prompt}
                    </p>
                  </div>
                ) : (
                  masteryCheck.type === "MULTIPLE_CHOICE" &&
                  masteryCheck.question && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-indigo-700">
                        Check-In
                      </span>
                      <p className="text-sm md:text-base font-black text-slate-800">
                        {masteryCheck.question}
                      </p>
                    </div>
                  )
                )}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {activeMcOptions.map((opt, idx) => {
                    const alreadyTried = activeTriedIds.includes(opt.id);
                    const letter = String.fromCharCode(65 + idx);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={alreadyTried || thinking}
                        onClick={() => activeOnSelectOption?.(opt.id)}
                        className={`flex items-center gap-2.5 rounded-2xl border-2 px-4 py-3 text-left text-sm font-black transition-all ${
                          alreadyTried
                            ? "border-rose-200 bg-rose-50/70 text-rose-400 line-through opacity-65 cursor-not-allowed"
                            : "border-indigo-200 bg-indigo-50/70 text-slate-800 hover:border-indigo-400 hover:bg-indigo-100/80 active:scale-[0.98] cursor-pointer shadow-sm"
                        }`}
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-xs font-black ${
                            alreadyTried
                              ? "bg-rose-200 text-rose-700"
                              : "bg-indigo-600 text-white"
                          }`}
                        >
                          {letter}
                        </span>
                        <span className="leading-snug">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {showIntroShortInput &&
            introComprehensionCheck?.type === "SHORT_INPUT" &&
            introComprehensionCheck.question ? (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-indigo-700">
                  Quick Check
                </span>
                <p className="text-sm md:text-base font-black text-slate-800">
                  {introComprehensionCheck.question}
                </p>
              </div>
            ) : !isIntroView && showShortInput && fluencyProgress ? (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-indigo-700">
                  Quick Check {fluencyProgress.index + 1} of{" "}
                  {fluencyProgress.total}
                </span>
                <p className="text-sm md:text-base font-black text-slate-800">
                  {fluencyProgress.prompt}
                </p>
              </div>
            ) : !isIntroView &&
              showShortInput &&
              masteryCheck.type === "SHORT_INPUT" &&
              masteryCheck.question ? (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-indigo-700">
                  Check-In
                </span>
                <p className="text-sm md:text-base font-black text-slate-800">
                  {masteryCheck.question}
                </p>
              </div>
            ) : null}

            {isIntroView && introKind === "HUMAN_VIDEO" && introCheckPassed && (
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                <span>Quick Check Complete — Ready for Practice!</span>
              </div>
            )}
          </div>

          {/* Inline Keyboard Input (prominent when SHORT_INPUT, Voice Silenced, or Type Instead is active) */}
          {showInlineKeyboard && (
            <form onSubmit={submit} className="mt-3 flex w-full gap-2 pl-1">
              <input
                autoFocus={typing || showShortInput}
                value={text}
                onFocus={() => {
                  if (isIntroView) onIntroInteractionStart?.();
                }}
                onChange={(e) => setText(e.target.value)}
                placeholder={
                  showIntroShortInput &&
                  introComprehensionCheck?.type === "SHORT_INPUT"
                    ? introComprehensionCheck.placeholder ||
                      "Type your quick-check answer or ask a question..."
                    : showShortInput && masteryCheck.type === "SHORT_INPUT"
                      ? masteryCheck.placeholder ||
                        "Type your answer (e.g. 4/4 or 1)..."
                      : isIntroView
                        ? "Ask Coach Mia a question about this lesson..."
                        : "Type your answer or ask “why?”"
                }
                className="flex-1 rounded-2xl border-2 border-indigo-200 bg-white px-4 py-2.5 text-sm md:text-base font-semibold text-slate-800 shadow-sm outline-none placeholder:text-slate-300 focus:border-indigo-500"
              />
              <button
                type="submit"
                disabled={!text.trim() || thinking}
                className="tactile-btn-primary flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-black text-white disabled:opacity-40 cursor-pointer"
              >
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">Send</span>
              </button>
              {hideLargeMic && (
                <button
                  type="button"
                  onClick={onMic}
                  title={listening ? "Stop listening" : "Dictate with voice"}
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 transition-colors cursor-pointer ${
                    listening
                      ? "border-rose-400 bg-rose-500 text-white animate-pulse"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Mic className="h-5 w-5" />
                </button>
              )}
            </form>
          )}

          {/* Action Bar: Stage 0 Intro Playback OR Check My Work + Help/Hint + Silence Voice */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {isIntroView ? (
              introKind === "HUMAN_VIDEO" ? (
                <button
                  type="button"
                  onClick={onIntroExit}
                  className="tactile-btn-emerald flex items-center gap-1 rounded-xl px-4 py-1.5 text-xs font-black text-white shadow-sm cursor-pointer transition-colors"
                >
                  <span>{introExitLabel}</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onIntroPrev}
                    disabled={!canGoPrevBeat}
                    className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-black text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Prev
                  </button>

                  {!muted && (
                    <button
                      type="button"
                      onClick={onIntroTogglePlay}
                      className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-black cursor-pointer transition-colors ${
                        isAutoplayBlocked || isIntroPaused
                          ? "bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm"
                          : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {isAutoplayBlocked ? (
                        <>
                          <Play className="h-3.5 w-3.5 fill-current" />
                          Play Lesson
                        </>
                      ) : isIntroPaused ? (
                        <>
                          <Play className="h-3.5 w-3.5 fill-current" />
                          Resume
                        </>
                      ) : (
                        <>
                          <Pause className="h-3.5 w-3.5" />
                          Pause
                        </>
                      )}
                    </button>
                  )}

                  {hasMoreBeats && (
                    <button
                      type="button"
                      onClick={onIntroNext}
                      className={`flex items-center gap-1 rounded-xl px-3.5 py-1.5 text-xs font-black cursor-pointer transition-colors ${
                        muted || isIntroPaused || isAutoplayBlocked
                          ? "tactile-btn-primary text-white shadow-sm"
                          : "border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                      }`}
                    >
                      <span>Next Beat</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onIntroExit}
                    className={`flex items-center gap-1 rounded-xl px-3.5 py-1.5 text-xs font-black cursor-pointer transition-colors ${
                      !hasMoreBeats
                        ? "tactile-btn-emerald text-white shadow-sm"
                        : "border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                    }`}
                  >
                    <span>{introExitLabel}</span>
                  </button>
                </>
              )
            ) : (
              showCheckBoardButton && (
                <>
                  <button
                    type="button"
                    onClick={onCheckBoard}
                    disabled={thinking}
                    className="tactile-btn-primary flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black text-white disabled:opacity-50 cursor-pointer transition-colors"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Check My Work
                  </button>
                  <button
                    type="button"
                    onClick={onHelp}
                    disabled={thinking}
                    className="flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs font-black text-amber-800 hover:bg-amber-100 disabled:opacity-50 cursor-pointer transition-colors"
                  >
                    <HelpCircle className="h-3.5 w-3.5 text-amber-600" />
                    Help / Hint
                  </button>
                  {videoPeekSec !== undefined && onOpenVideoPeek && (
                    <button
                      type="button"
                      onClick={() => onOpenVideoPeek(videoPeekSec)}
                      className="flex items-center gap-1.5 rounded-xl bg-rose-50 border border-rose-200 px-3 py-1.5 text-xs font-black text-rose-700 hover:bg-rose-100 cursor-pointer transition-colors"
                    >
                      <Play className="h-3.5 w-3.5 fill-current text-rose-600" />
                      <span>
                        Peek at {Math.floor(videoPeekSec / 60)}:
                        {String(videoPeekSec % 60).padStart(2, "0")}
                      </span>
                    </button>
                  )}
                  {showSkipButton && onSkipStage && (
                    <button
                      type="button"
                      onClick={onSkipStage}
                      disabled={thinking}
                      title="Skip this challenge for now"
                      className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white/80 px-2.5 py-1.5 text-xs font-bold text-slate-400 hover:bg-white hover:text-slate-700 disabled:opacity-50 cursor-pointer transition-colors"
                    >
                      <span>Skip</span>
                      <SkipForward className="h-3 w-3" />
                    </button>
                  )}
                </>
              )
            )}

            {!showInlineKeyboard && (
              <button
                onClick={() => {
                  if (isIntroView) onIntroInteractionStart?.();
                  setTyping(true);
                }}
                className="flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <Keyboard className="h-4 w-4" />{" "}
                {isIntroView ? "Ask Coach" : "Type instead"}
              </button>
            )}

            {showMultipleChoice && !showInlineKeyboard && (
              <button
                type="button"
                onClick={onMic}
                title={listening ? "Stop listening" : "Talk instead"}
                className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold cursor-pointer ${
                  listening
                    ? "border-rose-400 bg-rose-500 text-white"
                    : "border-slate-200 bg-white/80 text-slate-600 hover:bg-white"
                }`}
              >
                <Mic className="h-3.5 w-3.5" />
                <span>{listening ? "Listening…" : "Talk"}</span>
              </button>
            )}
          </div>
        </div>

        {/* Large Push-to-Talk Mic (shown in OPEN_SOCRATIC mode when voice is active) */}
        {!hideLargeMic && (
          <div className="flex flex-col items-center gap-1.5 pt-1">
            <motion.button
              onClick={onMic}
              whileTap={{ scale: 0.92 }}
              className={`relative flex h-16 w-16 items-center justify-center rounded-full text-white cursor-pointer ${
                listening
                  ? "bg-rose-500 shadow-[0_6px_0_#BE123C]"
                  : "tactile-btn-primary"
              }`}
              aria-label={listening ? "Stop listening" : "Talk"}
            >
              {listening && (
                <motion.span
                  className="absolute inset-0 rounded-full bg-rose-400"
                  animate={{ scale: [1, 1.45], opacity: [0.6, 0] }}
                  transition={{ repeat: Infinity, duration: 1.2 }}
                />
              )}
              {listening ? (
                <div className="relative flex h-7 items-center gap-1">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <motion.span
                      key={i}
                      className="w-1.5 rounded-full bg-white"
                      animate={{ height: [8, 24, 10, 20, 8] }}
                      transition={{
                        repeat: Infinity,
                        duration: 0.9,
                        delay: i * 0.1,
                      }}
                    />
                  ))}
                </div>
              ) : (
                <Mic className="relative h-7 w-7" />
              )}
            </motion.button>
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
              {listening ? "Tap to stop" : "Tap to talk"}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function TutorAvatar({
  speaking,
  thinking,
  listening,
}: {
  speaking: boolean;
  thinking: boolean;
  listening: boolean;
}) {
  return (
    <div className="relative shrink-0">
      {speaking && (
        <motion.span
          className="absolute inset-0 rounded-full bg-amber-300"
          animate={{ scale: [1, 1.35], opacity: [0.55, 0] }}
          transition={{ repeat: Infinity, duration: 1.1 }}
        />
      )}
      <motion.div
        animate={
          thinking
            ? { rotate: [0, -8, 8, 0] }
            : listening
            ? { scale: [1, 1.05, 1] }
            : { y: [0, -3, 0] }
        }
        transition={{ repeat: Infinity, duration: thinking ? 1.2 : 2.6 }}
        className="relative flex h-12 w-12 md:h-14 md:w-14 items-center justify-center rounded-full"
        style={{
          background:
            "radial-gradient(circle at 35% 30%, #FFE29A, #FBBF24 55%, #F59E0B)",
          boxShadow: "0 6px 0 #D97706, 0 10px 24px rgba(245,158,11,0.35)",
        }}
      >
        <svg viewBox="0 0 80 80" className="h-full w-full">
          {/* eyes */}
          <motion.g
            animate={{ scaleY: [1, 1, 0.1, 1] }}
            transition={{
              repeat: Infinity,
              duration: 3.6,
              times: [0, 0.9, 0.95, 1],
            }}
            style={{ originY: "34px" }}
          >
            <ellipse
              cx="29"
              cy="34"
              rx="4.5"
              ry={listening ? 6.5 : 5.5}
              fill="#3B2A10"
            />
            <ellipse
              cx="51"
              cy="34"
              rx="4.5"
              ry={listening ? 6.5 : 5.5}
              fill="#3B2A10"
            />
            <circle cx="30.5" cy="32" r="1.5" fill="#fff" />
            <circle cx="52.5" cy="32" r="1.5" fill="#fff" />
          </motion.g>
          {/* cheeks */}
          <circle cx="20" cy="46" r="5" fill="#F97316" opacity="0.35" />
          <circle cx="60" cy="46" r="5" fill="#F97316" opacity="0.35" />
          {/* mouth */}
          {speaking ? (
            <motion.ellipse
              cx="40"
              cy="52"
              rx="8"
              fill="#3B2A10"
              animate={{ ry: [2, 6, 3, 7, 2] }}
              transition={{ repeat: Infinity, duration: 0.6 }}
            />
          ) : (
            <path
              d="M31 50 Q40 58 49 50"
              stroke="#3B2A10"
              strokeWidth="3.5"
              fill="none"
              strokeLinecap="round"
            />
          )}
        </svg>
      </motion.div>
    </div>
  );
}
