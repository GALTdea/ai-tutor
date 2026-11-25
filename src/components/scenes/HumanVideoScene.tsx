"use client";

import React, { useRef, useState } from "react";
import {
  HumanVideoIntro,
  VideoChapter,
  VisualPack,
} from "@/lib/cartridge/schema";
import { parseIntroVideoUrl } from "@/lib/cartridge/videoUrl";
import { resolveVisualPack } from "@/components/visualPacks";
import { Bookmark, Clock, ExternalLink, Film, Sparkles } from "lucide-react";

export interface HumanVideoSceneProps {
  intro: HumanVideoIntro;
  fallbackVisualPack?: VisualPack;
  muted: boolean;
  activeChapterLabel?: string;
  onSelectChapter?: (chapter: VideoChapter) => void;
}

function formatDurationLabel(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `~${secs}s`;
  return secs === 0 ? `~${mins} min` : `~${mins}m ${secs}s`;
}

function formatTimestamp(sec: number): string {
  const m = Math.floor(sec / 60);
  const r = sec % 60;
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

export function HumanVideoScene({
  intro,
  fallbackVisualPack,
  muted,
  activeChapterLabel,
  onSelectChapter,
}: HumanVideoSceneProps) {
  const [chapterStartSec, setChapterStartSec] = useState<number | undefined>(
    undefined
  );
  const [seekNonce, setSeekNonce] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const pack = resolveVisualPack({
    visualPack: intro.visualPack ?? fallbackVisualPack ?? "default",
  });
  const effectiveStart = chapterStartSec ?? intro.startSec;
  const parsed = parseIntroVideoUrl(intro.videoUrl, {
    startSec: effectiveStart,
    endSec: intro.endSec,
    captionsOn: muted,
    autoplay: seekNonce > 0,
  });

  const clipLabel = formatClipRange(intro.startSec, intro.endSec);

  const handleChapterClick = (ch: VideoChapter) => {
    onSelectChapter?.(ch);
    if (parsed.ok && parsed.value.kind === "DIRECT_VIDEO" && videoRef.current) {
      videoRef.current.currentTime = ch.timeSec;
      void videoRef.current.play();
      return;
    }
    setChapterStartSec(ch.timeSec);
    setSeekNonce((n) => n + 1);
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
          <div className="space-y-2.5">
            <div className="relative mx-auto w-full max-w-3xl aspect-video overflow-hidden rounded-2xl border-2 border-slate-900/20 bg-black shadow-lg">
              <iframe
                key={`${parsed.value.embedUrl}-${seekNonce}`}
                src={parsed.value.embedUrl}
                title={intro.title}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>

            <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 text-xs font-bold">
              <span className={pack.subtextClass}>
                {muted
                  ? "Voice Silenced active — closed captions requested. Type below anytime to ask Coach Mia!"
                  : "Tip: Pause the video before tapping the mic (or type below) to ask Coach Mia a question!"}
              </span>
              <a
                href={parsed.value.watchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-300/70 bg-white px-2.5 py-1 text-[11px] font-black text-slate-700 hover:bg-slate-50"
              >
                <span>Open clip on YouTube</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="mx-auto w-full max-w-3xl aspect-video overflow-hidden rounded-2xl border-2 border-slate-900/20 bg-black shadow-lg">
              <video
                ref={videoRef}
                src={parsed.value.srcUrl}
                controls
                playsInline
                className="h-full w-full"
              />
            </div>
            <p className={`mx-auto max-w-3xl text-xs font-bold ${pack.subtextClass}`}>
              Tip: Pause the video anytime to ask Coach Mia a question below!
            </p>
          </div>
        )}

        {/* Optional Chapter Jump Pills */}
        {intro.chapters && intro.chapters.length > 0 && (
          <div className="mx-auto max-w-3xl space-y-2">
            <div className={`flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider ${pack.subtextClass}`}>
              <Bookmark className="h-3.5 w-3.5" />
              <span>Jump to Chapter</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {intro.chapters.map((ch, idx) => {
                const isSelected = activeChapterLabel === ch.label;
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
                    <span>{ch.label}</span>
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
}
