"use client";

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { IntroTurnContext, TheaterBundleIntro, VisualPack } from "@/lib/cartridge/schema";
import {
  loadTheaterManifest,
  TheaterBeat,
  TheaterCheckpoint,
  TheaterManifest,
} from "@/lib/cartridge/theaterManifest";
import { resolveVisualPack } from "@/components/visualPacks";
import {
  AlertCircle,
  Captions,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Film,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from "lucide-react";

export interface MediaTheaterHandle {
  pause: () => void;
  getIntroTurnContext: () => IntroTurnContext;
}

export interface MediaTheaterSceneProps {
  intro: TheaterBundleIntro;
  fallbackVisualPack?: VisualPack;
  muted: boolean;
  exitLabel: string;
  onExitIntro: () => void;
  onBeatChange?: (
    beatInfo: {
      beatIndex: number;
      totalBeats: number;
      headline: string;
      narration: string;
      hasStarted: boolean;
    } | null
  ) => void;
  onCheckpointChange?: (checkpoint: TheaterCheckpoint | null) => void;
}

function formatDurationLabel(seconds: number): string {
  const rounded = Math.max(1, Math.round(seconds));
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  if (mins === 0) return `~${secs}s`;
  return secs === 0 ? `~${mins} min` : `~${mins}m ${secs}s`;
}

function formatTimestamp(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const r = safe % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

function resolveBeatIndexAtTime(beats: TheaterBeat[], timeSec: number): number {
  if (beats.length === 0) return 0;
  for (let i = beats.length - 1; i >= 0; i -= 1) {
    if (timeSec >= beats[i].startSec - 0.05) {
      return i;
    }
  }
  return 0;
}

export const MediaTheaterScene = forwardRef<
  MediaTheaterHandle,
  MediaTheaterSceneProps
>(function MediaTheaterScene(
  {
    intro,
    fallbackVisualPack,
    muted,
    exitLabel,
    onExitIntro,
    onBeatChange,
    onCheckpointChange,
  },
  ref
) {
  const pack = resolveVisualPack({
    visualPack: intro.visualPack ?? fallbackVisualPack ?? "default",
  });

  const [manifest, setManifest] = useState<TheaterManifest | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hasStartedPlayback, setHasStartedPlayback] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<0.75 | 0.95 | 1>(0.95);
  const [activeBeatIndex, setActiveBeatIndex] = useState(0);
  const [activeBeatProgress, setActiveBeatProgress] = useState(0);
  const [showEndShield, setShowEndShield] = useState(false);
  const [activeCheckpoint, setActiveCheckpoint] =
    useState<TheaterCheckpoint | null>(null);
  const [checkpointChoiceId, setCheckpointChoiceId] = useState<string | null>(
    null
  );

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const manifestRef = useRef<TheaterManifest | null>(null);
  const activeBeatIndexRef = useRef(0);
  const currentTimeRef = useRef(0);
  const playbackRateRef = useRef<0.75 | 0.95 | 1>(0.95);
  const triggeredCheckpointIdsRef = useRef<Set<string>>(new Set());
  const activeCheckpointRef = useRef<TheaterCheckpoint | null>(null);

  const hasStartedPlaybackRef = useRef(false);
  hasStartedPlaybackRef.current = hasStartedPlayback;
  manifestRef.current = manifest;
  activeBeatIndexRef.current = activeBeatIndex;
  playbackRateRef.current = playbackRate;
  activeCheckpointRef.current = activeCheckpoint;

  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    setManifest(null);
    setHasStartedPlayback(false);
    setIsPlaying(false);
    setActiveBeatIndex(0);
    setActiveBeatProgress(0);
    setShowEndShield(false);
    setActiveCheckpoint(null);
    setCheckpointChoiceId(null);
    triggeredCheckpointIdsRef.current.clear();
    currentTimeRef.current = 0;

    loadTheaterManifest(intro.manifestUrl)
      .then((loaded) => {
        if (cancelled) return;
        setManifest(loaded);
        const firstBeat = loaded.beats[0];
        if (firstBeat) {
          onBeatChange?.({
            beatIndex: 0,
            totalBeats: loaded.beats.length,
            headline: firstBeat.headline,
            narration: firstBeat.narration,
            hasStarted: false,
          });
        }
        onCheckpointChange?.(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoadError(
          err instanceof Error ? err.message : "Unable to load media lesson."
        );
      });

    return () => {
      cancelled = true;
    };
  }, [intro.manifestUrl, onBeatChange]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = muted;
  }, [muted]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.playbackRate = playbackRate;
    (vid as unknown as { preservesPitch?: boolean }).preservesPitch = true;
  }, [playbackRate, manifest]);

  useImperativeHandle(ref, () => ({
    pause: () => {
      const vid = videoRef.current;
      if (vid && !vid.paused) {
        vid.pause();
      }
    },
    getIntroTurnContext: (): IntroTurnContext => {
      const loaded = manifestRef.current;
      const idx = activeBeatIndexRef.current;
      const beat = loaded?.beats[idx];
      return {
        mode: "THEATER_BUNDLE",
        title: loaded?.title || intro.title,
        beatIndex: loaded ? idx : undefined,
        totalBeats: loaded?.beats.length,
        beatHeadline: beat?.headline,
        beatNarration: beat?.narration,
        visualSummary: beat?.visualSummary,
        currentTimeSec: Math.floor(
          videoRef.current?.currentTime ?? currentTimeRef.current
        ),
        keyTakeaways: intro.keyTakeaways,
        coachPrompt: intro.coachPrompt,
      };
    },
  }));

  const syncTimeAndSideEffects = useCallback(
    (t: number) => {
      currentTimeRef.current = t;
      const loaded = manifestRef.current;
      if (!loaded) return;

      const nextBeatIdx = resolveBeatIndexAtTime(loaded.beats, t);
      const beat = loaded.beats[nextBeatIdx];
      if (nextBeatIdx !== activeBeatIndexRef.current) {
        activeBeatIndexRef.current = nextBeatIdx;
        setActiveBeatIndex(nextBeatIdx);
        if (beat) {
          onBeatChange?.({
            beatIndex: nextBeatIdx,
            totalBeats: loaded.beats.length,
            headline: beat.headline,
            narration: beat.narration,
            hasStarted: hasStartedPlaybackRef.current,
          });
        }
      }

      if (beat) {
        const span = Math.max(0.25, beat.endSec - beat.startSec);
        const frac = Math.max(0, Math.min(1, (t - beat.startSec) / span));
        setActiveBeatProgress(frac);
      }

      if (!activeCheckpointRef.current && loaded.checkpoints.length > 0) {
        for (const cp of loaded.checkpoints) {
          if (
            !triggeredCheckpointIdsRef.current.has(cp.id) &&
            t >= cp.timeSec &&
            t <= cp.timeSec + 2.5
          ) {
            triggeredCheckpointIdsRef.current.add(cp.id);
            videoRef.current?.pause();
            setCheckpointChoiceId(null);
            setActiveCheckpoint(cp);
            onCheckpointChange?.(cp);
            break;
          }
        }
      }
    },
    [onBeatChange, onCheckpointChange]
  );

  // Local 60fps progress loop only while <video> is actively playing (never triggers parent re-renders)
  useEffect(() => {
    if (!isPlaying || !manifest) return;
    let rafId = 0;
    const tick = () => {
      const vid = videoRef.current;
      if (!vid || vid.paused || vid.ended) return;
      syncTimeAndSideEffects(vid.currentTime);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, manifest, syncTimeAndSideEffects]);

  const activeBeat = useMemo(() => {
    if (!manifest || manifest.beats.length === 0) return null;
    return (
      manifest.beats[Math.min(activeBeatIndex, manifest.beats.length - 1)] ??
      manifest.beats[0]
    );
  }, [manifest, activeBeatIndex]);

  const playFromCurrent = async () => {
    const vid = videoRef.current;
    if (!vid) return;
    hasStartedPlaybackRef.current = true;
    setHasStartedPlayback(true);
    setShowEndShield(false);
    const loaded = manifestRef.current;
    const currentBeat = loaded?.beats[activeBeatIndexRef.current];
    if (loaded && currentBeat) {
      onBeatChange?.({
        beatIndex: activeBeatIndexRef.current,
        totalBeats: loaded.beats.length,
        headline: currentBeat.headline,
        narration: currentBeat.narration,
        hasStarted: true,
      });
    }
    vid.muted = muted;
    vid.playbackRate = playbackRateRef.current;
    (vid as unknown as { preservesPitch?: boolean }).preservesPitch = true;
    try {
      await vid.play();
    } catch {
      // If browser blocks playback, leave controls ready for retry
    }
  };

  const seekToBeat = (index: number, autoPlay = true) => {
    if (!manifest || !videoRef.current) return;
    const clamped = Math.max(0, Math.min(index, manifest.beats.length - 1));
    const targetBeat = manifest.beats[clamped];
    if (!targetBeat) return;

    setActiveCheckpoint(null);
    onCheckpointChange?.(null);
    setCheckpointChoiceId(null);
    setShowEndShield(false);
    setActiveBeatIndex(clamped);
    activeBeatIndexRef.current = clamped;
    setActiveBeatProgress(0);
    if (autoPlay) {
      hasStartedPlaybackRef.current = true;
    }
    onBeatChange?.({
      beatIndex: clamped,
      totalBeats: manifest.beats.length,
      headline: targetBeat.headline,
      narration: targetBeat.narration,
      hasStarted: autoPlay || hasStartedPlaybackRef.current,
    });

    const vid = videoRef.current;
    vid.currentTime = targetBeat.startSec;
    currentTimeRef.current = targetBeat.startSec;
    if (autoPlay) {
      void playFromCurrent();
    }
  };

  const handleTogglePlay = () => {
    const vid = videoRef.current;
    if (!vid || activeCheckpoint) return;
    if (showEndShield) {
      handleReplayLesson();
      return;
    }
    if (vid.paused || vid.ended) {
      void playFromCurrent();
    } else {
      vid.pause();
    }
  };

  const handleRewind10s = () => {
    const vid = videoRef.current;
    if (!vid) return;
    setActiveCheckpoint(null);
    onCheckpointChange?.(null);
    setCheckpointChoiceId(null);
    setShowEndShield(false);
    const target = Math.max(0, vid.currentTime - 10);
    vid.currentTime = target;
    syncTimeAndSideEffects(target);
    if (vid.paused) {
      void playFromCurrent();
    }
  };

  const handleReplayLesson = () => {
    triggeredCheckpointIdsRef.current.clear();
    seekToBeat(0, true);
  };

  const handleResumeAfterCheckpoint = () => {
    setActiveCheckpoint(null);
    onCheckpointChange?.(null);
    setCheckpointChoiceId(null);
    void playFromCurrent();
  };

  const speedOptions: (0.75 | 0.95 | 1)[] = [0.75, 0.95, 1];
  const nextSpeedRate =
    speedOptions[(speedOptions.indexOf(playbackRate) + 1) % speedOptions.length];

  const totalBeats = manifest?.beats.length ?? 0;
  const hasMoreBeats = totalBeats > 0 && activeBeatIndex + 1 < totalBeats;

  return (
    <div className="w-full space-y-3">
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 tactile-card">
            <Film className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                Stage 0 · Concept Theater
              </span>
              <span className="flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                <Clock className="h-3 w-3" />
                {formatDurationLabel(
                  manifest?.durationSec ?? intro.estimatedSeconds
                )}
              </span>
            </div>
            <h2 className="mt-0.5 text-base md:text-lg font-black tracking-tight text-slate-800">
              {manifest?.title || intro.title}
            </h2>
          </div>
        </div>
      </div>

      {/* Main Theater Card */}
      <div className={`p-4 md:p-5 space-y-3.5 tactile-card ${pack.boardContainerClass}`}>
        {loadError ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border-2 border-rose-300 bg-rose-50 p-6 text-sm font-bold text-rose-900">
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
            <span>{loadError}</span>
          </div>
        ) : !manifest ? (
          <div className="flex aspect-video w-full items-center justify-center rounded-2xl border border-slate-200 bg-slate-100/80 text-sm font-bold text-slate-500">
            Loading concept theater…
          </div>
        ) : (
          <>
            {/* Top Beat Progress Header + Speed & Replay */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-xs font-black uppercase tracking-wider ${pack.subtextClass}`}
                  >
                    Beat {activeBeatIndex + 1} of {manifest.beats.length}
                  </span>
                  {activeBeat && (
                    <span
                      className={`text-xs md:text-sm font-black ${pack.headingTextClass}`}
                    >
                      · {activeBeat.headline}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    title="Cycle playback speed (0.75x / 0.95x / 1x)"
                    onClick={() => setPlaybackRate(nextSpeedRate)}
                    className="flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-300/80 bg-white px-2.5 py-1 text-xs font-black text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors touch-manipulation"
                  >
                    <Gauge className="h-3.5 w-3.5 text-indigo-500" />
                    <span>{playbackRate === 1 ? "1x" : `${playbackRate}x`}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => seekToBeat(activeBeatIndex, true)}
                    className="flex min-h-[36px] items-center gap-1 rounded-xl border border-slate-300/80 bg-white px-2.5 py-1 text-xs font-black text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors touch-manipulation"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Replay Beat</span>
                  </button>
                </div>
              </div>

              {/* Clickable Segmented Beat Track */}
              <div
                className="grid gap-1.5"
                style={{
                  gridTemplateColumns: `repeat(${manifest.beats.length}, minmax(0, 1fr))`,
                }}
              >
                {manifest.beats.map((b, idx) => {
                  const isPast = idx < activeBeatIndex;
                  const isCurrent = idx === activeBeatIndex;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      title={`Beat ${idx + 1}: ${b.headline}`}
                      onClick={() => seekToBeat(idx, true)}
                      className="group relative py-1.5 cursor-pointer touch-manipulation"
                    >
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-300/40">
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
                              ? {
                                  width: `${Math.max(
                                    4,
                                    Math.round(activeBeatProgress * 100)
                                  )}%`,
                                }
                              : undefined
                          }
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Single Continuous Chaptered Video Viewport */}
            <div className="relative mx-auto w-full aspect-video overflow-hidden rounded-2xl border-2 border-slate-900/15 bg-slate-950 shadow-lg">
              <video
                ref={videoRef}
                src={manifest.mediaSrc}
                playsInline
                preload="metadata"
                muted={muted}
                onPlay={() => {
                  setIsPlaying(true);
                  setHasStartedPlayback(true);
                  setShowEndShield(false);
                }}
                onPause={() => setIsPlaying(false)}
                onTimeUpdate={(e) =>
                  syncTimeAndSideEffects(e.currentTarget.currentTime)
                }
                onEnded={() => {
                  setIsPlaying(false);
                  setActiveBeatProgress(1);
                  setShowEndShield(true);
                }}
                className="h-full w-full object-contain"
              />

              {/* Silent-on-Mount Tap-to-Play Cover (ADR-016 iPad Gesture Unlock) */}
              {!hasStartedPlayback && !isPlaying && !showEndShield && (
                <button
                  type="button"
                  onClick={() => void playFromCurrent()}
                  className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-slate-950/55 text-white backdrop-blur-[1px] transition-colors hover:bg-slate-950/45 cursor-pointer touch-manipulation"
                >
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-600 text-white shadow-xl ring-4 ring-white/30">
                    <Play className="ml-1 h-7 w-7 fill-current" />
                  </span>
                  <span className="rounded-full bg-slate-900/85 px-4 py-1.5 text-sm font-black tracking-tight">
                    Play Concept Lesson
                  </span>
                  {muted && (
                    <span className="text-xs font-bold text-amber-200">
                      Read-Along Mode (Captions On)
                    </span>
                  )}
                </button>
              )}

              {/* Manifest-Driven Pause & Predict Checkpoint Overlay */}
              {activeCheckpoint && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/92 p-4 sm:p-6 text-white backdrop-blur-sm overflow-y-auto">
                  <div className="w-full max-w-lg space-y-3 rounded-2xl border border-indigo-400/40 bg-slate-900/95 p-4 sm:p-5 shadow-xl">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                        Pause &amp; Predict · {formatTimestamp(activeCheckpoint.timeSec)}
                      </span>
                      {!checkpointChoiceId && (
                        <button
                          type="button"
                          onClick={handleResumeAfterCheckpoint}
                          className="text-[11px] font-bold text-slate-400 hover:text-white cursor-pointer"
                        >
                          Skip →
                        </button>
                      )}
                    </div>

                    <h4 className="text-sm sm:text-base font-black leading-snug text-white">
                      {activeCheckpoint.question}
                    </h4>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {activeCheckpoint.options.map((opt, idx) => {
                        const isSelected = checkpointChoiceId === opt.id;
                        const letter = String.fromCharCode(65 + idx);
                        const showResult = Boolean(checkpointChoiceId);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={showResult}
                            onClick={() => setCheckpointChoiceId(opt.id)}
                            className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-black transition-all touch-manipulation ${
                              showResult
                                ? opt.isCorrect
                                  ? "border-emerald-400 bg-emerald-950/90 text-emerald-200"
                                  : isSelected
                                    ? "border-amber-400 bg-amber-950/80 text-amber-200"
                                    : "border-slate-700 bg-slate-800/50 text-slate-400 opacity-70"
                                : "border-slate-700 bg-slate-800 text-slate-100 hover:border-indigo-400 hover:bg-slate-700 cursor-pointer"
                            }`}
                          >
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-[11px] font-black text-white">
                              {letter}
                            </span>
                            <span className="leading-snug">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {checkpointChoiceId && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span
                          className={`text-xs font-black ${
                            activeCheckpoint.options.find(
                              (o) => o.id === checkpointChoiceId
                            )?.isCorrect
                              ? "text-emerald-300"
                              : "text-amber-300"
                          }`}
                        >
                          {activeCheckpoint.options.find(
                            (o) => o.id === checkpointChoiceId
                          )?.isCorrect
                            ? "Nice prediction! Watch how it plays out."
                            : "Good guess — watch what happens next!"}
                        </span>
                        <button
                          type="button"
                          onClick={handleResumeAfterCheckpoint}
                          className="tactile-btn-emerald min-h-[40px] rounded-xl px-4 py-1.5 text-xs font-black text-white cursor-pointer touch-manipulation"
                        >
                          Continue ▶
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* End-Screen Shield (reveals Key Takeaways only after lesson completes) */}
              {showEndShield && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3.5 bg-slate-950/92 p-5 sm:p-6 text-center text-white overflow-y-auto">
                  <CheckCircle2 className="h-9 w-9 shrink-0 text-emerald-400" />
                  <h3 className="text-lg sm:text-xl font-black">
                    Concept Lesson Complete!
                  </h3>
                  {intro.keyTakeaways && intro.keyTakeaways.length > 0 && (
                    <div className="w-full max-w-xl rounded-2xl border border-indigo-400/35 bg-slate-900/90 p-3.5 text-left space-y-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-indigo-300">
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Key Takeaways</span>
                      </div>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs font-bold text-slate-100">
                        {intro.keyTakeaways.map((item, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-2 rounded-xl bg-slate-800/80 px-2.5 py-1.5 border border-slate-700/80"
                          >
                            <span className="mt-0.5 text-emerald-400">•</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div className="flex flex-wrap justify-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={handleReplayLesson}
                      className="min-h-[44px] rounded-2xl border border-slate-600 bg-slate-800 px-4 py-2 text-xs font-black text-white hover:bg-slate-700 cursor-pointer touch-manipulation"
                    >
                      Replay Lesson
                    </button>
                    <button
                      type="button"
                      onClick={onExitIntro}
                      className="tactile-btn-emerald min-h-[44px] rounded-2xl px-5 py-2 text-xs font-black text-white cursor-pointer touch-manipulation"
                    >
                      {exitLabel}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Read-Along Synced Caption Strip (always prominent when Voice Silenced) */}
            {activeBeat && (muted || hasStartedPlayback) && (
              <div
                className={`rounded-2xl border px-4 py-2.5 text-xs md:text-sm font-bold leading-snug ${
                  muted
                    ? "border-indigo-300 bg-indigo-50/95 text-indigo-950"
                    : "border-slate-200 bg-white/95 text-slate-700"
                }`}
              >
                <div className="flex items-start gap-2">
                  <Captions
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      muted ? "text-indigo-600" : "text-slate-400"
                    }`}
                  />
                  <span>{activeBeat.narration}</span>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Unified Bottom Transport Bar */}
      {manifest && (
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => seekToBeat(activeBeatIndex - 1, true)}
            disabled={activeBeatIndex <= 0}
            className="flex min-h-[44px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-black text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-40 cursor-pointer transition-colors touch-manipulation"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Prev</span>
          </button>

          <button
            type="button"
            onClick={handleRewind10s}
            className="flex min-h-[44px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-700 shadow-sm hover:bg-slate-50 cursor-pointer transition-colors touch-manipulation"
          >
            <RotateCcw className="h-3.5 w-3.5 text-indigo-600" />
            <span>10s</span>
          </button>

          <button
            type="button"
            onClick={handleTogglePlay}
            className={`flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black shadow-sm cursor-pointer transition-colors touch-manipulation ${
              !isPlaying
                ? "tactile-btn-primary text-white"
                : "border border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>{hasStartedPlayback ? "Resume" : "Play Lesson"}</span>
              </>
            )}
          </button>

          {hasMoreBeats && (
            <button
              type="button"
              onClick={() => seekToBeat(activeBeatIndex + 1, true)}
              className="flex min-h-[44px] items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-black text-indigo-700 shadow-sm hover:bg-indigo-100 cursor-pointer transition-colors touch-manipulation"
            >
              <span>Next Beat</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onExitIntro}
            className={`flex min-h-[44px] items-center gap-1 rounded-xl px-4 py-2 text-xs font-black cursor-pointer transition-colors touch-manipulation ${
              !hasMoreBeats || showEndShield
                ? "tactile-btn-emerald text-white shadow-sm"
                : "border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
            }`}
          >
            <span>{exitLabel}</span>
          </button>
        </div>
      )}
    </div>
  );
});
