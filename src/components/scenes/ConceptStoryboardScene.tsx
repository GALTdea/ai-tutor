"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AiStoryboardIntro,
  IntroBeatVisual,
  VisualPack,
} from "@/lib/cartridge/schema";
import { HOTSPOT_TEMPLATES } from "@/lib/cartridge/hotspotTemplates";
import { TemplateSvgDiagram } from "@/components/scenes/HotspotCanvasScene";
import { resolveVisualPack, VisualPackStyles } from "@/components/visualPacks";
import {
  ArrowRight,
  ChevronLeft,
  Clock,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from "lucide-react";

export interface ConceptStoryboardSceneProps {
  intro: AiStoryboardIntro;
  fallbackVisualPack?: VisualPack;
  beatIndex: number;
  audioProgress: number;
  isPlayingAudio: boolean;
  isPaused: boolean;
  isAutoplayBlocked: boolean;
  muted: boolean;
  exitLabel: string;
  onSelectBeat: (index: number) => void;
  onPrevBeat: () => void;
  onReplayBeat: () => void;
  onTogglePlay: () => void;
  onExitIntro: () => void;
}

const SLICE_PALETTE: Record<
  "amber" | "indigo" | "emerald" | "rose" | "violet" | "sky",
  { fill: string; stroke: string; pill: string }
> = {
  amber: {
    fill: "#F59E0B",
    stroke: "#B45309",
    pill: "bg-amber-100 text-amber-900 border-amber-300",
  },
  indigo: {
    fill: "#6366F1",
    stroke: "#3730A3",
    pill: "bg-indigo-100 text-indigo-900 border-indigo-300",
  },
  emerald: {
    fill: "#10B981",
    stroke: "#047857",
    pill: "bg-emerald-100 text-emerald-900 border-emerald-300",
  },
  rose: {
    fill: "#F43F5E",
    stroke: "#BE123C",
    pill: "bg-rose-100 text-rose-900 border-rose-300",
  },
  violet: {
    fill: "#8B5CF6",
    stroke: "#5B21B6",
    pill: "bg-violet-100 text-violet-900 border-violet-300",
  },
  sky: {
    fill: "#0EA5E9",
    stroke: "#0369A1",
    pill: "bg-sky-100 text-sky-900 border-sky-300",
  },
};

function formatDurationLabel(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `~${secs}s`;
  return secs === 0 ? `~${mins} min` : `~${mins}m ${secs}s`;
}

function formatTickValue(value: number, format: "decimal" | "fraction"): string {
  if (format === "decimal") {
    return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2)));
  }
  const whole = Math.trunc(value);
  const frac = Math.abs(value - whole);
  if (frac < 1e-4) return String(whole);
  const denoms = [2, 3, 4, 5, 6, 8, 10, 12];
  for (const d of denoms) {
    const n = Math.round(frac * d);
    if (Math.abs(frac - n / d) < 1e-3 && n > 0 && n < d) {
      const sign = value < 0 ? "-" : "";
      const absWhole = Math.abs(whole);
      return absWhole > 0 ? `${sign}${absWhole} ${n}/${d}` : `${sign}${n}/${d}`;
    }
  }
  return String(Number(value.toFixed(2)));
}

export function ConceptStoryboardScene({
  intro,
  fallbackVisualPack,
  beatIndex,
  audioProgress,
  isPlayingAudio,
  isPaused,
  isAutoplayBlocked,
  muted,
  exitLabel,
  onSelectBeat,
  onPrevBeat,
  onReplayBeat,
  onTogglePlay,
  onExitIntro,
}: ConceptStoryboardSceneProps) {
  const beats = intro.beats;
  const activeBeat = beats[Math.min(Math.max(0, beatIndex), beats.length - 1)];
  const pack = resolveVisualPack({
    visualPack: intro.visualPack ?? fallbackVisualPack ?? "default",
  });

  // Track monotonic reveal progress (0..1) per beat:
  // synced to audioProgress when voiced, or a smooth 2.4s reveal when muted.
  const [mutedProgress, setMutedProgress] = useState(0);
  const [voicedProgress, setVoicedProgress] = useState(0);
  const maxProgressRef = useRef(0);

  useEffect(() => {
    maxProgressRef.current = 0;
    setVoicedProgress(0);
    setMutedProgress(0);
  }, [activeBeat.id, beatIndex]);

  useEffect(() => {
    if (!muted) return;
    let rafId = 0;
    const start = performance.now();
    const durationMs = 2400;
    const tick = (now: number) => {
      const frac = Math.min(1, (now - start) / durationMs);
      setMutedProgress(frac);
      if (frac < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [muted, activeBeat.id, beatIndex]);

  useEffect(() => {
    if (muted) return;
    if (audioProgress > maxProgressRef.current) {
      maxProgressRef.current = audioProgress;
      setVoicedProgress(audioProgress);
    } else if (!isPlayingAudio && !isPaused && !isAutoplayBlocked && maxProgressRef.current > 0) {
      maxProgressRef.current = 1;
      setVoicedProgress(1);
    }
  }, [muted, audioProgress, isPlayingAudio, isPaused, isAutoplayBlocked]);

  const revealProgress = muted
    ? mutedProgress
    : isAutoplayBlocked && maxProgressRef.current === 0
      ? 0.2
      : Math.max(0.08, voicedProgress);

  return (
    <div className="w-full max-w-5xl space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-100 text-xl font-black text-indigo-700 tactile-card">
            🎬
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-white">
                Stage 0 · Concept Lesson
              </span>
              <span className="flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                <Clock className="h-3 w-3" />
                {formatDurationLabel(intro.estimatedSeconds)}
              </span>
            </div>
            <h2 className="mt-0.5 text-lg md:text-xl font-black tracking-tight text-slate-800">
              {intro.title}
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={onExitIntro}
          className="tactile-btn-emerald flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs md:text-sm font-black text-white cursor-pointer"
        >
          <span>{exitLabel}</span>
        </button>
      </div>

      {/* Main Theater Card */}
      <div className={`p-5 md:p-7 space-y-5 tactile-card ${pack.boardContainerClass}`}>
        {/* Top Segmented Progress Bar + Playback Controls */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`text-xs font-black uppercase tracking-wider ${pack.subtextClass}`}>
              Beat {beatIndex + 1} of {beats.length}
            </span>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={onPrevBeat}
                disabled={beatIndex === 0}
                className="flex items-center gap-1 rounded-xl border border-slate-300/80 bg-white px-2.5 py-1.5 text-xs font-black text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>

              {!muted && (
                <button
                  type="button"
                  onClick={onTogglePlay}
                  className={`flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-black cursor-pointer transition-colors ${
                    isAutoplayBlocked || isPaused
                      ? "bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm"
                      : "border border-slate-300/80 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {isAutoplayBlocked ? (
                    <>
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Play Lesson
                    </>
                  ) : isPaused ? (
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

              <button
                type="button"
                onClick={onReplayBeat}
                className="flex items-center gap-1 rounded-xl border border-slate-300/80 bg-white px-2.5 py-1.5 text-xs font-black text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Replay
              </button>
            </div>
          </div>

          {/* Clickable Segmented Progress Track */}
          <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${beats.length}, minmax(0, 1fr))` }}>
            {beats.map((b, idx) => {
              const isPast = idx < beatIndex;
              const isCurrent = idx === beatIndex;
              return (
                <button
                  key={b.id}
                  type="button"
                  title={`Beat ${idx + 1}: ${b.headline}`}
                  onClick={() => onSelectBeat(idx)}
                  className="group relative h-2.5 overflow-hidden rounded-full bg-slate-300/50 cursor-pointer"
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isPast
                        ? "w-full bg-emerald-500"
                        : isCurrent
                          ? "bg-indigo-500"
                          : "w-0"
                    }`}
                    style={
                      isCurrent
                        ? { width: `${Math.max(14, Math.round(revealProgress * 100))}%` }
                        : undefined
                    }
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Animated Beat Stage */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeBeat.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="space-y-5"
          >
            <div className="text-center">
              <h3 className={`text-xl md:text-2xl font-black tracking-tight ${pack.headingTextClass}`}>
                {activeBeat.headline}
              </h3>
            </div>

            <BeatVisualRenderer
              visual={activeBeat.visual}
              revealProgress={revealProgress}
              pack={pack}
            />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function BeatVisualRenderer({
  visual,
  revealProgress,
  pack,
}: {
  visual: IntroBeatVisual;
  revealProgress: number;
  pack: VisualPackStyles;
}) {
  switch (visual.type) {
    case "CONCEPT_CALLOUT":
      return <ConceptCalloutView visual={visual} revealProgress={revealProgress} pack={pack} />;
    case "COMPARE_CARDS":
      return <CompareCardsView visual={visual} revealProgress={revealProgress} pack={pack} />;
    case "FRACTION_SLICE_DEMO":
      return <FractionSliceDemoView visual={visual} revealProgress={revealProgress} pack={pack} />;
    case "TREE_SPLIT_DEMO":
      return <TreeSplitDemoView visual={visual} revealProgress={revealProgress} pack={pack} />;
    case "NUMBER_LINE_DEMO":
      return <NumberLineDemoView visual={visual} revealProgress={revealProgress} pack={pack} />;
    case "COORDINATE_WALK":
      return <CoordinateWalkView visual={visual} revealProgress={revealProgress} pack={pack} />;
    case "TIMELINE_STEP_DEMO":
      return <TimelineStepDemoView visual={visual} revealProgress={revealProgress} pack={pack} />;
    case "DIAGRAM_SPOTLIGHT":
      return <DiagramSpotlightView visual={visual} revealProgress={revealProgress} pack={pack} />;
  }
}

function ConceptCalloutView({
  visual,
  revealProgress,
  pack,
}: {
  visual: Extract<IntroBeatVisual, { type: "CONCEPT_CALLOUT" }>;
  revealProgress: number;
  pack: VisualPackStyles;
}) {
  const toneClass: Record<string, string> = {
    accent: "border-indigo-300 bg-indigo-50 text-indigo-950",
    info: "border-sky-300 bg-sky-50 text-sky-950",
    success: "border-emerald-300 bg-emerald-50 text-emerald-950",
    warning: "border-amber-300 bg-amber-50 text-amber-950",
  };

  return (
    <div className="space-y-4">
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className={`mx-auto max-w-2xl rounded-3xl p-6 text-center shadow-sm ${pack.surfaceCardClass}`}
      >
        {visual.heroEmoji && (
          <div className="mb-2 text-4xl">{visual.heroEmoji}</div>
        )}
        <div className="text-2xl md:text-3xl font-black tracking-tight">
          {visual.heroText}
        </div>
        {visual.heroSubtext && (
          <p className={`mt-2 text-sm md:text-base font-bold ${pack.subtextClass}`}>
            {visual.heroSubtext}
          </p>
        )}
      </motion.div>

      <div
        className={`grid gap-3 ${
          visual.callouts.length === 1
            ? "grid-cols-1 max-w-xl mx-auto"
            : visual.callouts.length === 2
              ? "grid-cols-1 sm:grid-cols-2"
              : "grid-cols-1 sm:grid-cols-2 md:grid-cols-3"
        }`}
      >
        {visual.callouts.map((c, idx) => {
          const threshold = 0.12 + (idx / Math.max(1, visual.callouts.length)) * 0.58;
          const visible = revealProgress >= threshold;
          return (
            <motion.div
              key={c.id}
              initial={false}
              animate={visible ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0.2, y: 8, scale: 0.97 }}
              transition={{ duration: 0.35 }}
              className={`rounded-2xl border-2 p-4 shadow-sm ${toneClass[c.tone] ?? toneClass.info}`}
            >
              <div className="flex items-center gap-2 text-sm font-black">
                {c.emoji && <span className="text-lg">{c.emoji}</span>}
                <span>{c.title}</span>
              </div>
              <p className="mt-1 text-xs md:text-sm font-semibold opacity-90 leading-snug">
                {c.detail}
              </p>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

function CompareCardsView({
  visual,
  revealProgress,
  pack,
}: {
  visual: Extract<IntroBeatVisual, { type: "COMPARE_CARDS" }>;
  revealProgress: number;
  pack: VisualPackStyles;
}) {
  const isMythFact = visual.variant === "myth-vs-fact";
  const showRight = revealProgress >= 0.25;
  const showTakeaway = revealProgress >= 0.62;

  const renderSide = (
    side: typeof visual.left,
    cardStyle: string,
    badgeStyle: string,
    visible: boolean
  ) => (
    <motion.div
      initial={false}
      animate={visible ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0.2, y: 8, scale: 0.97 }}
      transition={{ duration: 0.35 }}
      className={`rounded-3xl border-2 p-5 space-y-3 shadow-sm ${cardStyle}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-black uppercase tracking-wider">
          {side.emoji && <span className="text-xl">{side.emoji}</span>}
          <span>{side.title}</span>
        </div>
        {side.badge && (
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-black ${badgeStyle}`}>
            {side.badge}
          </span>
        )}
      </div>

      <div className="rounded-2xl bg-white/95 px-4 py-3 text-center text-2xl md:text-3xl font-black text-slate-900 border border-slate-200/80">
        {side.heroValue}
      </div>

      <ul className="space-y-1.5 text-xs md:text-sm font-bold">
        {side.points.map((pt, i) => (
          <li key={i} className="flex items-start gap-2">
            <span className="mt-0.5 text-xs">•</span>
            <span>{pt}</span>
          </li>
        ))}
      </ul>
    </motion.div>
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {renderSide(
          visual.left,
          isMythFact
            ? "border-rose-300 bg-rose-50 text-rose-950"
            : pack.surfaceCardClass,
          isMythFact ? "bg-rose-600 text-white" : pack.badgeClass,
          true
        )}
        {renderSide(
          visual.right,
          isMythFact
            ? "border-emerald-300 bg-emerald-50 text-emerald-950"
            : pack.surfaceCardClass,
          isMythFact ? "bg-emerald-600 text-white" : pack.badgeClass,
          showRight
        )}
      </div>

      {visual.takeaway && (
        <motion.div
          initial={false}
          animate={showTakeaway ? { opacity: 1, y: 0 } : { opacity: 0.15, y: 6 }}
          className="mx-auto max-w-2xl rounded-2xl border-2 border-amber-300 bg-amber-50 px-4 py-3 text-center text-xs md:text-sm font-black text-amber-950"
        >
          <Sparkles className="mr-1.5 inline h-4 w-4 text-amber-600" />
          {visual.takeaway}
        </motion.div>
      )}
    </div>
  );
}

function FractionSliceDemoView({
  visual,
  revealProgress,
  pack,
}: {
  visual: Extract<IntroBeatVisual, { type: "FRACTION_SLICE_DEMO" }>;
  revealProgress: number;
  pack: VisualPackStyles;
}) {
  const showSplits = revealProgress >= 0.35;
  const showNote = revealProgress >= 0.65;

  return (
    <div className="space-y-4">
      <div
        className={`grid gap-4 ${
          visual.models.length === 1
            ? "grid-cols-1 max-w-lg mx-auto"
            : visual.models.length === 2
              ? "grid-cols-1 md:grid-cols-2"
              : "grid-cols-1 md:grid-cols-3"
        }`}
      >
        {visual.models.map((model, idx) => {
          const palette = SLICE_PALETTE[model.color];
          const activeDenom =
            model.highlightSplitFrom && !showSplits
              ? model.highlightSplitFrom
              : model.denominator;
          const activeNum =
            model.highlightSplitFrom && !showSplits
              ? Math.round((model.numerator * model.highlightSplitFrom) / model.denominator)
              : model.numerator;

          return (
            <motion.div
              key={`${model.label}-${idx}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.12 }}
              className="rounded-3xl border-2 border-slate-200 bg-white p-4 text-slate-900 shadow-sm space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-black">{model.label}</span>
                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-black ${palette.pill}`}>
                  {activeNum}/{activeDenom}
                </span>
              </div>

              {visual.shape === "circle" ? (
                <FractionCircleSvg
                  numerator={activeNum}
                  denominator={activeDenom}
                  fill={palette.fill}
                  stroke={palette.stroke}
                />
              ) : (
                <div className="flex h-14 w-full overflow-hidden rounded-2xl border-2 border-slate-300 bg-slate-100">
                  {Array.from({ length: activeDenom }).map((_, i) => (
                    <motion.div
                      key={`${activeDenom}-${i}`}
                      initial={{ opacity: 0.6 }}
                      animate={{ opacity: 1 }}
                      className="flex-1 border-r last:border-r-0 border-white/80 transition-colors duration-300"
                      style={{
                        backgroundColor: i < activeNum ? palette.fill : "#F1F5F9",
                      }}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {visual.equalityNote && (
        <motion.div
          initial={false}
          animate={showNote ? { opacity: 1, scale: 1 } : { opacity: 0.15, scale: 0.97 }}
          className={`mx-auto max-w-xl rounded-2xl px-4 py-2.5 text-center text-sm font-black ${pack.accentPillClass}`}
        >
          {visual.equalityNote}
        </motion.div>
      )}
    </div>
  );
}

function FractionCircleSvg({
  numerator,
  denominator,
  fill,
  stroke,
}: {
  numerator: number;
  denominator: number;
  fill: string;
  stroke: string;
}) {
  const cx = 60;
  const cy = 60;
  const r = 50;

  if (denominator === 1) {
    return (
      <svg viewBox="0 0 120 120" className="mx-auto h-32 w-32">
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill={numerator >= 1 ? fill : "#F1F5F9"}
          stroke={stroke}
          strokeWidth="3"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 120 120" className="mx-auto h-32 w-32">
      {Array.from({ length: denominator }).map((_, i) => {
        const startAngle = (i / denominator) * Math.PI * 2 - Math.PI / 2;
        const endAngle = ((i + 1) / denominator) * Math.PI * 2 - Math.PI / 2;
        const x1 = cx + r * Math.cos(startAngle);
        const y1 = cy + r * Math.sin(startAngle);
        const x2 = cx + r * Math.cos(endAngle);
        const y2 = cy + r * Math.sin(endAngle);
        const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;
        const d = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
        return (
          <path
            key={`${denominator}-${i}`}
            d={d}
            fill={i < numerator ? fill : "#F1F5F9"}
            stroke="#FFFFFF"
            strokeWidth="2.5"
          />
        );
      })}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={stroke} strokeWidth="3" />
    </svg>
  );
}

function TreeSplitDemoView({
  visual,
  revealProgress,
}: {
  visual: Extract<IntroBeatVisual, { type: "TREE_SPLIT_DEMO" }>;
  revealProgress: number;
  pack: VisualPackStyles;
}) {
  const { levels, parentById } = useMemo(() => {
    const byId = new Map(visual.nodes.map((n) => [n.id, n]));
    const depthCache = new Map<string, number>();
    const getDepth = (id: string, seen = new Set<string>()): number => {
      if (depthCache.has(id)) return depthCache.get(id)!;
      const node = byId.get(id);
      if (!node || !node.parentId || seen.has(id)) {
        depthCache.set(id, 0);
        return 0;
      }
      seen.add(id);
      const d = 1 + getDepth(node.parentId, seen);
      depthCache.set(id, d);
      return d;
    };

    const grouped = new Map<number, typeof visual.nodes>();
    for (const n of visual.nodes) {
      const step = n.stepOrder > 0 ? n.stepOrder : getDepth(n.id);
      const list = grouped.get(step) ?? [];
      list.push(n);
      grouped.set(step, list);
    }

    const sortedLevels = Array.from(grouped.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([step, nodes]) => ({ step, nodes }));

    return { levels: sortedLevels, parentById: byId };
  }, [visual.nodes]);

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border-2 border-slate-200 bg-white p-5 text-slate-900 shadow-sm space-y-4">
      <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider text-slate-500">
        <span>
          {visual.mode === "FACTOR_TREE" ? "Factor Split" : "Concept Hierarchy"}
        </span>
        <span>{visual.rootLabel}</span>
      </div>

      <div className="space-y-4">
        {levels.map((lvl, lvlIdx) => {
          const threshold = lvlIdx === 0 ? 0 : (lvlIdx / Math.max(1, levels.length)) * 0.72;
          const visible = revealProgress >= threshold;
          return (
            <motion.div
              key={lvl.step}
              initial={false}
              animate={visible ? { opacity: 1, y: 0 } : { opacity: 0.14, y: 6 }}
              transition={{ duration: 0.35 }}
              className="flex flex-wrap items-center justify-center gap-3"
            >
              {lvl.nodes.map((node) => {
                const parent = node.parentId ? parentById.get(node.parentId) : null;
                return (
                  <div key={node.id} className="flex flex-col items-center">
                    {parent && (
                      <span className="mb-1 text-[10px] font-bold text-slate-400">
                        from {parent.label} ↓
                      </span>
                    )}
                    <div
                      className={`rounded-2xl border-2 px-4 py-2 text-sm md:text-base font-black shadow-sm ${
                        node.isLeafHighlight
                          ? "border-emerald-400 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-200"
                          : node.parentId === null
                            ? "border-indigo-400 bg-indigo-50 text-indigo-950"
                            : "border-slate-300 bg-slate-50 text-slate-800"
                      }`}
                    >
                      {node.label}
                    </div>
                  </div>
                );
              })}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

function NumberLineDemoView({
  visual,
  revealProgress,
}: {
  visual: Extract<IntroBeatVisual, { type: "NUMBER_LINE_DEMO" }>;
  revealProgress: number;
  pack: VisualPackStyles;
}) {
  const span = Math.max(1e-6, visual.max - visual.min);
  const toPercent = (v: number) => ((v - visual.min) / span) * 100;

  const ticks = useMemo(() => {
    const out: number[] = [];
    const count = Math.min(25, Math.floor(span / visual.step + 1e-4) + 1);
    for (let i = 0; i < count; i++) {
      out.push(Number((visual.min + i * visual.step).toFixed(6)));
    }
    return out;
  }, [visual.min, visual.step, span]);

  return (
    <div className="mx-auto max-w-3xl rounded-3xl border-2 border-slate-200 bg-white p-6 text-slate-900 shadow-sm">
      <svg viewBox="0 0 600 180" className="w-full overflow-visible">
        {/* Animated Hops */}
        {visual.hops.map((hop, idx) => {
          const threshold = 0.15 + (idx / Math.max(1, visual.hops.length)) * 0.55;
          const visible = revealProgress >= threshold;
          const x1 = 40 + (toPercent(hop.from) / 100) * 520;
          const x2 = 40 + (toPercent(hop.to) / 100) * 520;
          const mx = (x1 + x2) / 2;
          const arcY = 95 - Math.min(58, Math.max(26, Math.abs(x2 - x1) * 0.35));
          return (
            <motion.g
              key={`${hop.from}-${hop.to}-${idx}`}
              initial={false}
              animate={{ opacity: visible ? 1 : 0.12 }}
              transition={{ duration: 0.35 }}
            >
              <path
                d={`M ${x1} 98 Q ${mx} ${arcY} ${x2} 98`}
                fill="none"
                stroke="#6366F1"
                strokeWidth="3"
                strokeDasharray="6 4"
              />
              <circle cx={x2} cy={98} r="4.5" fill="#4F46E5" />
              <text
                x={mx}
                y={arcY - 4}
                textAnchor="middle"
                fontSize="12"
                fontWeight="800"
                fill="#4338CA"
              >
                {hop.label}
              </text>
            </motion.g>
          );
        })}

        {/* Main Axis */}
        <line x1="36" y1="100" x2="564" y2="100" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />

        {/* Ticks */}
        {ticks.map((t) => {
          const x = 40 + (toPercent(t) / 100) * 520;
          return (
            <g key={t}>
              <line x1={x} y1="92" x2={x} y2="108" stroke="#334155" strokeWidth="2.5" />
              <text
                x={x}
                y="128"
                textAnchor="middle"
                fontSize="12"
                fontWeight="800"
                fill="#475569"
              >
                {formatTickValue(t, visual.tickFormat)}
              </text>
            </g>
          );
        })}

        {/* Markers */}
        {visual.markers.map((m, idx) => {
          const x = 40 + (toPercent(m.value) / 100) * 520;
          const visible = revealProgress >= 0.1 + idx * 0.12;
          return (
            <motion.g
              key={`${m.label}-${idx}`}
              initial={false}
              animate={{ opacity: visible ? 1 : 0.2 }}
            >
              <circle cx={x} cy="100" r="8" fill="#10B981" stroke="#FFFFFF" strokeWidth="2.5" />
              <text
                x={x}
                y="156"
                textAnchor="middle"
                fontSize="13"
                fontWeight="900"
                fill="#065F46"
              >
                {m.emoji ? `${m.emoji} ${m.label}` : m.label}
              </text>
            </motion.g>
          );
        })}
      </svg>
    </div>
  );
}

function CoordinateWalkView({
  visual,
  revealProgress,
}: {
  visual: Extract<IntroBeatVisual, { type: "COORDINATE_WALK" }>;
  revealProgress: number;
  pack: VisualPackStyles;
}) {
  const xOrigin = 55;
  const yOrigin = 245;
  const plotSpan = 200;
  const step = plotSpan / visual.maxGrid;
  const targetX = xOrigin + visual.point.x * step;
  const targetY = yOrigin - visual.point.y * step;

  const showXWalk = revealProgress >= 0.18;
  const showYWalk = revealProgress >= 0.48;
  const showPoint = revealProgress >= 0.75;

  return (
    <div className="mx-auto max-w-md rounded-3xl border-2 border-slate-200 bg-white p-4 text-slate-900 shadow-sm">
      <svg viewBox="0 0 310 290" className="w-full">
        {Array.from({ length: visual.maxGrid + 1 }).map((_, n) => {
          const x = xOrigin + n * step;
          const y = yOrigin - n * step;
          return (
            <g key={n}>
              <line
                x1={x}
                y1={yOrigin - plotSpan}
                x2={x}
                y2={yOrigin}
                stroke={n === 0 ? "#1E293B" : "#E2E8F0"}
                strokeWidth={n === 0 ? 2.5 : 1.5}
              />
              <line
                x1={xOrigin}
                y1={y}
                x2={xOrigin + plotSpan}
                y2={y}
                stroke={n === 0 ? "#1E293B" : "#E2E8F0"}
                strokeWidth={n === 0 ? 2.5 : 1.5}
              />
              <text x={x} y={yOrigin + 18} textAnchor="middle" fontSize="11" fontWeight="800" fill="#475569">
                {n}
              </text>
              {n > 0 && (
                <text x={xOrigin - 14} y={y + 4} textAnchor="middle" fontSize="11" fontWeight="800" fill="#475569">
                  {n}
                </text>
              )}
            </g>
          );
        })}

        {/* Step 1: Horizontal X walk */}
        {showXWalk && (
          <g>
            <motion.line
              x1={xOrigin}
              y1={yOrigin}
              x2={targetX}
              y2={yOrigin}
              stroke="#0EA5E9"
              strokeWidth="4.5"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.45 }}
            />
            <text
              x={(xOrigin + targetX) / 2}
              y={yOrigin + 34}
              textAnchor="middle"
              fontSize="11"
              fontWeight="900"
              fill="#0369A1"
            >
              1. {visual.xStepLabel} ({visual.point.x})
            </text>
          </g>
        )}

        {/* Step 2: Vertical Y walk */}
        {showYWalk && (
          <g>
            <motion.line
              x1={targetX}
              y1={yOrigin}
              x2={targetX}
              y2={targetY}
              stroke="#8B5CF6"
              strokeWidth="4.5"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.45 }}
            />
            <text
              x={targetX + 8}
              y={(yOrigin + targetY) / 2}
              fontSize="11"
              fontWeight="900"
              fill="#6D28D9"
            >
              2. {visual.yStepLabel} ({visual.point.y})
            </text>
          </g>
        )}

        {/* Target Point */}
        {showPoint && (
          <motion.g initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
            <circle cx={targetX} cy={targetY} r="12" fill="#10B981" fillOpacity="0.22" />
            <circle cx={targetX} cy={targetY} r="6.5" fill="#10B981" stroke="#FFFFFF" strokeWidth="2.5" />
            <text
              x={targetX}
              y={targetY - 14}
              textAnchor="middle"
              fontSize="13"
              fontWeight="900"
              fill="#065F46"
            >
              {visual.point.emoji ? `${visual.point.emoji} ${visual.point.label}` : visual.point.label}
            </text>
          </motion.g>
        )}
      </svg>
    </div>
  );
}

function TimelineStepDemoView({
  visual,
  revealProgress,
  pack,
}: {
  visual: Extract<IntroBeatVisual, { type: "TIMELINE_STEP_DEMO" }>;
  revealProgress: number;
  pack: VisualPackStyles;
}) {
  return (
    <div className="flex flex-col md:flex-row items-stretch justify-center gap-2.5">
      {visual.steps.map((step, idx) => {
        const threshold = (idx / Math.max(1, visual.steps.length)) * 0.7;
        const visible = revealProgress >= threshold;
        return (
          <React.Fragment key={step.id}>
            <motion.div
              initial={false}
              animate={visible ? { opacity: 1, y: 0 } : { opacity: 0.18, y: 8 }}
              transition={{ duration: 0.35 }}
              className={`flex-1 rounded-2xl p-4 space-y-2 shadow-sm ${pack.surfaceCardClass}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-black ${pack.badgeClass}`}>
                  {step.badge}
                </span>
                {step.emoji && <span className="text-lg">{step.emoji}</span>}
              </div>
              <div className="text-sm font-black">{step.title}</div>
              <p className={`text-xs font-semibold leading-snug ${pack.subtextClass}`}>
                {step.detail}
              </p>
            </motion.div>

            {idx < visual.steps.length - 1 && (
              <div className="hidden md:flex items-center justify-center text-slate-400">
                <ArrowRight className="h-4 w-4" />
              </div>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

function DiagramSpotlightView({
  visual,
  revealProgress,
}: {
  visual: Extract<IntroBeatVisual, { type: "DIAGRAM_SPOTLIGHT" }>;
  revealProgress: number;
  pack: VisualPackStyles;
}) {
  const template = HOTSPOT_TEMPLATES[visual.templateId];
  const anchorIds = visual.spotlights.map((s) => s.anchorId);

  return (
    <div className="space-y-3">
      <div className="relative mx-auto w-full max-w-xl aspect-[4/3] rounded-2xl border-2 border-slate-200 bg-white overflow-hidden shadow-inner">
        <TemplateSvgDiagram templateId={visual.templateId} activeAnchorIds={anchorIds} />

        {visual.spotlights.map((sp, idx) => {
          const anchor = template.anchors[sp.anchorId];
          if (!anchor) return null;
          const threshold = (idx / Math.max(1, visual.spotlights.length)) * 0.65;
          const visible = revealProgress >= threshold;

          return (
            <motion.div
              key={`${sp.anchorId}-${idx}`}
              style={{ left: `${anchor.x}%`, top: `${anchor.y}%` }}
              initial={false}
              animate={visible ? { opacity: 1, scale: 1 } : { opacity: 0.15, scale: 0.85 }}
              transition={{ duration: 0.35 }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
            >
              <div className="flex items-center gap-1 rounded-full border-2 border-indigo-500 bg-indigo-600 px-2.5 py-1 text-xs font-black text-white shadow-md whitespace-nowrap">
                {sp.emoji && <span>{sp.emoji}</span>}
                <span>{sp.label}</span>
              </div>
            </motion.div>
          );
        })}
      </div>

      {visual.spotlights.some((s) => s.detail) && (
        <div className="mx-auto grid max-w-2xl grid-cols-1 sm:grid-cols-2 gap-2.5">
          {visual.spotlights.map((sp, idx) =>
            sp.detail ? (
              <div
                key={`${sp.anchorId}-detail-${idx}`}
                className="rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm"
              >
                <span className="font-black text-indigo-700">
                  {sp.emoji ? `${sp.emoji} ` : ""}
                  {sp.label}:{" "}
                </span>
                {sp.detail}
              </div>
            ) : null
          )}
        </div>
      )}
    </div>
  );
}
