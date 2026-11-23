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
import { ArrowRight, Clock, Gauge, RotateCcw, Sparkles } from "lucide-react";

export interface ConceptStoryboardSceneProps {
  intro: AiStoryboardIntro;
  fallbackVisualPack?: VisualPack;
  beatIndex: number;
  audioProgress: number;
  isPlayingAudio: boolean;
  isPaused: boolean;
  isAutoplayBlocked: boolean;
  muted: boolean;
  playbackRate: 0.75 | 0.95 | 1;
  onSelectBeat: (index: number) => void;
  onReplayBeat: () => void;
  onChangeSpeed: (rate: 0.75 | 0.95 | 1) => void;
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

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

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
  playbackRate,
  onSelectBeat,
  onReplayBeat,
  onChangeSpeed,
}: ConceptStoryboardSceneProps) {
  const beats = intro.beats;
  const activeBeat = beats[Math.min(Math.max(0, beatIndex), beats.length - 1)];
  const pack = resolveVisualPack({
    visualPack: intro.visualPack ?? fallbackVisualPack ?? "default",
  });

  const [mutedProgress, setMutedProgress] = useState(0);
  const [voicedProgress, setVoicedProgress] = useState(0);
  const maxProgressRef = useRef(0);
  const prevAudioProgressRef = useRef(0);

  useEffect(() => {
    maxProgressRef.current = 0;
    prevAudioProgressRef.current = 0;
    setVoicedProgress(0);
    setMutedProgress(0);
  }, [activeBeat.id, beatIndex]);

  // Smooth 4.2s choreography timer in Voice Silenced mode
  useEffect(() => {
    if (!muted) return;
    let rafId = 0;
    const start = performance.now();
    const durationMs = 4200;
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

  // Sync smoothly to 60fps audioProgress; reset cleanly on Replay; freeze in place when paused
  useEffect(() => {
    if (muted) return;
    // Detect explicit beat replay (audioProgress jumped back near 0 while playing)
    if (
      isPlayingAudio &&
      audioProgress < 0.08 &&
      prevAudioProgressRef.current > 0.15
    ) {
      maxProgressRef.current = audioProgress;
      setVoicedProgress(audioProgress);
    } else if (audioProgress > maxProgressRef.current) {
      maxProgressRef.current = audioProgress;
      setVoicedProgress(audioProgress);
    } else if (
      !isPlayingAudio &&
      !isPaused &&
      !isAutoplayBlocked &&
      maxProgressRef.current > 0.85
    ) {
      maxProgressRef.current = 1;
      setVoicedProgress(1);
    }
    prevAudioProgressRef.current = audioProgress;
  }, [muted, audioProgress, isPlayingAudio, isPaused, isAutoplayBlocked]);

  const revealProgress = muted
    ? mutedProgress
    : isAutoplayBlocked && maxProgressRef.current === 0
      ? 0.06
      : voicedProgress;

  const speedOptions: (0.75 | 0.95 | 1)[] = [0.75, 0.95, 1];

  return (
    <div className="w-full max-w-5xl space-y-4">
      {/* Lightweight Theater Header */}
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
      </div>

      {/* Main Theater Card */}
      <div className={`p-5 md:p-7 space-y-5 tactile-card ${pack.boardContainerClass}`}>
        {/* Top Segmented Progress Bar + Speed & Replay Controls */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`text-xs font-black uppercase tracking-wider ${pack.subtextClass}`}>
              Beat {beatIndex + 1} of {beats.length}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              {!muted && (
                <div className="flex items-center rounded-xl border border-slate-300/70 bg-white/95 p-0.5 text-[11px] font-black text-slate-600">
                  <Gauge className="mx-1.5 h-3.5 w-3.5 text-indigo-500" />
                  {speedOptions.map((rate) => {
                    const active = playbackRate === rate;
                    return (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => onChangeSpeed(rate)}
                        className={`rounded-lg px-2 py-1 transition-colors cursor-pointer ${
                          active
                            ? "bg-indigo-600 text-white shadow-sm"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        {rate === 1 ? "1x" : `${rate}x`}
                      </button>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  maxProgressRef.current = 0;
                  setVoicedProgress(0);
                  setMutedProgress(0);
                  onReplayBeat();
                }}
                className="flex items-center gap-1 rounded-xl border border-slate-300/80 bg-white px-2.5 py-1.5 text-xs font-black text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Replay Beat
              </button>
            </div>
          </div>

          {/* Clickable Segmented Progress Track */}
          <div
            className="grid gap-1.5"
            style={{ gridTemplateColumns: `repeat(${beats.length}, minmax(0, 1fr))` }}
          >
            {beats.map((b, idx) => {
              const isPast = idx < beatIndex;
              const isCurrent = idx === beatIndex;
              return (
                <button
                  key={b.id}
                  type="button"
                  title={`Beat ${idx + 1}: ${b.headline}`}
                  onClick={() => onSelectBeat(idx)}
                  className="group relative h-2.5 overflow-hidden rounded-full bg-slate-300/40 cursor-pointer"
                >
                  <div
                    className={`h-full rounded-full ${
                      isPast
                        ? "w-full bg-emerald-500 transition-all duration-300"
                        : isCurrent
                          ? "bg-indigo-500"
                          : "w-0"
                    }`}
                    style={
                      isCurrent
                        ? { width: `${Math.max(4, Math.round(revealProgress * 100))}%` }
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

  const count = visual.callouts.length;
  const activeIdx = visual.callouts.reduce((acc, _, idx) => {
    const start = 0.16 + (idx / count) * 0.68;
    return revealProgress >= start ? idx : acc;
  }, -1);

  return (
    <div className="space-y-4">
      <motion.div
        initial={{ scale: 0.92, opacity: 0, y: 10 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 22 }}
        className={`mx-auto max-w-2xl rounded-3xl p-6 text-center shadow-sm ${pack.surfaceCardClass}`}
      >
        {visual.heroEmoji && <div className="mb-2 text-4xl">{visual.heroEmoji}</div>}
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
          count === 1
            ? "grid-cols-1 max-w-xl mx-auto"
            : count === 2
              ? "grid-cols-1 sm:grid-cols-2"
              : "grid-cols-1 sm:grid-cols-2 md:grid-cols-3"
        }`}
      >
        {visual.callouts.map((c, idx) => {
          const threshold = 0.16 + (idx / count) * 0.68;
          const visible = revealProgress >= threshold;
          const isFocused = activeIdx === idx && revealProgress < 0.96;
          return (
            <motion.div
              key={c.id}
              initial={false}
              animate={
                visible
                  ? {
                      opacity: isFocused || revealProgress >= 0.92 ? 1 : 0.82,
                      y: 0,
                      scale: isFocused ? 1.02 : 1,
                    }
                  : { opacity: 0, y: 16, scale: 0.94 }
              }
              transition={{ duration: 0.35, ease: "easeOut" }}
              className={`rounded-2xl border-2 p-4 shadow-sm transition-shadow ${
                toneClass[c.tone] ?? toneClass.info
              } ${isFocused ? "ring-4 ring-cyan-400/70 shadow-lg" : ""}`}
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
  const leftFocused = revealProgress >= 0.05 && revealProgress < 0.44;
  const rightVisible = revealProgress >= 0.42;
  const rightFocused = revealProgress >= 0.44 && revealProgress < 0.82;
  const showTakeaway = revealProgress >= 0.78;

  const renderSide = (
    side: typeof visual.left,
    cardStyle: string,
    badgeStyle: string,
    visible: boolean,
    focused: boolean,
    baseProgress: number,
    spanProgress: number
  ) => (
    <motion.div
      initial={false}
      animate={
        visible
          ? { opacity: 1, y: 0, scale: focused ? 1.015 : 1 }
          : { opacity: 0, y: 16, scale: 0.95 }
      }
      transition={{ duration: 0.35 }}
      className={`rounded-3xl border-2 p-5 space-y-3 shadow-sm transition-shadow ${cardStyle} ${
        focused ? "ring-4 ring-cyan-400/70 shadow-lg" : ""
      }`}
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
        {side.points.map((pt, i) => {
          const ptThreshold =
            baseProgress + ((i + 1) / Math.max(1, side.points.length + 1)) * spanProgress;
          const ptVisible = revealProgress >= ptThreshold;
          return (
            <motion.li
              key={i}
              initial={false}
              animate={ptVisible ? { opacity: 1, x: 0 } : { opacity: 0, x: -8 }}
              transition={{ duration: 0.25 }}
              className="flex items-start gap-2"
            >
              <span className="mt-0.5 text-xs">•</span>
              <span>{pt}</span>
            </motion.li>
          );
        })}
      </ul>
    </motion.div>
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {renderSide(
          visual.left,
          isMythFact ? "border-rose-300 bg-rose-50 text-rose-950" : pack.surfaceCardClass,
          isMythFact ? "bg-rose-600 text-white" : pack.badgeClass,
          revealProgress >= 0.04,
          leftFocused,
          0.06,
          0.32
        )}
        {renderSide(
          visual.right,
          isMythFact
            ? "border-emerald-300 bg-emerald-50 text-emerald-950"
            : pack.surfaceCardClass,
          isMythFact ? "bg-emerald-600 text-white" : pack.badgeClass,
          rightVisible,
          rightFocused,
          0.44,
          0.32
        )}
      </div>

      {visual.takeaway && (
        <motion.div
          initial={false}
          animate={
            showTakeaway
              ? { opacity: 1, y: 0, scale: 1 }
              : { opacity: 0, y: 10, scale: 0.96 }
          }
          transition={{ duration: 0.35 }}
          className="mx-auto max-w-2xl rounded-2xl border-2 border-amber-300 bg-amber-50 px-4 py-3 text-center text-xs md:text-sm font-black text-amber-950 shadow-sm"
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
  const showSplits = revealProgress >= 0.42;
  const showNote = revealProgress >= 0.72;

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
          const modelThreshold = 0.05 + idx * 0.2;
          const modelVisible = revealProgress >= modelThreshold;
          const activeDenom =
            model.highlightSplitFrom && !showSplits
              ? model.highlightSplitFrom
              : model.denominator;
          const activeNum =
            model.highlightSplitFrom && !showSplits
              ? Math.round((model.numerator * model.highlightSplitFrom) / model.denominator)
              : model.numerator;

          // Sequentially fill shaded slices right after the model appears
          const fillFrac = clamp01((revealProgress - (modelThreshold + 0.06)) / 0.25);
          const litSlices = Math.ceil(fillFrac * activeNum);

          return (
            <motion.div
              key={`${model.label}-${idx}`}
              initial={false}
              animate={
                modelVisible ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 12, scale: 0.96 }
              }
              transition={{ duration: 0.35 }}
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
                  numerator={litSlices}
                  denominator={activeDenom}
                  fill={palette.fill}
                  stroke={palette.stroke}
                />
              ) : (
                <div className="flex h-14 w-full overflow-hidden rounded-2xl border-2 border-slate-300 bg-slate-100">
                  {Array.from({ length: activeDenom }).map((_, i) => (
                    <div
                      key={`${activeDenom}-${i}`}
                      className="flex-1 border-r last:border-r-0 border-white/80 transition-colors duration-300"
                      style={{
                        backgroundColor: i < litSlices ? palette.fill : "#F1F5F9",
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
          animate={showNote ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.94 }}
          transition={{ duration: 0.3 }}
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
            className="transition-colors duration-300"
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
  // Compute clean SVG node coordinates (x: 40..560, y: tier*78 + 38)
  const layout = useMemo(() => {
    const childrenByParent = new Map<string, typeof visual.nodes>();
    let root = visual.nodes[0];
    for (const n of visual.nodes) {
      if (n.parentId === null) {
        root = n;
      } else {
        const arr = childrenByParent.get(n.parentId) ?? [];
        arr.push(n);
        childrenByParent.set(n.parentId, arr);
      }
    }

    const pos = new Map<string, { x: number; y: number; tier: number }>();
    let maxTier = 0;

    const placeSubtree = (
      nodeId: string,
      xMin: number,
      xMax: number,
      tier: number,
      seen = new Set<string>()
    ) => {
      if (seen.has(nodeId)) return;
      seen.add(nodeId);
      maxTier = Math.max(maxTier, tier);
      const cx = (xMin + xMax) / 2;
      const cy = 36 + tier * 76;
      pos.set(nodeId, { x: cx, y: cy, tier });

      const children = childrenByParent.get(nodeId) ?? [];
      if (children.length === 0) return;
      const slice = (xMax - xMin) / children.length;
      children.forEach((child, idx) => {
        placeSubtree(child.id, xMin + idx * slice, xMin + (idx + 1) * slice, tier + 1, seen);
      });
    };

    if (root) {
      placeSubtree(root.id, 30, 570, 0);
    }

    return { pos, maxTier, totalHeight: Math.max(170, 82 + maxTier * 76) };
  }, [visual.nodes]);

  const totalTiers = Math.max(1, layout.maxTier + 1);

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border-2 border-slate-200 bg-white p-5 text-slate-900 shadow-sm space-y-3">
      <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider text-slate-500">
        <span>{visual.mode === "FACTOR_TREE" ? "Factor Split" : "Concept Hierarchy"}</span>
        <span>{visual.rootLabel}</span>
      </div>

      <svg viewBox={`0 0 600 ${layout.totalHeight}`} className="w-full overflow-visible">
        {/* Animated SVG Branch Connectors */}
        {visual.nodes.map((node) => {
          if (!node.parentId) return null;
          const pPos = layout.pos.get(node.parentId);
          const cPos = layout.pos.get(node.id);
          if (!pPos || !cPos) return null;
          const threshold = (cPos.tier / totalTiers) * 0.78 - 0.06;
          const branchProg = clamp01((revealProgress - threshold) / 0.18);
          return (
            <line
              key={`edge-${node.id}`}
              x1={pPos.x}
              y1={pPos.y + 18}
              x2={pPos.x + (cPos.x - pPos.x) * branchProg}
              y2={pPos.y + 18 + (cPos.y - 18 - (pPos.y + 18)) * branchProg}
              stroke="#94A3B8"
              strokeWidth="3"
              strokeLinecap="round"
              opacity={branchProg > 0 ? 1 : 0}
            />
          );
        })}

        {/* Tree Nodes */}
        {visual.nodes.map((node) => {
          const p = layout.pos.get(node.id);
          if (!p) return null;
          const threshold = p.tier === 0 ? 0 : (p.tier / totalTiers) * 0.78;
          const visible = revealProgress >= threshold;
          const leafGlow = node.isLeafHighlight && revealProgress >= 0.82;
          const pillW = Math.max(58, Math.min(148, node.label.length * 10 + 28));
          const fill = leafGlow
            ? "#ECFDF5"
            : node.parentId === null
              ? "#EEF2FF"
              : "#F8FAFC";
          const stroke = leafGlow
            ? "#10B981"
            : node.parentId === null
              ? "#6366F1"
              : "#CBD5E1";
          const textFill = leafGlow
            ? "#065F46"
            : node.parentId === null
              ? "#1E1B4B"
              : "#1E293B";

          return (
            <motion.g
              key={node.id}
              initial={false}
              animate={visible ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.75 }}
              transition={{ duration: 0.3 }}
            >
              <rect
                x={p.x - pillW / 2}
                y={p.y - 18}
                width={pillW}
                height={36}
                rx={12}
                fill={fill}
                stroke={stroke}
                strokeWidth={leafGlow ? 3 : 2}
              />
              <text
                x={p.x}
                y={p.y + 5}
                textAnchor="middle"
                fontSize="13"
                fontWeight="900"
                fill={textFill}
              >
                {node.label}
              </text>
            </motion.g>
          );
        })}
      </svg>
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
  const toX = (v: number) => 40 + ((v - visual.min) / span) * 520;

  const ticks = useMemo(() => {
    const out: number[] = [];
    const count = Math.min(25, Math.floor(span / visual.step + 1e-4) + 1);
    for (let i = 0; i < count; i++) {
      out.push(Number((visual.min + i * visual.step).toFixed(6)));
    }
    return out;
  }, [visual.min, visual.step, span]);

  const hopCount = visual.hops.length;

  return (
    <div className="mx-auto max-w-3xl rounded-3xl border-2 border-slate-200 bg-white p-6 text-slate-900 shadow-sm">
      <svg viewBox="0 0 600 185" className="w-full overflow-visible">
        {/* Main Axis draws smoothly on beat entry */}
        <motion.line
          x1="36"
          y1="100"
          x2="564"
          y2="100"
          stroke="#1E293B"
          strokeWidth="3.5"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.45 }}
        />

        {/* Ticks */}
        {ticks.map((t) => {
          const x = toX(t);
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

        {/* Kinetic Hop Arcs + Traveling Dot */}
        {visual.hops.map((hop, idx) => {
          const hopStart = 0.14 + (idx / Math.max(1, hopCount)) * 0.62;
          const hopWindow = 0.58 / Math.max(1, hopCount);
          const t = clamp01((revealProgress - hopStart) / hopWindow);
          const x1 = toX(hop.from);
          const x2 = toX(hop.to);
          const mx = (x1 + x2) / 2;
          const arcY = 95 - Math.min(58, Math.max(28, Math.abs(x2 - x1) * 0.35));
          // Quadratic Bezier point at t for moving marker
          const dotX = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2;
          const dotY = (1 - t) * (1 - t) * 98 + 2 * (1 - t) * t * arcY + t * t * 98;

          return (
            <g key={`${hop.from}-${hop.to}-${idx}`} opacity={t > 0 ? 1 : 0}>
              <path
                d={`M ${x1} 98 Q ${mx} ${arcY} ${x2} 98`}
                fill="none"
                stroke="#6366F1"
                strokeWidth="3.5"
                strokeDasharray="6 4"
                pathLength={1}
                strokeDashoffset={1 - t}
              />
              {t > 0 && t < 1 && (
                <circle cx={dotX} cy={dotY} r="6.5" fill="#4F46E5" stroke="#FFFFFF" strokeWidth="2" />
              )}
              {t >= 0.98 && <circle cx={x2} cy={98} r="4.5" fill="#4F46E5" />}
              {t > 0.35 && (
                <text
                  x={mx}
                  y={arcY - 4}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="900"
                  fill="#4338CA"
                >
                  {hop.label}
                </text>
              )}
            </g>
          );
        })}

        {/* Markers */}
        {visual.markers.map((m, idx) => {
          const x = toX(m.value);
          const markerThreshold =
            hopCount > 0 ? 0.25 + (idx / Math.max(1, visual.markers.length)) * 0.55 : 0.18 + idx * 0.16;
          const visible = revealProgress >= markerThreshold;
          return (
            <motion.g
              key={`${m.label}-${idx}`}
              initial={false}
              animate={visible ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.7 }}
              transition={{ duration: 0.28 }}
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

  // 4-phase kinetic choreography:
  // 0.00..0.22: Origin pulse
  // 0.22..0.55: Smooth X walk + live step count
  // 0.55..0.82: Smooth Y climb + live step count
  // 0.82..1.00: Pin + coordinate badge pop
  const xFrac = clamp01((revealProgress - 0.22) / 0.33);
  const yFrac = clamp01((revealProgress - 0.55) / 0.27);
  const showPoint = revealProgress >= 0.82;

  const curX = xOrigin + (targetX - xOrigin) * xFrac;
  const curY = yOrigin + (targetY - yOrigin) * yFrac;
  const curXStep = Math.round(visual.point.x * xFrac);
  const curYStep = Math.round(visual.point.y * yFrac);

  return (
    <div className="mx-auto max-w-md rounded-3xl border-2 border-slate-200 bg-white p-4 text-slate-900 shadow-sm">
      <svg viewBox="0 0 320 295" className="w-full">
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

        {/* Phase 1: Origin Radar Pulse */}
        <motion.circle
          cx={xOrigin}
          cy={yOrigin}
          r="11"
          fill="#0EA5E9"
          animate={
            revealProgress < 0.28
              ? { opacity: [0.45, 0.1, 0.45], scale: [0.9, 1.35, 0.9] }
              : { opacity: 0.15, scale: 1 }
          }
          transition={{ repeat: Infinity, duration: 1.1 }}
        />
        <circle cx={xOrigin} cy={yOrigin} r="4.5" fill="#0284C7" />

        {/* Phase 2: Continuous X Walk */}
        {xFrac > 0 && (
          <g>
            <line
              x1={xOrigin}
              y1={yOrigin}
              x2={curX}
              y2={yOrigin}
              stroke="#0EA5E9"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <text
              x={(xOrigin + targetX) / 2}
              y={yOrigin + 35}
              textAnchor="middle"
              fontSize="11"
              fontWeight="900"
              fill="#0369A1"
            >
              1. {visual.xStepLabel} ({curXStep}/{visual.point.x})
            </text>
          </g>
        )}

        {/* Phase 3: Continuous Y Climb */}
        {yFrac > 0 && (
          <g>
            <line
              x1={targetX}
              y1={yOrigin}
              x2={targetX}
              y2={curY}
              stroke="#8B5CF6"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <text
              x={targetX + 10}
              y={(yOrigin + targetY) / 2}
              fontSize="11"
              fontWeight="900"
              fill="#6D28D9"
            >
              2. {visual.yStepLabel} ({curYStep}/{visual.point.y})
            </text>
          </g>
        )}

        {/* Active Traveling Dot */}
        {!showPoint && (
          <circle
            cx={curX}
            cy={curY}
            r="7"
            fill={yFrac > 0 ? "#8B5CF6" : "#0EA5E9"}
            stroke="#FFFFFF"
            strokeWidth="2.5"
          />
        )}

        {/* Phase 4: Destination Pin */}
        {showPoint && (
          <motion.g initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
            <circle cx={targetX} cy={targetY} r="13" fill="#10B981" fillOpacity="0.25" />
            <circle cx={targetX} cy={targetY} r="6.5" fill="#10B981" stroke="#FFFFFF" strokeWidth="2.5" />
            <text
              x={targetX}
              y={targetY - 15}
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
  const count = visual.steps.length;
  const activeIdx = visual.steps.reduce((acc, _, idx) => {
    const start = (idx / count) * 0.78;
    return revealProgress >= start ? idx : acc;
  }, 0);

  return (
    <div className="flex flex-col md:flex-row items-stretch justify-center gap-2.5">
      {visual.steps.map((step, idx) => {
        const threshold = (idx / count) * 0.78;
        const visible = revealProgress >= threshold;
        const isFocused = activeIdx === idx && revealProgress < 0.96;
        return (
          <React.Fragment key={step.id}>
            <motion.div
              initial={false}
              animate={
                visible
                  ? { opacity: 1, y: 0, scale: isFocused ? 1.02 : 1 }
                  : { opacity: 0, y: 12, scale: 0.95 }
              }
              transition={{ duration: 0.3 }}
              className={`flex-1 rounded-2xl p-4 space-y-2 shadow-sm transition-shadow ${
                pack.surfaceCardClass
              } ${isFocused ? "ring-4 ring-cyan-400/70 shadow-lg" : ""}`}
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

            {idx < count - 1 && (
              <motion.div
                initial={false}
                animate={{ opacity: revealProgress >= ((idx + 1) / count) * 0.78 ? 1 : 0 }}
                className="hidden md:flex items-center justify-center text-indigo-400"
              >
                <ArrowRight className="h-4 w-4" />
              </motion.div>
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
  const count = visual.spotlights.length;
  const activeIdx = visual.spotlights.reduce((acc, _, idx) => {
    const start = 0.08 + (idx / count) * 0.72;
    return revealProgress >= start ? idx : acc;
  }, 0);

  return (
    <div className="space-y-3">
      <div className="relative mx-auto w-full max-w-xl aspect-[4/3] rounded-2xl border-2 border-slate-200 bg-white overflow-hidden shadow-inner">
        <TemplateSvgDiagram templateId={visual.templateId} activeAnchorIds={anchorIds} />

        {visual.spotlights.map((sp, idx) => {
          const anchor = template.anchors[sp.anchorId];
          if (!anchor) return null;
          const threshold = 0.08 + (idx / count) * 0.72;
          const visible = revealProgress >= threshold;
          const isFocused = activeIdx === idx && revealProgress < 0.96;

          return (
            <motion.div
              key={`${sp.anchorId}-${idx}`}
              style={{ left: `${anchor.x}%`, top: `${anchor.y}%` }}
              initial={false}
              animate={
                visible
                  ? {
                      opacity: isFocused || revealProgress >= 0.92 ? 1 : 0.55,
                      scale: isFocused ? 1.08 : 0.96,
                    }
                  : { opacity: 0, scale: 0.7 }
              }
              transition={{ duration: 0.3 }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
            >
              {isFocused && (
                <motion.span
                  className="absolute inset-0 -m-1.5 rounded-full bg-cyan-400/50"
                  animate={{ scale: [1, 1.45, 1], opacity: [0.7, 0.1, 0.7] }}
                  transition={{ repeat: Infinity, duration: 1.2 }}
                />
              )}
              <div
                className={`relative flex items-center gap-1 rounded-full border-2 px-2.5 py-1 text-xs font-black text-white shadow-md whitespace-nowrap ${
                  isFocused
                    ? "border-cyan-300 bg-indigo-600 ring-2 ring-cyan-300/70"
                    : "border-indigo-400 bg-indigo-600"
                }`}
              >
                {sp.emoji && <span>{sp.emoji}</span>}
                <span>{sp.label}</span>
              </div>
            </motion.div>
          );
        })}
      </div>

      {visual.spotlights.some((s) => s.detail) && (
        <div className="mx-auto grid max-w-2xl grid-cols-1 sm:grid-cols-2 gap-2.5">
          {visual.spotlights.map((sp, idx) => {
            if (!sp.detail) return null;
            const threshold = 0.08 + (idx / count) * 0.72;
            const visible = revealProgress >= threshold;
            const isFocused = activeIdx === idx && revealProgress < 0.96;
            return (
              <motion.div
                key={`${sp.anchorId}-detail-${idx}`}
                initial={false}
                animate={
                  visible
                    ? { opacity: isFocused || revealProgress >= 0.92 ? 1 : 0.65, y: 0 }
                    : { opacity: 0, y: 8 }
                }
                className={`rounded-2xl border px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm ${
                  isFocused
                    ? "border-indigo-400 bg-indigo-50 ring-2 ring-indigo-300"
                    : "border-slate-200 bg-white"
                }`}
              >
                <span className="font-black text-indigo-700">
                  {sp.emoji ? `${sp.emoji} ` : ""}
                  {sp.label}:{" "}
                </span>
                {sp.detail}
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
