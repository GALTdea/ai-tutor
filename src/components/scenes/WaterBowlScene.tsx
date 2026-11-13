"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Frac, SceneHeader, PIECE_COLORS, PieceColor } from "@/components/visuals";
import type { SceneProps } from "./JiuJitsuScene";

const BOWL_H = 220; // outer height in px
const BORDER = 5; // glass thickness in px
const INNER_H = BOWL_H - BORDER * 2;

/** Stage 3 — Choco's water bowls: 1/2 + 1/3 → 3/6 + 2/6 = 5/6. */
export function WaterBowlScene({ board, update, onAction }: SceneProps) {
  const topParts = 2 * board.bowlTopSubdivisions;
  const botParts = 3 * board.bowlBottomSubdivisions;
  const topFilled = board.bowlTopSubdivisions;
  const botFilled = board.bowlBottomSubdivisions;
  const matched = topParts === botParts;

  const setTop = (v: number) => {
    if (v < 1 || v > 4 || board.bowlCombined) return;
    update({ bowlTopSubdivisions: v, showRedGuideWire: false });
    onAction(`Cut the "before walk" bowl into ${2 * v} equal parts (now ${v}/${2 * v}); the other bowl has ${botParts} parts`);
  };
  const setBot = (v: number) => {
    if (v < 1 || v > 4 || board.bowlCombined) return;
    update({ bowlBottomSubdivisions: v, showRedGuideWire: false });
    onAction(`Cut the "after walk" bowl into ${3 * v} equal parts (now ${v}/${3 * v}); the other bowl has ${topParts} parts`);
  };

  const pour = () => {
    if (!matched) return;
    update({ bowlCombined: !board.bowlCombined });
    onAction(
      board.bowlCombined
        ? "Emptied the total bowl"
        : `Poured both bowls together: ${topFilled}/${topParts} blue plus ${botFilled}/${botParts} green`
    );
  };

  return (
    <div className="w-full max-w-4xl space-y-6">
      <SceneHeader emoji="🐶" title="Choco's water bowls" subtitle="Cut both bowls until their lines match up!" />

      <div className="flex flex-col items-center gap-8 md:flex-row md:items-start md:justify-center">
        {/* The two bowls + alignment lasers */}
        <div className="relative flex gap-10 md:gap-14">
          <BowlColumn
            title="Before walk"
            emoji="🌤️"
            parts={topParts}
            filled={topFilled}
            color="blue"
            onLess={() => setTop(board.bowlTopSubdivisions - 1)}
            onMore={() => setTop(board.bowlTopSubdivisions + 1)}
            locked={board.bowlCombined}
          />
          <BowlColumn
            title="After walk"
            emoji="🌙"
            parts={botParts}
            filled={botFilled}
            color="green"
            onLess={() => setBot(board.bowlBottomSubdivisions - 1)}
            onMore={() => setBot(board.bowlBottomSubdivisions + 1)}
            locked={board.bowlCombined}
          />

          {/* Laser lines spanning both bowls */}
          <div
            className="pointer-events-none absolute left-[-12px] right-[-12px]"
            style={{ top: 44 + 12 + BORDER, height: INNER_H }}
          >
            <AnimatePresence>
              {matched &&
                Array.from({ length: topParts - 1 }).map((_, k) => (
                  <motion.div
                    key={`m-${topParts}-${k}`}
                    initial={{ scaleX: 0, opacity: 0 }}
                    animate={{ scaleX: 1, opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ delay: k * 0.06, duration: 0.35 }}
                    className="absolute left-0 right-0 h-[3px] origin-left rounded-full bg-emerald-400 shadow-[0_0_12px_#34D399]"
                    style={{ bottom: `${((k + 1) / topParts) * 100}%` }}
                  />
                ))}
              {!matched &&
                board.showRedGuideWire &&
                Array.from({ length: topParts - 1 }).map((_, k) => (
                  <motion.div
                    key={`r-${topParts}-${k}`}
                    initial={{ scaleX: 0, opacity: 0 }}
                    animate={{ scaleX: 1, opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute left-0 right-0 origin-left border-t-[3px] border-dashed border-rose-500"
                    style={{ bottom: `${((k + 1) / topParts) * 100}%` }}
                  />
                ))}
            </AnimatePresence>
          </div>
        </div>

        {/* Result */}
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-11 items-center gap-2 text-base font-black text-slate-600">
            <span>🥣</span> Total Choco drank
          </div>
          <Bowl
            parts={matched ? topParts : 1}
            layers={
              board.bowlCombined
                ? [
                    { count: topFilled, color: "blue" },
                    { count: botFilled, color: "green" },
                  ]
                : []
            }
            showTicks={matched}
          />
          <div className="min-h-[56px] flex items-center">
            {board.bowlCombined ? (
              <motion.div
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="flex items-center gap-2 rounded-2xl bg-emerald-100 px-4 py-2 text-lg font-black text-emerald-700"
              >
                <span className="text-blue-600"><Frac n={topFilled} d={topParts} /></span>+
                <span className="text-emerald-600"><Frac n={botFilled} d={botParts} /></span>=
                <motion.span animate={{ scale: [1, 1.15, 1] }} transition={{ repeat: Infinity, duration: 1.8 }}>
                  ?
                </motion.span>
              </motion.div>
            ) : (
              <button
                onClick={pour}
                disabled={!matched}
                className={`rounded-2xl px-5 py-3 text-base font-black transition-opacity ${
                  matched ? "tactile-btn-emerald text-emerald-950" : "tactile-card text-slate-400 cursor-not-allowed"
                }`}
              >
                {matched ? "🫗 Pour them together" : "🔒 Match the lines first"}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Match status chip */}
      <div className="flex justify-center">
        <motion.div
          key={matched ? "yes" : `no-${topParts}-${botParts}`}
          initial={{ y: 8, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className={`rounded-full px-5 py-2 text-sm md:text-base font-black ${
            matched ? "bg-emerald-500 text-white shadow-[0_4px_0_#047857]" : "bg-white text-slate-600 tactile-card"
          }`}
        >
          {matched
            ? `✨ Perfect match — both bowls are cut into ${topParts} equal parts!`
            : `${topParts} parts vs ${botParts} parts — the lines don't match yet`}
        </motion.div>
      </div>
    </div>
  );
}

function BowlColumn({
  title,
  emoji,
  parts,
  filled,
  color,
  onLess,
  onMore,
  locked,
}: {
  title: string;
  emoji: string;
  parts: number;
  filled: number;
  color: PieceColor;
  onLess: () => void;
  onMore: () => void;
  locked: boolean;
}) {
  const c = PIECE_COLORS[color];
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex h-11 items-center gap-2 text-base font-black" style={{ color: c.dark }}>
        <span>{emoji}</span>
        {title}
        <span className="ml-1"><Frac n={filled} d={parts} /></span>
      </div>
      <Bowl parts={parts} layers={[{ count: filled, color }]} showTicks />
      <div className="flex items-center gap-2">
        <RoundBtn onClick={onLess} disabled={locked} label="Fewer cuts">−</RoundBtn>
        <span className="min-w-[70px] text-center text-sm font-black text-slate-600">
          {parts} parts
        </span>
        <RoundBtn onClick={onMore} disabled={locked} label="More cuts">✂️</RoundBtn>
      </div>
    </div>
  );
}

function RoundBtn({
  children,
  onClick,
  disabled,
  label,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.88, y: 3 }}
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-xl font-black text-slate-700 tactile-card disabled:opacity-40"
    >
      {children}
    </motion.button>
  );
}

/** A glass bowl/beaker with animated water layers and cut lines. */
function Bowl({
  parts,
  layers,
  showTicks,
}: {
  parts: number;
  layers: { count: number; color: PieceColor }[];
  showTicks: boolean;
}) {
  let offset = 0;
  return (
    <div
      className="relative w-32 md:w-36 overflow-hidden rounded-b-[44px] rounded-t-[14px] bg-gradient-to-b from-sky-50/70 to-white/90"
      style={{
        height: BOWL_H,
        border: `${BORDER}px solid #DCEBFA`,
        boxShadow: "0 10px 0 #DCEBFA, 0 18px 30px rgba(59,130,246,0.12), inset 0 0 0 2px rgba(255,255,255,0.8)",
      }}
    >
      {/* Water layers */}
      {layers.map((layer, idx) => {
        const c = PIECE_COLORS[layer.color];
        const bottom = (offset / parts) * 100;
        const h = (layer.count / parts) * 100;
        offset += layer.count;
        const isTop = idx === layers.length - 1;
        return (
          <motion.div
            key={`${layer.color}-${idx}`}
            initial={{ height: 0 }}
            animate={{ height: `${h}%` }}
            transition={{ type: "spring", stiffness: 90, damping: 16, delay: idx * 0.5 }}
            className="absolute left-0 right-0"
            style={{ bottom: `${bottom}%`, background: `linear-gradient(180deg, ${c.light}, ${c.base})` }}
          >
            {isTop && (
              <svg className="absolute -top-[9px] left-0 h-[10px] w-[200%] animate-wave" viewBox="0 0 200 10" preserveAspectRatio="none">
                <path d="M0 5 Q 12.5 0 25 5 T 50 5 T 75 5 T 100 5 T 125 5 T 150 5 T 175 5 T 200 5 V10 H0 Z" fill={c.light} />
              </svg>
            )}
          </motion.div>
        );
      })}

      {/* Cut lines */}
      {showTicks &&
        Array.from({ length: Math.max(parts - 1, 0) }).map((_, k) => (
          <motion.div
            key={`t-${parts}-${k}`}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: k * 0.04 }}
            className="absolute left-0 right-0 h-[2px] bg-slate-700/35"
            style={{ bottom: `${((k + 1) / parts) * 100}%` }}
          />
        ))}

      {/* Glass shine */}
      <div className="pointer-events-none absolute left-3 top-4 h-[70%] w-3 rounded-full bg-white/70" />
    </div>
  );
}
