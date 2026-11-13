"use client";

import React from "react";
import { motion, AnimatePresence, LayoutGroup } from "framer-motion";
import { BoardState } from "@/lib/lessonPrompt";
import { FractionBar, Frac, TapHint, SceneHeader, pieceStyle } from "@/components/visuals";

export interface SceneProps {
  board: BoardState;
  update: (u: Partial<BoardState>) => void;
  onAction: (summary: string) => void;
}

/** Stages 1 & 2 — Jiu-Jitsu training: 1/2 + 1/4. */
export function JiuJitsuScene({ board, update, onAction }: SceneProps) {
  const stage = board.stage;
  const aPieces = 2 * board.barASubdivisions;
  const aFilled = board.barASubdivisions;
  const canSlice = stage === 2 && !board.combinedInTarget;
  const matched = aPieces === 4;

  const sliceA = () => {
    if (!canSlice) return;
    const next = board.barASubdivisions >= 4 ? 1 : board.barASubdivisions + 1;
    update({ barASubdivisions: next });
    onAction(
      next === 1
        ? "Put the blue bar back together into one big half"
        : `Sliced the blue bar so it now has ${2 * next} equal pieces — the blue part is ${next}/${2 * next}`
    );
  };

  const toggleCombine = () => {
    const next = !board.combinedInTarget;
    update({ combinedInTarget: next });
    onAction(
      next
        ? `Pushed the blue ${aFilled}/${aPieces} and the orange 1/4 together into the total bar`
        : "Took the pieces back out of the total bar"
    );
  };

  return (
    <LayoutGroup>
      <div className="w-full max-w-3xl space-y-6">
        <SceneHeader
          emoji="🥋"
          title="Training time on the mat"
          subtitle={stage === 1 ? "How much did you train today in all?" : "Make every piece the same size!"}
        />

        {/* Morning */}
        <div className="space-y-2">
          <RowLabel icon="☀️" title="Morning Jiu-Jitsu" colorClass="text-blue-600">
            <Frac n={aFilled} d={aPieces} size="md" />
            <span className="text-slate-400 font-semibold text-sm">hour</span>
          </RowLabel>
          <div className="relative">
            <FractionBar
              pieces={aPieces}
              filled={aFilled}
              color="blue"
              height={76}
              onTap={canSlice ? sliceA : undefined}
              highlight={canSlice && !matched}
              ghostFilled={board.combinedInTarget}
              layoutIdPrefix="a"
            />
            {canSlice && !matched && <TapHint />}
          </div>
        </div>

        {/* Afternoon */}
        <div className="space-y-2">
          <RowLabel icon="🌇" title="Afternoon drills" colorClass="text-orange-600">
            <Frac n={1} d={4} size="md" />
            <span className="text-slate-400 font-semibold text-sm">hour</span>
          </RowLabel>
          <FractionBar
            pieces={4}
            filled={1}
            color="orange"
            height={76}
            ghostFilled={board.combinedInTarget}
            layoutIdPrefix="b"
          />
        </div>

        {/* Total tray */}
        <div className="rounded-[28px] border-[3px] border-dashed border-[#D9D2C3] bg-white/60 p-4 md:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-base font-black text-slate-700">🧺 Total training time</span>
            <EquationReadout board={board} aPieces={aPieces} aFilled={aFilled} matched={matched} />
          </div>

          <div className="relative h-[76px] rounded-[20px] bg-[#F4F0E8] p-1 shadow-[inset_0_3px_6px_rgba(0,0,0,0.07)]">
            <div className="flex h-full w-full">
              {board.combinedInTarget && (
                <>
                  {Array.from({ length: aFilled }).map((_, i) => (
                    <div key={`ta-${aPieces}-${i}`} className="h-full p-[2px]" style={{ width: `${100 / aPieces}%` }}>
                      <motion.div
                        layoutId={`a-${i}`}
                        transition={{ type: "spring", stiffness: 220, damping: 24 }}
                        className="flex h-full w-full items-center justify-center rounded-[14px] text-white"
                        style={pieceStyle("blue")}
                      >
                        <Frac n={1} d={aPieces} className="drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]" />
                      </motion.div>
                    </div>
                  ))}
                  <div className="h-full p-[2px]" style={{ width: "25%" }}>
                    <motion.div
                      layoutId="b-0"
                      transition={{ type: "spring", stiffness: 220, damping: 24 }}
                      className="flex h-full w-full items-center justify-center rounded-[14px] text-white"
                      style={pieceStyle("orange")}
                    >
                      <Frac n={1} d={4} className="drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]" />
                    </motion.div>
                  </div>
                </>
              )}
            </div>

            {/* Fourths grid lights up once the pieces match */}
            {board.combinedInTarget && matched &&
              [25, 50, 75].map((p, idx) => (
                <motion.div
                  key={p}
                  initial={{ scaleY: 0, opacity: 0 }}
                  animate={{ scaleY: 1, opacity: 1 }}
                  transition={{ delay: 0.4 + idx * 0.1 }}
                  className="absolute top-0 bottom-0 w-[3px] -translate-x-1/2 rounded-full bg-emerald-400 shadow-[0_0_10px_#34D399]"
                  style={{ left: `${p}%` }}
                />
              ))}

            {!board.combinedInTarget && (
              <div className="absolute inset-0 flex items-center justify-center text-sm md:text-base font-bold text-slate-400">
                Empty… push the pieces in to see!
              </div>
            )}
          </div>

          {/* Misconception visual: is it really 2/6? */}
          <AnimatePresence>
            {board.showTwoSixthsComparison && <TwoSixthsCheck />}
          </AnimatePresence>

          <div className="mt-5 flex justify-center">
            <button
              onClick={toggleCombine}
              className="tactile-btn-amber rounded-2xl px-6 py-3 text-base font-black text-amber-950"
            >
              {board.combinedInTarget ? "↩︎ Take them apart" : "👐 Push them together"}
            </button>
          </div>
        </div>
      </div>
    </LayoutGroup>
  );
}

function RowLabel({
  icon,
  title,
  colorClass,
  children,
}: {
  icon: string;
  title: string;
  colorClass: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between px-1">
      <span className={`flex items-center gap-2 text-base font-black ${colorClass}`}>
        <span className="text-xl">{icon}</span>
        {title}
      </span>
      <span className={`flex items-center gap-1.5 ${colorClass}`}>{children}</span>
    </div>
  );
}

function EquationReadout({
  board,
  aPieces,
  aFilled,
  matched,
}: {
  board: BoardState;
  aPieces: number;
  aFilled: number;
  matched: boolean;
}) {
  const done = board.combinedInTarget && matched;
  return (
    <motion.div
      layout
      className={`flex items-center gap-2 rounded-2xl px-4 py-2 text-lg font-black ${
        done ? "bg-emerald-100 text-emerald-700" : "bg-white text-slate-700 tactile-card"
      }`}
    >
      <span className="text-blue-600"><Frac n={aFilled} d={aPieces} /></span>
      <span>+</span>
      <span className="text-orange-600"><Frac n={1} d={4} /></span>
      <span>=</span>
      {done ? (
        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring" }}>
          <Frac n={3} d={4} />
        </motion.span>
      ) : (
        <motion.span
          animate={{ scale: [1, 1.15, 1] }}
          transition={{ repeat: Infinity, duration: 1.6 }}
          className="text-amber-500"
        >
          ?
        </motion.span>
      )}
    </motion.div>
  );
}

function TwoSixthsCheck() {
  return (
    <motion.div
      initial={{ opacity: 0, height: 0, marginTop: 0 }}
      animate={{ opacity: 1, height: "auto", marginTop: 16 }}
      exit={{ opacity: 0, height: 0, marginTop: 0 }}
      className="overflow-hidden"
    >
      <div className="rounded-3xl border-2 border-rose-200 bg-rose-50 p-4">
        <p className="mb-3 text-sm md:text-base font-black text-rose-600">🤔 Hmm… is it really 2/6? Let's compare!</p>
        <div className="relative space-y-2">
          <div className="flex items-center gap-3">
            <span className="w-16 shrink-0 text-right text-blue-600"><Frac n={1} d={2} /></span>
            <FractionBar pieces={2} filled={1} color="blue" height={44} showLabels={false} />
          </div>
          <div className="flex items-center gap-3">
            <span className="w-16 shrink-0 text-right text-rose-600"><Frac n={2} d={6} /></span>
            <FractionBar pieces={6} filled={2} color="rose" height={44} showLabels={false} />
          </div>
          {/* The "half" line */}
          <div
            className="pointer-events-none absolute top-[-6px] bottom-[-6px] w-[3px] rounded-full bg-slate-800/70"
            style={{ left: "calc(4rem + 0.75rem + (100% - 4rem - 0.75rem) / 2)" }}
          />
        </div>
        <p className="mt-3 text-sm font-bold text-rose-500">
          2/6 doesn&apos;t even reach the half line… but we <em>added</em> time! 😮
        </p>
      </div>
    </motion.div>
  );
}
