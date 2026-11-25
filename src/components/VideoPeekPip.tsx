"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { HumanVideoIntro } from "@/lib/cartridge/schema";
import { parseIntroVideoUrl } from "@/lib/cartridge/videoUrl";
import { Film, X } from "lucide-react";

export interface VideoPeekPipProps {
  intro: HumanVideoIntro;
  peekSec: number;
  muted: boolean;
  onClose: () => void;
}

function formatTimestamp(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const r = safe % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

export function VideoPeekPip({
  intro,
  peekSec,
  muted,
  onClose,
}: VideoPeekPipProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const peekEndSec = useMemo(() => {
    const windowEnd = peekSec + 25;
    return intro.endSec !== undefined
      ? Math.min(windowEnd, intro.endSec)
      : windowEnd;
  }, [peekSec, intro.endSec]);

  const parsed = useMemo(
    () =>
      parseIntroVideoUrl(intro.videoUrl, {
        startSec: peekSec,
        endSec: peekEndSec,
        captionsOn: muted,
        autoplay: true,
      }),
    [intro.videoUrl, peekSec, peekEndSec, muted]
  );

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    const handleMeta = () => {
      vid.currentTime = peekSec;
      void vid.play().catch(() => {});
    };
    vid.addEventListener("loadedmetadata", handleMeta);
    return () => vid.removeEventListener("loadedmetadata", handleMeta);
  }, [peekSec]);

  return (
    <div className="fixed bottom-28 right-4 z-40 w-[320px] sm:w-[390px] rounded-3xl border-2 border-indigo-400 bg-slate-950 p-3 text-white shadow-2xl">
      <div className="mb-2 flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 text-xs font-black">
          <Film className="h-4 w-4 text-rose-400" />
          <span>Video Peek · {formatTimestamp(peekSec)}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Video Peek"
          className="flex items-center gap-1 rounded-xl bg-slate-800 px-2 py-1 text-[11px] font-black text-slate-200 hover:bg-slate-700 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
          <span>Close</span>
        </button>
      </div>

      {!parsed.ok ? (
        <div className="rounded-2xl bg-rose-950/80 p-4 text-xs font-bold text-rose-200">
          Unable to load video peek: {parsed.error}
        </div>
      ) : parsed.value.kind === "YOUTUBE" ? (
        <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black">
          <iframe
            key={`${parsed.value.embedUrl}`}
            src={parsed.value.embedUrl}
            title={`Video Peek: ${intro.title}`}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      ) : (
        <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black">
          <video
            ref={videoRef}
            src={parsed.value.srcUrl}
            controls
            playsInline
            onTimeUpdate={(e) => {
              if (e.currentTarget.currentTime >= peekEndSec) {
                e.currentTarget.pause();
              }
            }}
            className="h-full w-full"
          />
        </div>
      )}
    </div>
  );
}
