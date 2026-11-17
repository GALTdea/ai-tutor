"use client";

import React from "react";
import { motion, AnimatePresence, LayoutGroup } from "framer-motion";
import {
  FractionBarBoardState,
  FractionBarStage,
} from "@/lib/cartridge/schema";
import { RefereeResult } from "@/lib/cartridge/referee";
import {
  FractionBar,
  Frac,
  TapHint,
  SceneHeader,
  pieceStyle,
  PieceColor,
} from "@/components/visuals";
import { CheckCircle2 } from "lucide-react";

export interface FractionBarSceneProps {
  stage: FractionBarStage;
  board: FractionBarBoardState;
  referee: RefereeResult;
  hasCheckedBoard?: boolean;
  update: (u: Partial<FractionBarBoardState>) => void;
  onAction: (summary: string) => void;
}

const COLOR_TEXT_CLASS: Record<PieceColor, string> = {
  blue: "text-blue-600",
  orange: "text-orange-600",
  green: "text-emerald-600",
  purple: "text-purple-600",
  rose: "text-rose-600",
};

function parseSimpleFraction(
  raw: string | undefined,
  fallbackN: number,
  fallbackD: number
): { n: number; d: number } {
  if (!raw) return { n: fallbackN, d: fallbackD };
  const match = raw.trim().match(/^(\d+)\s*\/\s*(\d+)$/);
  if (!match) return { n: fallbackN, d: fallbackD };
  return { n: Number(match[1]), d: Math.max(1, Number(match[2])) };
}

/** Single/matchable Fraction Bar Slicer primitive scene. */
export function JiuJitsuScene({
  stage,
  board,
  referee,
  hasCheckedBoard = false,
  update,
  onAction,
}: FractionBarSceneProps) {
  const { config, theme } = stage;
  const { barA, barB } = config;

  const aPieces = barA.baseDenominator * board.barASubdivisions;
  const aFilled = board.barASubdivisions;
  const bPieces = barB.baseDenominator * board.barBSubdivisions;
  const bFilled = board.barBSubdivisions;

  const canSlice = stage.referee.requiresBoardGoal && !board.combinedInTarget;
  const matched = aPieces === bPieces;

  const sliceA = () => {
    if (!canSlice) return;
    const next =
      board.barASubdivisions >= barA.maxSubdivisions
        ? 1
        : board.barASubdivisions + 1;
    update({ barASubdivisions: next });
    const nextTotal = barA.baseDenominator * next;
    onAction(
      next === 1
        ? `Put the ${barA.label} bar back together into 1/${barA.baseDenominator}`
        : `Sliced the ${barA.label} bar so it now has ${nextTotal} equal pieces (${next}/${nextTotal})`
    );
  };

  const toggleCombine = () => {
    const next = !board.combinedInTarget;
    update({ combinedInTarget: next });
    onAction(
      next
        ? `Pushed ${aFilled}/${aPieces} and ${bFilled}/${bPieces} together into ${config.targetCombinedLabel}`
        : `Took the pieces back out of ${config.targetCombinedLabel}`
    );
  };

  const comparisonFrac = parseSimpleFraction(
    config.misconceptionComparisonFraction,
    2,
    6
  );

  return (
    <LayoutGroup>
      <div className="w-full max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SceneHeader
            emoji={theme.badgeEmoji}
            title={stage.title}
            subtitle={stage.subtitle}
          />
          {hasCheckedBoard &&
            stage.referee.requiresBoardGoal &&
            referee.boardGoalReached && (
            <span className="flex items-center gap-1.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Same-size slices!
            </span>
          )}
        </div>

        {/* Bar A */}
        <div className="space-y-2">
          <RowLabel
            icon={barA.icon || "☀️"}
            title={barA.label}
            colorClass={COLOR_TEXT_CLASS[barA.color]}
          >
            <Frac n={aFilled} d={aPieces} size="md" />
            {barA.unitLabel && (
              <span className="text-slate-400 font-semibold text-sm">
                {barA.unitLabel}
              </span>
            )}
          </RowLabel>
          <div className="relative">
            <FractionBar
              pieces={aPieces}
              filled={aFilled}
              color={barA.color}
              height={76}
              onTap={canSlice ? sliceA : undefined}
              highlight={canSlice && !matched}
              ghostFilled={board.combinedInTarget}
              layoutIdPrefix="a"
            />
            {canSlice && !matched && <TapHint />}
          </div>
        </div>

        {/* Bar B */}
        <div className="space-y-2">
          <RowLabel
            icon={barB.icon || "🌇"}
            title={barB.label}
            colorClass={COLOR_TEXT_CLASS[barB.color]}
          >
            <Frac n={bFilled} d={bPieces} size="md" />
            {barB.unitLabel && (
              <span className="text-slate-400 font-semibold text-sm">
                {barB.unitLabel}
              </span>
            )}
          </RowLabel>
          <FractionBar
            pieces={bPieces}
            filled={bFilled}
            color={barB.color}
            height={76}
            ghostFilled={board.combinedInTarget}
            layoutIdPrefix="b"
          />
        </div>

        {/* Total tray */}
        <div className="rounded-[28px] border-[3px] border-dashed border-[#D9D2C3] bg-white/60 p-4 md:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-base font-black text-slate-700">
              🧺 {config.targetCombinedLabel}
            </span>
            <EquationReadout
              combined={board.combinedInTarget}
              aPieces={aPieces}
              aFilled={aFilled}
              aColor={barA.color}
              bPieces={bPieces}
              bFilled={bFilled}
              bColor={barB.color}
              matched={matched}
            />
          </div>

          <div className="relative h-[76px] rounded-[20px] bg-[#F4F0E8] p-1 shadow-[inset_0_3px_6px_rgba(0,0,0,0.07)]">
            <div className="flex h-full w-full">
              {board.combinedInTarget && (
                <>
                  {Array.from({ length: aFilled }).map((_, i) => (
                    <div
                      key={`ta-${aPieces}-${i}`}
                      className="h-full p-[2px]"
                      style={{ width: `${100 / aPieces}%` }}
                    >
                      <motion.div
                        layoutId={`a-${i}`}
                        transition={{ type: "spring", stiffness: 220, damping: 24 }}
                        className="flex h-full w-full items-center justify-center rounded-[14px] text-white"
                        style={pieceStyle(barA.color)}
                      >
                        <Frac
                          n={1}
                          d={aPieces}
                          className="drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]"
                        />
                      </motion.div>
                    </div>
                  ))}
                  {Array.from({ length: bFilled }).map((_, i) => (
                    <div
                      key={`tb-${bPieces}-${i}`}
                      className="h-full p-[2px]"
                      style={{ width: `${100 / bPieces}%` }}
                    >
                      <motion.div
                        layoutId={`b-${i}`}
                        transition={{ type: "spring", stiffness: 220, damping: 24 }}
                        className="flex h-full w-full items-center justify-center rounded-[14px] text-white"
                        style={pieceStyle(barB.color)}
                      >
                        <Frac
                          n={1}
                          d={bPieces}
                          className="drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]"
                        />
                      </motion.div>
                    </div>
                  ))}
                </>
              )}
            </div>

            {/* Equal-division grid lights up once the pieces match */}
            {board.combinedInTarget &&
              matched &&
              Array.from({ length: Math.max(0, aPieces - 1) }).map((_, idx) => {
                const pct = ((idx + 1) / aPieces) * 100;
                return (
                  <motion.div
                    key={pct}
                    initial={{ scaleY: 0, opacity: 0 }}
                    animate={{ scaleY: 1, opacity: 1 }}
                    transition={{ delay: 0.4 + idx * 0.1 }}
                    className="absolute top-0 bottom-0 w-[3px] -translate-x-1/2 rounded-full bg-emerald-400 shadow-[0_0_10px_#34D399]"
                    style={{ left: `${pct}%` }}
                  />
                );
              })}

            {!board.combinedInTarget && (
              <div className="absolute inset-0 flex items-center justify-center text-sm md:text-base font-bold text-slate-400">
                Empty… push the pieces in to see!
              </div>
            )}
          </div>

          {/* Misconception visual comparison */}
          <AnimatePresence>
            {board.showMisconceptionComparison && (
              <MisconceptionComparisonCheck
                baseDenominator={barA.baseDenominator}
                baseColor={barA.color}
                compN={comparisonFrac.n}
                compD={comparisonFrac.d}
              />
            )}
          </AnimatePresence>

          <div className="mt-5 flex justify-center">
            <button
              onClick={toggleCombine}
              className="tactile-btn-amber rounded-2xl px-6 py-3 text-base font-black text-amber-950 cursor-pointer"
            >
              {board.combinedInTarget
                ? "↩︎ Take them apart"
                : "👐 Push them together"}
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
  combined,
  aPieces,
  aFilled,
  aColor,
  bPieces,
  bFilled,
  bColor,
  matched,
}: {
  combined: boolean;
  aPieces: number;
  aFilled: number;
  aColor: PieceColor;
  bPieces: number;
  bFilled: number;
  bColor: PieceColor;
  matched: boolean;
}) {
  const done = combined && matched;
  return (
    <motion.div
      layout
      className={`flex items-center gap-2 rounded-2xl px-4 py-2 text-lg font-black ${
        done ? "bg-emerald-100 text-emerald-700" : "bg-white text-slate-700 tactile-card"
      }`}
    >
      <span className={COLOR_TEXT_CLASS[aColor]}>
        <Frac n={aFilled} d={aPieces} />
      </span>
      <span>+</span>
      <span className={COLOR_TEXT_CLASS[bColor]}>
        <Frac n={bFilled} d={bPieces} />
      </span>
      <span>=</span>
      {done ? (
        <motion.span
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring" }}
        >
          <Frac n={aFilled + bFilled} d={aPieces} />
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

function MisconceptionComparisonCheck({
  baseDenominator,
  baseColor,
  compN,
  compD,
}: {
  baseDenominator: number;
  baseColor: PieceColor;
  compN: number;
  compD: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, height: 0, marginTop: 0 }}
      animate={{ opacity: 1, height: "auto", marginTop: 16 }}
      exit={{ opacity: 0, height: 0, marginTop: 0 }}
      className="overflow-hidden"
    >
      <div className="rounded-3xl border-2 border-rose-200 bg-rose-50 p-4">
        <p className="mb-3 text-sm md:text-base font-black text-rose-600">
          🤔 Hmm… is it really {compN}/{compD}? Let&apos;s compare!
        </p>
        <div className="relative space-y-2">
          <div className="flex items-center gap-3">
            <span className={`w-16 shrink-0 text-right ${COLOR_TEXT_CLASS[baseColor]}`}>
              <Frac n={1} d={baseDenominator} />
            </span>
            <FractionBar
              pieces={baseDenominator}
              filled={1}
              color={baseColor}
              height={44}
              showLabels={false}
            />
          </div>
          <div className="flex items-center gap-3">
            <span className="w-16 shrink-0 text-right text-rose-600">
              <Frac n={compN} d={compD} />
            </span>
            <FractionBar
              pieces={compD}
              filled={compN}
              color="rose"
              height={44}
              showLabels={false}
            />
          </div>
          <div
            className="pointer-events-none absolute top-[-6px] bottom-[-6px] w-[3px] rounded-full bg-slate-800/70"
            style={{
              left: `calc(4rem + 0.75rem + (100% - 4rem - 0.75rem) / ${baseDenominator})`,
            }}
          />
        </div>
        <p className="mt-3 text-sm font-bold text-rose-500">
          {compN}/{compD} doesn&apos;t even reach the 1/{baseDenominator} line… but we{" "}
          <em>added</em> more! 😮
        </p>
      </div>
    </motion.div>
  );
}
