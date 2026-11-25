"use client";

import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  HumanVideoIntro,
  VideoChapter,
  VideoCheckpoint,
  VisualPack,
} from "@/lib/cartridge/schema";
import {
  cleanChapterLabel,
  parseIntroVideoUrl,
} from "@/lib/cartridge/videoUrl";
import { resolveVisualPack } from "@/components/visualPacks";
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  Clock,
  ExternalLink,
  Film,
  Gauge,
  RotateCcw,
  Sparkles,
} from "lucide-react";

export interface HumanVideoHandle {
  pauseVideo: () => void;
  getCurrentTimeSec: () => number | undefined;
}

export interface HumanVideoSceneProps {
  intro: HumanVideoIntro;
  fallbackVisualPack?: VisualPack;
  muted: boolean;
  exitLabel: string;
  activeChapterLabel?: string;
  onSelectChapter?: (chapter: VideoChapter) => void;
  onExitIntro: () => void;
}

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  setPlaybackRate: (suggestedRate: number) => void;
  destroy: () => void;
}

interface YTGlobal {
  Player: new (
    el: HTMLElement,
    options: {
      videoId: string;
      host?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (ev: { target: YTPlayerInstance }) => void;
        onStateChange?: (ev: { data: number; target: YTPlayerInstance }) => void;
        onError?: (ev: { data: number }) => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState?: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
  };
}

let ytApiPromise: Promise<YTGlobal> | null = null;

function loadYouTubeIframeApi(): Promise<YTGlobal> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("No window"));
  }
  const win = window as unknown as {
    YT?: YTGlobal;
    onYouTubeIframeAPIReady?: () => void;
  };
  if (win.YT?.Player) {
    return Promise.resolve(win.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<YTGlobal>((resolve, reject) => {
    const prevReady = win.onYouTubeIframeAPIReady;
    const timeout = window.setTimeout(() => {
      reject(new Error("YouTube IFrame API timed out"));
    }, 6000);

    win.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeout);
      prevReady?.();
      if (win.YT?.Player) {
        resolve(win.YT);
      } else {
        reject(new Error("YT.Player unavailable"));
      }
    };

    const existing = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existing) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => {
        window.clearTimeout(timeout);
        reject(new Error("Failed to load YouTube IFrame API"));
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

function formatDurationLabel(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `~${secs}s`;
  return secs === 0 ? `~${mins} min` : `~${mins}m ${secs}s`;
}

function formatTimestamp(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const r = safe % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

function formatClipRange(startSec?: number, endSec?: number): string | null {
  if (startSec === undefined && endSec === undefined) return null;
  if (startSec !== undefined && endSec !== undefined) {
    return `Clip ${formatTimestamp(startSec)} – ${formatTimestamp(endSec)}`;
  }
  if (startSec !== undefined) {
    return `Starts at ${formatTimestamp(startSec)}`;
  }
  return `Ends at ${formatTimestamp(endSec!)}`;
}

export const HumanVideoScene = forwardRef<
  HumanVideoHandle,
  HumanVideoSceneProps
>(function HumanVideoScene(
  {
    intro,
    fallbackVisualPack,
    muted,
    exitLabel,
    activeChapterLabel,
    onSelectChapter,
    onExitIntro,
  },
  ref
) {
  const pack = resolveVisualPack({
    visualPack: intro.visualPack ?? fallbackVisualPack ?? "default",
  });

  const parsed = useMemo(
    () =>
      parseIntroVideoUrl(intro.videoUrl, {
        startSec: intro.startSec,
        endSec: intro.endSec,
        captionsOn: muted,
      }),
    [intro.videoUrl, intro.startSec, intro.endSec, muted]
  );

  const clipStartSec =
    intro.startSec ??
    (parsed.ok && parsed.value.kind === "YOUTUBE"
      ? parsed.value.parsedStartSec ?? 0
      : 0);

  const [playbackRate, setPlaybackRate] = useState<0.85 | 1 | 1.25>(1);
  const [currentTimeSec, setCurrentTimeSec] = useState<number>(clipStartSec);
  const [showEndShield, setShowEndShield] = useState(false);
  const [activeCheckpoint, setActiveCheckpoint] =
    useState<VideoCheckpoint | null>(null);
  const [checkpointChoiceId, setCheckpointChoiceId] = useState<string | null>(
    null
  );
  const [embedFallback, setEmbedFallback] = useState(false);
  const [ytErrorCode, setYtErrorCode] = useState<number | null>(null);
  const [fallbackStartSec, setFallbackStartSec] = useState<number | undefined>(
    intro.startSec
  );
  const [fallbackSeekNonce, setFallbackSeekNonce] = useState(0);

  const ytHostRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const ytReadyRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const currentTimeRef = useRef<number>(clipStartSec);
  const playbackRateRef = useRef<0.85 | 1 | 1.25>(1);
  const triggeredCheckpointIdsRef = useRef<Set<string>>(new Set());
  const activeCheckpointRef = useRef<VideoCheckpoint | null>(null);

  currentTimeRef.current = currentTimeSec;
  playbackRateRef.current = playbackRate;
  activeCheckpointRef.current = activeCheckpoint;

  useImperativeHandle(ref, () => ({
    pauseVideo: () => {
      if (ytPlayerRef.current && ytReadyRef.current) {
        try {
          ytPlayerRef.current.pauseVideo();
        } catch {
          // ignore
        }
      }
      if (videoRef.current && !videoRef.current.paused) {
        videoRef.current.pause();
      }
    },
    getCurrentTimeSec: () => {
      if (ytPlayerRef.current && ytReadyRef.current) {
        try {
          const t = ytPlayerRef.current.getCurrentTime();
          if (Number.isFinite(t)) return Math.floor(t);
        } catch {
          // fallback to tracked ref
        }
      }
      if (videoRef.current && Number.isFinite(videoRef.current.currentTime)) {
        return Math.floor(videoRef.current.currentTime);
      }
      return Math.floor(currentTimeRef.current);
    },
  }));

  const checkProgressSideEffects = (
    t: number,
    pauseFn: () => void
  ) => {
    setCurrentTimeSec(t);
    if (intro.endSec !== undefined && t >= intro.endSec - 0.35) {
      pauseFn();
      setShowEndShield(true);
      return;
    }
    if (activeCheckpointRef.current || !intro.checkpoints?.length) return;
    for (const cp of intro.checkpoints) {
      if (
        !triggeredCheckpointIdsRef.current.has(cp.id) &&
        t >= cp.timeSec &&
        t <= cp.timeSec + 2.5
      ) {
        triggeredCheckpointIdsRef.current.add(cp.id);
        pauseFn();
        setCheckpointChoiceId(null);
        setActiveCheckpoint(cp);
        break;
      }
    }
  };

  // Initialize YT.Player safely inside isolated wrapper div
  useEffect(() => {
    if (!parsed.ok || parsed.value.kind !== "YOUTUBE") return;
    const ytVideoId = parsed.value.videoId;
    let cancelled = false;
    let pollTimer: number | null = null;

    triggeredCheckpointIdsRef.current.clear();
    setActiveCheckpoint(null);
    setCheckpointChoiceId(null);
    setShowEndShield(false);
    setYtErrorCode(null);
    setEmbedFallback(false);
    setCurrentTimeSec(clipStartSec);

    loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !ytHostRef.current) return;

        ytHostRef.current.innerHTML = "";
        const mountNode = document.createElement("div");
        mountNode.className = "h-full w-full";
        ytHostRef.current.appendChild(mountNode);

        const playerVars: Record<string, string | number> = {
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          enablejsapi: 1,
        };
        if (clipStartSec > 0) playerVars.start = clipStartSec;
        if (intro.endSec !== undefined && intro.endSec > 0) {
          playerVars.end = intro.endSec;
        }
        if (muted) playerVars.cc_load_policy = 1;

        const player = new YT.Player(mountNode, {
          videoId: ytVideoId,
          host: "https://www.youtube-nocookie.com",
          playerVars,
          events: {
            onReady: (ev) => {
              if (cancelled) return;
              ytReadyRef.current = true;
              try {
                ev.target.setPlaybackRate(playbackRateRef.current);
              } catch {
                // ignore
              }
            },
            onStateChange: (ev) => {
              if (cancelled) return;
              const endedState = YT.PlayerState?.ENDED ?? 0;
              const playingState = YT.PlayerState?.PLAYING ?? 1;

              if (ev.data === endedState) {
                setShowEndShield(true);
              } else if (ev.data === playingState) {
                setShowEndShield(false);
              }
            },
            onError: (ev) => {
              if (cancelled) return;
              setYtErrorCode(ev.data);
            },
          },
        });

        ytPlayerRef.current = player;

        pollTimer = window.setInterval(() => {
          if (cancelled || !ytReadyRef.current || !ytPlayerRef.current) return;
          try {
            const t = ytPlayerRef.current.getCurrentTime();
            if (!Number.isFinite(t)) return;
            checkProgressSideEffects(t, () => ytPlayerRef.current?.pauseVideo());
          } catch {
            // ignore transient polling error
          }
        }, 250);
      })
      .catch(() => {
        if (!cancelled) setEmbedFallback(true);
      });

    return () => {
      cancelled = true;
      ytReadyRef.current = false;
      if (pollTimer !== null) window.clearInterval(pollTimer);
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // ignore
        }
        ytPlayerRef.current = null;
      }
      if (ytHostRef.current) {
        ytHostRef.current.innerHTML = "";
      }
    };
  }, [
    parsed.ok ? (parsed.value.kind === "YOUTUBE" ? parsed.value.videoId : "") : "",
    clipStartSec,
    intro.endSec,
    muted,
  ]);

  const handleSpeedChange = (rate: 0.85 | 1 | 1.25) => {
    setPlaybackRate(rate);
    playbackRateRef.current = rate;
    if (ytPlayerRef.current && ytReadyRef.current) {
      try {
        ytPlayerRef.current.setPlaybackRate(rate);
      } catch {
        // ignore
      }
    }
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
  };

  const handleRewind10s = () => {
    setShowEndShield(false);
    const targetSec = Math.max(clipStartSec, Math.floor(currentTimeRef.current - 10));
    if (ytPlayerRef.current && ytReadyRef.current) {
      ytPlayerRef.current.seekTo(targetSec, true);
      ytPlayerRef.current.playVideo();
      setCurrentTimeSec(targetSec);
      return;
    }
    if (videoRef.current) {
      videoRef.current.currentTime = targetSec;
      void videoRef.current.play();
      setCurrentTimeSec(targetSec);
      return;
    }
    setFallbackStartSec(targetSec);
    setFallbackSeekNonce((n) => n + 1);
  };

  const handleReplayClip = () => {
    triggeredCheckpointIdsRef.current.clear();
    setActiveCheckpoint(null);
    setCheckpointChoiceId(null);
    setShowEndShield(false);
    setCurrentTimeSec(clipStartSec);
    if (ytPlayerRef.current && ytReadyRef.current) {
      ytPlayerRef.current.seekTo(clipStartSec, true);
      ytPlayerRef.current.playVideo();
      return;
    }
    if (videoRef.current) {
      videoRef.current.currentTime = clipStartSec;
      void videoRef.current.play();
      return;
    }
    setFallbackStartSec(clipStartSec);
    setFallbackSeekNonce((n) => n + 1);
  };

  const handleResumeAfterCheckpoint = () => {
    setActiveCheckpoint(null);
    setCheckpointChoiceId(null);
    if (ytPlayerRef.current && ytReadyRef.current) {
      ytPlayerRef.current.playVideo();
    } else if (videoRef.current) {
      void videoRef.current.play();
    }
  };

  const handleChapterClick = (ch: VideoChapter) => {
    setActiveCheckpoint(null);
    setCheckpointChoiceId(null);
    setShowEndShield(false);
    setCurrentTimeSec(ch.timeSec);
    onSelectChapter?.(ch);

    if (ytPlayerRef.current && ytReadyRef.current) {
      ytPlayerRef.current.seekTo(ch.timeSec, true);
      ytPlayerRef.current.playVideo();
      return;
    }
    if (videoRef.current) {
      videoRef.current.currentTime = ch.timeSec;
      void videoRef.current.play();
      return;
    }
    setFallbackStartSec(ch.timeSec);
    setFallbackSeekNonce((n) => n + 1);
  };

  // Auto-resolve nearest active chapter from currentTimeSec when playing
  const autoResolvedChapterLabel = useMemo(() => {
    if (!intro.chapters || intro.chapters.length === 0) return activeChapterLabel;
    let best: VideoChapter | undefined;
    for (const ch of intro.chapters) {
      if (ch.timeSec <= currentTimeSec + 0.5) {
        if (!best || ch.timeSec >= best.timeSec) best = ch;
      }
    }
    return best?.label ?? activeChapterLabel;
  }, [intro.chapters, currentTimeSec, activeChapterLabel]);

  const fallbackParsed = useMemo(
    () =>
      parseIntroVideoUrl(intro.videoUrl, {
        startSec: fallbackStartSec ?? intro.startSec,
        endSec: intro.endSec,
        captionsOn: muted,
        autoplay: fallbackSeekNonce > 0,
      }),
    [intro.videoUrl, intro.startSec, intro.endSec, muted, fallbackStartSec, fallbackSeekNonce]
  );

  const clipLabel = formatClipRange(intro.startSec, intro.endSec);
  const speedOptions: (0.85 | 1 | 1.25)[] = [0.85, 1, 1.25];

  const renderCheckpointOverlay = () => {
    if (!activeCheckpoint) return null;
    const chosenOpt = activeCheckpoint.options.find(
      (o) => o.id === checkpointChoiceId
    );
    return (
      <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/92 p-4 sm:p-6 text-white backdrop-blur-sm overflow-y-auto">
        <div className="w-full max-w-lg space-y-3 rounded-2xl border border-indigo-400/40 bg-slate-900/95 p-4 sm:p-5 shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
              Pause &amp; Predict · {formatTimestamp(activeCheckpoint.timeSec)}
            </span>
            {!chosenOpt && (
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
              const showResult = Boolean(chosenOpt);
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={showResult}
                  onClick={() => setCheckpointChoiceId(opt.id)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-black transition-all ${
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

          {chosenOpt && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span
                className={`text-xs font-black ${
                  chosenOpt.isCorrect ? "text-emerald-300" : "text-amber-300"
                }`}
              >
                {chosenOpt.isCorrect
                  ? "Nice prediction! Watch how it plays out."
                  : "Good guess — watch what happens next!"}
              </span>
              <button
                type="button"
                onClick={handleResumeAfterCheckpoint}
                className="tactile-btn-emerald rounded-xl px-4 py-1.5 text-xs font-black text-white cursor-pointer"
              >
                Continue Video ▶
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full max-w-5xl space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-100 text-xl font-black text-rose-700 tactile-card">
            <Film className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-white">
                Stage 0 · Video Lesson
              </span>
              <span className="flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                <Clock className="h-3 w-3" />
                {formatDurationLabel(intro.estimatedSeconds)}
              </span>
              {clipLabel && (
                <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800">
                  {clipLabel}
                </span>
              )}
            </div>
            <h2 className="mt-0.5 text-lg md:text-xl font-black tracking-tight text-slate-800">
              {intro.title}
            </h2>
          </div>
        </div>
      </div>

      {/* Main Video Theater Card */}
      <div className={`p-4 md:p-6 space-y-4 tactile-card ${pack.boardContainerClass}`}>
        {!parsed.ok ? (
          <div className="rounded-2xl border-2 border-rose-300 bg-rose-50 p-6 text-center text-sm font-bold text-rose-900">
            Unable to load video: {parsed.error}
          </div>
        ) : parsed.value.kind === "YOUTUBE" ? (
          <div className="space-y-3">
            <div className="relative mx-auto w-full max-w-3xl aspect-video overflow-hidden rounded-2xl border-2 border-slate-900/20 bg-black shadow-lg">
              {embedFallback && fallbackParsed.ok && fallbackParsed.value.kind === "YOUTUBE" ? (
                <iframe
                  key={`${fallbackParsed.value.embedUrl}-${fallbackSeekNonce}`}
                  src={fallbackParsed.value.embedUrl}
                  title={intro.title}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              ) : (
                <div ref={ytHostRef} className="h-full w-full" />
              )}

              {/* Pause & Predict Mid-Video Checkpoint Overlay */}
              {renderCheckpointOverlay()}

              {/* End-Screen Distraction Shield at endSec / ENDED */}
              {showEndShield && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-slate-950/92 p-6 text-center text-white backdrop-blur-sm">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                    <CheckCircle2 className="h-9 w-9" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-xl md:text-2xl font-black tracking-tight">
                      Lesson Complete!
                    </h3>
                    <p className="text-xs md:text-sm font-bold text-slate-300">
                      Ready to try the interactive board?
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleReplayClip}
                      className="flex items-center gap-1.5 rounded-2xl border border-slate-600 bg-slate-800 px-4 py-2.5 text-xs md:text-sm font-black text-slate-100 hover:bg-slate-700 cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Replay Clip
                    </button>
                    <button
                      type="button"
                      onClick={onExitIntro}
                      className="tactile-btn-emerald flex items-center gap-1.5 rounded-2xl px-5 py-2.5 text-xs md:text-sm font-black text-white shadow-lg cursor-pointer"
                    >
                      <span>{exitLabel}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Embed-Disabled Fallback Overlay (YT errors 101 / 150) */}
              {ytErrorCode !== null && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-slate-950/92 p-6 text-center text-white">
                  <AlertCircle className="h-8 w-8 text-amber-400" />
                  <p className="max-w-md text-sm font-bold text-slate-200">
                    This YouTube channel doesn&apos;t allow embedded playback here.
                    You can watch the clip directly on YouTube and come right back!
                  </p>
                  <a
                    href={parsed.value.watchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tactile-btn-primary inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-black text-white"
                  >
                    <span>Open clip on YouTube</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}
            </div>

            {/* Kid-Sized Transport Bar + Discrete Fallback Link */}
            <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleRewind10s}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-300/80 bg-white px-3 py-1.5 text-xs font-black text-slate-800 hover:bg-slate-50 cursor-pointer shadow-sm"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-indigo-600" />
                  <span>10s</span>
                </button>

                <div className="flex items-center rounded-xl border border-slate-300/80 bg-white/95 p-0.5 text-[11px] font-black text-slate-600 shadow-sm">
                  <Gauge className="mx-1.5 h-3.5 w-3.5 text-indigo-500" />
                  {speedOptions.map((rate) => {
                    const active = playbackRate === rate;
                    return (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => handleSpeedChange(rate)}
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
              </div>

              <a
                href={parsed.value.watchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-1 text-[11px] font-bold underline-offset-2 hover:underline ${pack.subtextClass}`}
              >
                <span>Trouble playing?</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="relative mx-auto w-full max-w-3xl aspect-video overflow-hidden rounded-2xl border-2 border-slate-900/20 bg-black shadow-lg">
              <video
                ref={videoRef}
                src={parsed.value.srcUrl}
                controls
                playsInline
                onTimeUpdate={(e) => {
                  const vid = e.currentTarget;
                  checkProgressSideEffects(vid.currentTime, () => vid.pause());
                }}
                onEnded={() => setShowEndShield(true)}
                className="h-full w-full"
              />
              {renderCheckpointOverlay()}
              {showEndShield && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-slate-950/90 p-6 text-center text-white">
                  <CheckCircle2 className="h-10 w-10 text-emerald-400" />
                  <h3 className="text-xl font-black">Lesson Complete!</h3>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={handleReplayClip}
                      className="rounded-2xl border border-slate-600 bg-slate-800 px-4 py-2 text-xs font-black text-white cursor-pointer"
                    >
                      Replay Clip
                    </button>
                    <button
                      type="button"
                      onClick={onExitIntro}
                      className="tactile-btn-emerald rounded-2xl px-5 py-2 text-xs font-black text-white cursor-pointer"
                    >
                      {exitLabel}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRewind10s}
                className="flex items-center gap-1.5 rounded-xl border border-slate-300/80 bg-white px-3 py-1.5 text-xs font-black text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5 text-indigo-600" />
                <span>10s</span>
              </button>
              <div className="flex items-center rounded-xl border border-slate-300/80 bg-white/95 p-0.5 text-[11px] font-black text-slate-600">
                <Gauge className="mx-1.5 h-3.5 w-3.5 text-indigo-500" />
                {speedOptions.map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => handleSpeedChange(rate)}
                    className={`rounded-lg px-2 py-1 cursor-pointer ${
                      playbackRate === rate
                        ? "bg-indigo-600 text-white"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {rate === 1 ? "1x" : `${rate}x`}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Optional Chapter Jump Pills (auto-strips duplicate leading M:SS prefixes) */}
        {intro.chapters && intro.chapters.length > 0 && (
          <div className="mx-auto max-w-3xl space-y-2">
            <div className={`flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider ${pack.subtextClass}`}>
              <Bookmark className="h-3.5 w-3.5" />
              <span>Jump to Chapter</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {intro.chapters.map((ch, idx) => {
                const isSelected = autoResolvedChapterLabel === ch.label;
                return (
                  <button
                    key={`${ch.timeSec}-${idx}`}
                    type="button"
                    onClick={() => handleChapterClick(ch)}
                    className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-black transition-all cursor-pointer ${
                      isSelected
                        ? "border-indigo-400 bg-indigo-600 text-white shadow-sm"
                        : "border-slate-300/80 bg-white text-slate-800 hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-mono ${
                        isSelected
                          ? "bg-indigo-500 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {formatTimestamp(ch.timeSec)}
                    </span>
                    <span>{cleanChapterLabel(ch.label)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Optional Key Takeaways for Read-Along / Quick Review */}
        {intro.keyTakeaways && intro.keyTakeaways.length > 0 && (
          <div className="mx-auto max-w-3xl rounded-2xl border-2 border-slate-200 bg-white/95 p-4 text-slate-900 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Key Takeaways</span>
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs md:text-sm font-bold text-slate-700">
              {intro.keyTakeaways.map((item, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2 border border-slate-200/80"
                >
                  <span className="mt-0.5 text-indigo-500">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
});
