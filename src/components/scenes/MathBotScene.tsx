"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Frac, FractionBar, SceneHeader, TapHint } from "@/components/visuals";
import type { SceneProps } from "./JiuJitsuScene";

/** Stage 4 — Teach it back: fix Math Bot's 1/3 + 1/6 = 2/9 glitch. */
export function MathBotScene({ board, update, onAction }: SceneProps) {
  const fixed = board.mathBotFixed;
  const sliced = board.botThirdSliced;

  const sliceThird = () => {
    if (fixed) return;
    const next = !sliced;
    update({ botThirdSliced: next });
    onAction(
      next
        ? "Sliced Math Bot's 1/3 piece down the middle — it became 2/6, the same size pieces as the 1/6"
        : "Put Math Bot's third back together into 1/3"
    );
  };

  return (
    <div className="w-full max-w-4xl space-y-6">
      <SceneHeader emoji="🤖" title="Boss challenge: Teach Math Bot!" subtitle="He added straight across… explain what went wrong" />

      <div className="flex flex-col items-center gap-6 md:flex-row md:items-center">
        <MathBot happy={fixed} />

        {/* Whiteboard */}
        <div className="relative flex-1 w-full rounded-[28px] bg-white p-6 md:p-8 tactile-card">
          <div className="absolute -top-3 left-8 rounded-full bg-slate-800 px-3 py-1 text-xs font-black uppercase tracking-wider text-white">
            Math Bot&apos;s whiteboard
          </div>

          <div className="flex min-h-[120px] items-center justify-center">
            <AnimatePresence mode="wait">
              {!fixed ? (
                <motion.div
                  key="wrong"
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="relative flex items-center gap-4 text-slate-800"
                >
                  <Frac n={1} d={3} size="xl" className="text-purple-600" />
                  <span className="text-4xl font-black">+</span>
                  <Frac n={1} d={6} size="xl" className="text-orange-500" />
                  <span className="text-4xl font-black">=</span>
                  <Frac n={2} d={9} size="xl" className="text-rose-500" />
                  <motion.div
                    initial={{ scale: 2.5, opacity: 0, rotate: -30 }}
                    animate={{ scale: 1, opacity: 1, rotate: -14 }}
                    transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.4 }}
                    className="absolute -right-8 -top-6 rounded-xl border-4 border-rose-500 bg-white/90 px-3 py-1 text-xl font-black tracking-widest text-rose-500"
                  >
                    ERROR
                  </motion.div>
                </motion.div>
              ) : (
                <motion.div
                  key="right"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: "spring", stiffness: 200, damping: 16 }}
                  className="relative flex flex-wrap items-center justify-center gap-3 md:gap-4 text-slate-800"
                >
                  <Frac n={2} d={6} size="xl" className="text-purple-600" />
                  <span className="text-4xl font-black">+</span>
                  <Frac n={1} d={6} size="xl" className="text-orange-500" />
                  <span className="text-4xl font-black">=</span>
                  <Frac n={3} d={6} size="xl" className="text-emerald-600" />
                  <span className="text-3xl font-black text-slate-400">=</span>
                  <Frac n={1} d={2} size="xl" className="text-emerald-600" />
                  <motion.div
                    initial={{ scale: 2.5, opacity: 0, rotate: 20 }}
                    animate={{ scale: 1, opacity: 1, rotate: 10 }}
                    transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.3 }}
                    className="absolute -right-6 -top-8 rounded-xl border-4 border-emerald-500 bg-white/90 px-3 py-1 text-lg font-black tracking-widest text-emerald-600"
                  >
                    FIXED ✓
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Visual pieces */}
          <div className="mt-6 space-y-3">
            <div className="flex items-center gap-3">
              <span className="w-12 shrink-0 text-right text-purple-600">
                <Frac n={sliced || fixed ? 2 : 1} d={sliced || fixed ? 6 : 3} />
              </span>
              <div className="relative flex-1">
                <FractionBar
                  pieces={sliced || fixed ? 6 : 3}
                  filled={sliced || fixed ? 2 : 1}
                  color="purple"
                  height={56}
                  onTap={!fixed ? sliceThird : undefined}
                  highlight={board.showMathBotKnifeHint && !sliced && !fixed}
                />
                {board.showMathBotKnifeHint && !sliced && !fixed && <TapHint label="Cut the third in half!" />}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-12 shrink-0 text-right text-orange-500">
                <Frac n={1} d={6} />
              </span>
              <div className="flex-1">
                <FractionBar pieces={6} filled={1} color="orange" height={56} />
              </div>
            </div>
          </div>

          {!fixed && (
            <p className="mt-5 text-center text-sm md:text-base font-bold text-slate-500">
              🎤 Tell Math Bot out loud what he did wrong — and how to fix it!
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function MathBot({ happy }: { happy: boolean }) {
  return (
    <div className="relative">
      {!happy && (
        <>
          <motion.span
            className="absolute -left-2 top-6 text-2xl"
            animate={{ opacity: [0, 1, 0], y: [0, -10, -20] }}
            transition={{ repeat: Infinity, duration: 1.2 }}
          >
            ⚡
          </motion.span>
          <motion.span
            className="absolute -right-1 top-14 text-xl"
            animate={{ opacity: [0, 1, 0], y: [0, -10, -20] }}
            transition={{ repeat: Infinity, duration: 1.2, delay: 0.6 }}
          >
            ⚡
          </motion.span>
        </>
      )}
      {happy && (
        <motion.span
          className="absolute -right-2 top-0 text-3xl"
          initial={{ scale: 0 }}
          animate={{ scale: [0, 1.3, 1], rotate: [0, 20, 0] }}
        >
          💖
        </motion.span>
      )}
      <motion.svg
        viewBox="0 0 160 200"
        className="h-52 w-44"
        animate={happy ? { y: [0, -14, 0], rotate: [0, -4, 4, 0] } : { y: [0, -5, 0], x: [0, -1.5, 1.5, 0] }}
        transition={{ repeat: Infinity, duration: happy ? 1.4 : 2.6 }}
      >
        <line x1="80" y1="14" x2="80" y2="36" stroke="#94A3B8" strokeWidth="5" strokeLinecap="round" />
        <motion.circle
          cx="80"
          cy="12"
          r="9"
          fill={happy ? "#10B981" : "#F43F5E"}
          animate={{ opacity: [1, 0.35, 1] }}
          transition={{ repeat: Infinity, duration: happy ? 1.6 : 0.5 }}
        />
        <rect x="22" y="36" width="116" height="84" rx="28" fill="#E0E7FF" stroke="#6366F1" strokeWidth="5" />
        <rect x="36" y="50" width="88" height="56" rx="18" fill="#1E1B4B" />
        <motion.ellipse
          cx="62"
          cy="72"
          rx="9"
          ry="11"
          fill="#67E8F9"
          style={{ originX: "62px", originY: "72px" }}
          animate={{ scaleY: [1, 1, 0.1, 1] }}
          transition={{ repeat: Infinity, duration: 3.2, times: [0, 0.88, 0.94, 1] }}
        />
        <motion.ellipse
          cx="98"
          cy="72"
          rx="9"
          ry="11"
          fill="#67E8F9"
          style={{ originX: "98px", originY: "72px" }}
          animate={{ scaleY: [1, 1, 0.1, 1] }}
          transition={{ repeat: Infinity, duration: 3.2, times: [0, 0.88, 0.94, 1] }}
        />
        <path
          d={happy ? "M62 90 Q80 104 98 90" : "M64 97 Q80 86 96 97"}
          stroke="#67E8F9"
          strokeWidth="5"
          fill="none"
          strokeLinecap="round"
        />
        <rect x="44" y="126" width="72" height="58" rx="20" fill="#C7D2FE" stroke="#6366F1" strokeWidth="5" />
        <circle cx="80" cy="155" r="10" fill={happy ? "#10B981" : "#F59E0B"} />
        <line x1="44" y1="140" x2="18" y2={happy ? "112" : "162"} stroke="#6366F1" strokeWidth="7" strokeLinecap="round" />
        <line x1="116" y1="140" x2="142" y2={happy ? "112" : "128"} stroke="#6366F1" strokeWidth="7" strokeLinecap="round" />
      </motion.svg>
    </div>
  );
}
