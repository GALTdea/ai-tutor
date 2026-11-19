"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BossWhiteboardBoardState,
  BossWhiteboardStage,
} from "@/lib/cartridge/schema";
import { RefereeResult } from "@/lib/cartridge/referee";
import {
  Frac,
  FractionBar,
  PieceColor,
  SceneHeader,
  TapHint,
} from "@/components/visuals";
import { resolveVisualPack } from "@/components/visualPacks";

export interface BossSceneProps {
  stage: BossWhiteboardStage;
  board: BossWhiteboardBoardState;
  referee: RefereeResult;
  update: (u: Partial<BossWhiteboardBoardState>) => void;
  onAction: (summary: string) => void;
}

const COLOR_TEXT_CLASS: Record<PieceColor, string> = {
  blue: "text-blue-600",
  orange: "text-orange-500",
  green: "text-emerald-600",
  purple: "text-purple-600",
  rose: "text-rose-500",
};

function renderEquationTokens(
  equation: string,
  colorA: PieceColor,
  colorB: PieceColor,
  resultColorClass: string
) {
  const isLongClaim = equation.length > 26 && !equation.includes("/");
  if (isLongClaim) {
    return (
      <span className="text-xl md:text-2xl font-black text-center leading-snug max-w-md">
        {equation}
      </span>
    );
  }

  const parts = equation.split(/(\s*[+=]\s*)/);
  let fracIndex = 0;

  return parts.map((token, idx) => {
    const trimmed = token.trim();
    if (!trimmed) return null;
    if (trimmed === "+" || trimmed === "=") {
      return (
        <span key={idx} className="text-3xl md:text-4xl font-black">
          {trimmed}
        </span>
      );
    }
    const fracMatch = trimmed.match(/^(\d+)\s*\/\s*(\d+)$/);
    if (fracMatch) {
      const currentIdx = fracIndex++;
      const colorClass =
        currentIdx === 0
          ? COLOR_TEXT_CLASS[colorA]
          : currentIdx === 1
          ? COLOR_TEXT_CLASS[colorB]
          : resultColorClass;
      return (
        <span key={idx} className={colorClass}>
          <Frac n={Number(fracMatch[1])} d={Number(fracMatch[2])} size="xl" />
        </span>
      );
    }
    return (
      <span key={idx} className="text-2xl md:text-3xl font-black text-center">
        {trimmed}
      </span>
    );
  });
}

/** Boss Error Whiteboard primitive scene (supports both fraction proof pieces and universal claim/equation debugging). */
export function MathBotScene({
  stage,
  board,
  update,
  onAction,
}: BossSceneProps) {
  const { config, theme } = stage;
  const fixed = board.fixed;
  const sliced = board.pieceSliced;
  const pack = resolveVisualPack(theme);
  const pieceA = config.pieceA;
  const pieceB = config.pieceB;
  const colorA: PieceColor = pieceA?.color ?? "purple";
  const colorB: PieceColor = pieceB?.color ?? "orange";

  const slicePieceA = () => {
    if (fixed || !pieceA) return;
    const next = !sliced;
    update({ pieceSliced: next });
    onAction(
      next
        ? `Sliced ${config.bossName}'s 1/${pieceA.denominator} piece into ${pieceA.slicedCount}/${pieceA.slicedDenominator}${
            pieceB ? `, the same size as 1/${pieceB.denominator}` : ""
          }`
        : `Put ${config.bossName}'s piece back together into 1/${pieceA.denominator}`
    );
  };

  return (
    <div className="w-full max-w-4xl space-y-6">
      <SceneHeader
        emoji={theme.badgeEmoji}
        title={stage.title}
        subtitle={stage.subtitle}
      />

      <div className="flex flex-col items-center gap-6 md:flex-row md:items-center">
        {config.bossEmoji === "🤖" ? (
          <MathBot happy={fixed} />
        ) : (
          <motion.div
            animate={fixed ? { y: [0, -10, 0] } : { y: [0, -4, 0] }}
            transition={{ repeat: Infinity, duration: 2.4 }}
            className={`flex h-40 w-40 shrink-0 flex-col items-center justify-center rounded-3xl p-4 tactile-card ${pack.surfaceCardClass}`}
          >
            <span className="text-6xl">{config.bossEmoji}</span>
            <span className={`mt-2 text-xs font-black uppercase tracking-wider ${pack.subtextClass}`}>
              {fixed ? `${config.bossName} Fixed!` : config.bossName}
            </span>
          </motion.div>
        )}

        {/* Whiteboard */}
        <div
          className={`relative flex-1 w-full p-6 md:p-8 tactile-card ${
            theme.visualPack && theme.visualPack !== "default"
              ? pack.boardContainerClass
              : "rounded-[28px] bg-white"
          }`}
        >
          <div
            className={`absolute -top-3 left-8 rounded-full px-3 py-1 text-xs font-black uppercase tracking-wider ${
              theme.visualPack && theme.visualPack !== "default"
                ? pack.badgeClass
                : "bg-slate-800 text-white"
            }`}
          >
            {config.bossName}&apos;s whiteboard
          </div>

          <div className="flex min-h-[120px] items-center justify-center">
            <AnimatePresence mode="wait">
              {!fixed ? (
                <motion.div
                  key="wrong"
                  exit={{ opacity: 0, scale: 0.9 }}
                  className={`relative flex flex-wrap items-center justify-center gap-4 ${
                    theme.visualPack && theme.visualPack !== "default"
                      ? pack.headingTextClass
                      : "text-slate-800"
                  }`}
                >
                  {renderEquationTokens(
                    config.flawedEquation,
                    colorA,
                    colorB,
                    "text-rose-500"
                  )}
                  <motion.div
                    initial={{ scale: 2.5, opacity: 0, rotate: -30 }}
                    animate={{ scale: 1, opacity: 1, rotate: -14 }}
                    transition={{
                      type: "spring",
                      stiffness: 260,
                      damping: 14,
                      delay: 0.4,
                    }}
                    className="absolute -right-8 -top-6 rounded-xl border-4 border-rose-500 bg-white/95 px-3 py-1 text-xl font-black tracking-widest text-rose-500"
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
                  className={`relative flex flex-wrap items-center justify-center gap-3 md:gap-4 ${
                    theme.visualPack && theme.visualPack !== "default"
                      ? pack.headingTextClass
                      : "text-slate-800"
                  }`}
                >
                  {renderEquationTokens(
                    config.fixedEquation,
                    colorA,
                    colorB,
                    "text-emerald-600"
                  )}
                  <motion.div
                    initial={{ scale: 2.5, opacity: 0, rotate: 20 }}
                    animate={{ scale: 1, opacity: 1, rotate: 10 }}
                    transition={{
                      type: "spring",
                      stiffness: 260,
                      damping: 14,
                      delay: 0.3,
                    }}
                    className="absolute -right-6 -top-8 rounded-xl border-4 border-emerald-500 bg-white/95 px-3 py-1 text-lg font-black tracking-widest text-emerald-600"
                  >
                    FIXED ✓
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Visual pieces (optional: rendered when pieceA / pieceB are provided) */}
          {(pieceA || pieceB) && (
            <div className="mt-6 space-y-3">
              {pieceA && (
                <div className="flex items-center gap-3">
                  <span
                    className={`w-12 shrink-0 text-right ${
                      COLOR_TEXT_CLASS[pieceA.color]
                    }`}
                  >
                    <Frac
                      n={sliced || fixed ? pieceA.slicedCount : 1}
                      d={
                        sliced || fixed
                          ? pieceA.slicedDenominator
                          : pieceA.denominator
                      }
                    />
                  </span>
                  <div className="relative flex-1">
                    <FractionBar
                      pieces={
                        sliced || fixed
                          ? pieceA.slicedDenominator
                          : pieceA.denominator
                      }
                      filled={sliced || fixed ? pieceA.slicedCount : 1}
                      color={pieceA.color}
                      height={56}
                      onTap={!fixed ? slicePieceA : undefined}
                      highlight={board.showSliceHint && !sliced && !fixed}
                    />
                    {board.showSliceHint && !sliced && !fixed && (
                      <TapHint
                        label={`Cut 1/${pieceA.denominator} into ${pieceA.slicedDenominator}ths!`}
                      />
                    )}
                  </div>
                </div>
              )}
              {pieceB && (
                <div className="flex items-center gap-3">
                  <span
                    className={`w-12 shrink-0 text-right ${
                      COLOR_TEXT_CLASS[pieceB.color]
                    }`}
                  >
                    <Frac n={1} d={pieceB.denominator} />
                  </span>
                  <div className="flex-1">
                    <FractionBar
                      pieces={pieceB.denominator}
                      filled={1}
                      color={pieceB.color}
                      height={56}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Universal Clue Card for text/equation-only boss challenges */}
          {!pieceA && board.showSliceHint && !fixed && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mt-5 rounded-2xl p-4 text-sm font-bold ${pack.accentPillClass}`}
            >
              💡 <span className="uppercase tracking-wide text-xs font-black mr-1">Clue:</span>
              {config.hintClueText ||
                `Compare "${config.flawedEquation}" step by step—what specific rule or fact did ${config.bossName} miss?`}
            </motion.div>
          )}

          {!fixed && (
            <p
              className={`mt-5 text-center text-sm md:text-base font-bold ${
                theme.visualPack && theme.visualPack !== "default"
                  ? pack.subtextClass
                  : "text-slate-500"
              }`}
            >
              🎤 Tell {config.bossName} out loud what went wrong — and how to fix it!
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
        animate={
          happy
            ? { y: [0, -14, 0], rotate: [0, -4, 4, 0] }
            : { y: [0, -5, 0], x: [0, -1.5, 1.5, 0] }
        }
        transition={{ repeat: Infinity, duration: happy ? 1.4 : 2.6 }}
      >
        <line
          x1="80"
          y1="14"
          x2="80"
          y2="36"
          stroke="#94A3B8"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <motion.circle
          cx="80"
          cy="12"
          r="9"
          fill={happy ? "#10B981" : "#F43F5E"}
          animate={{ opacity: [1, 0.35, 1] }}
          transition={{ repeat: Infinity, duration: happy ? 1.6 : 0.5 }}
        />
        <rect
          x="22"
          y="36"
          width="116"
          height="84"
          rx="28"
          fill="#E0E7FF"
          stroke="#6366F1"
          strokeWidth="5"
        />
        <rect x="36" y="50" width="88" height="56" rx="18" fill="#1E1B4B" />
        <motion.ellipse
          cx="62"
          cy="72"
          rx="9"
          ry="11"
          fill="#67E8F9"
          style={{ originX: "62px", originY: "72px" }}
          animate={{ scaleY: [1, 1, 0.1, 1] }}
          transition={{
            repeat: Infinity,
            duration: 3.2,
            times: [0, 0.88, 0.94, 1],
          }}
        />
        <motion.ellipse
          cx="98"
          cy="72"
          rx="9"
          ry="11"
          fill="#67E8F9"
          style={{ originX: "98px", originY: "72px" }}
          animate={{ scaleY: [1, 1, 0.1, 1] }}
          transition={{
            repeat: Infinity,
            duration: 3.2,
            times: [0, 0.88, 0.94, 1],
          }}
        />
        <path
          d={happy ? "M62 90 Q80 104 98 90" : "M64 97 Q80 86 96 97"}
          stroke="#67E8F9"
          strokeWidth="5"
          fill="none"
          strokeLinecap="round"
        />
        <rect
          x="44"
          y="126"
          width="72"
          height="58"
          rx="20"
          fill="#C7D2FE"
          stroke="#6366F1"
          strokeWidth="5"
        />
        <circle cx="80" cy="155" r="10" fill={happy ? "#10B981" : "#F59E0B"} />
        <line
          x1="44"
          y1="140"
          x2="18"
          y2={happy ? "112" : "162"}
          stroke="#6366F1"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <line
          x1="116"
          y1="140"
          x2="142"
          y2={happy ? "112" : "128"}
          stroke="#6366F1"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </motion.svg>
    </div>
  );
}
