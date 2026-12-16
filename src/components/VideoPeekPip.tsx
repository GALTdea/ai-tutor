"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { HumanVideoIntro, TheaterBundleIntro } from "@/lib/cartridge/schema";
import { loadTheaterManifest } from "@/lib/cartridge/theaterManifest";
import { parseIntroVideoUrl } from "@/lib/cartridge/videoUrl";
import { Film, X } from "lucide-react";

export interface VideoPeekPipProps {
  intro: HumanVideoIntro | TheaterBundleIntro;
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
  const [bundleMediaSrc, setBundleMediaSrc] = useState<string | null>(null);
  const [bundleDurationSec, setBundleDurationSec] = useState<number | undefined>(
    undefined
  );
  const [bundleError, setBundleError] = useState<string | null>(null);

  useEffect(() => {
    if (intro.type !== "THEATER_BUNDLE") {
      setBundleMediaSrc(null);
      setBundleDurationSec(undefined);
      setBundleError(null);
      return;
    }
    let cancelled = false;
    setBundleError(null);
    loadTheaterManifest(intro.manifestUrl)
      .then((manifest) => {
        if (cancelled) return;
        setBundleMediaSrc(manifest.mediaSrc);
        setBundleDurationSec(manifest.durationSec);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setBundleError(
          err instanceof Error ? err.message : "Unable to load media peek."
        );
      });
    return () => {
      cancelled = true;
    };
  }, [intro]);

  const peekEndSec = useMemo(() => {
    const windowEnd = peekSec + 25;
    if (intro.type === "HUMAN_VIDEO" && intro.endSec !== undefined) {
      return Math.min(windowEnd, intro.endSec);
    }
    if (intro.type === "THEATER_BUNDLE" && bundleDurationSec !== undefined) {
      return Math.min(windowEnd, bundleDurationSec);
    }
    return windowEnd;
  }, [peekSec, intro, bundleDurationSec]);

  const parsed = useMemo(() => {
    if (intro.type === "THEATER_BUNDLE") {
      return null;
    }
    return parseIntroVideoUrl(intro.videoUrl, {
      startSec: peekSec,
      endSec: peekEndSec,
      captionsOn: muted,
      autoplay: true,
    });
  }, [intro, peekSec, peekEndSec, muted]);

  const directSrc =
    intro.type === "THEATER_BUNDLE"
      ? bundleMediaSrc
      : parsed?.ok && parsed.value.kind === "DIRECT_VIDEO"
        ? parsed.value.srcUrl
        : null;

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !directSrc) return;
    const seekAndPlay = () => {
      vid.currentTime = peekSec;
      vid.muted = muted;
      void vid.play().catch(() => {});
    };
    if (vid.readyState >= 1) {
      seekAndPlay();
    } else {
      vid.addEventListener("loadedmetadata", seekAndPlay, { once: true });
      return () => vid.removeEventListener("loadedmetadata", seekAndPlay);
    }
  }, [peekSec, directSrc, muted]);

  return (
    <div className="fixed top-20 right-4 lg:top-auto lg:bottom-28 z-40 w-[min(320px,calc(100vw-2rem))] sm:w-[360px] lg:w-[390px] rounded-3xl border-2 border-indigo-400 bg-slate-950 p-3 text-white shadow-2xl">
      <div className="mb-2 flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 text-xs font-black">
          <Film className="h-4 w-4 text-rose-400" />
          <span>Video Peek · {formatTimestamp(peekSec)}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Video Peek"
          className="flex min-h-[36px] items-center gap-1 rounded-xl bg-slate-800 px-2.5 py-1 text-[11px] font-black text-slate-200 hover:bg-slate-700 cursor-pointer touch-manipulation"
        >
          <X className="h-3.5 w-3.5" />
          <span>Close</span>
        </button>
      </div>

      {intro.type === "THEATER_BUNDLE" ? (
        bundleError ? (
          <div className="rounded-2xl bg-rose-950/80 p-4 text-xs font-bold text-rose-200">
            Unable to load video peek: {bundleError}
          </div>
        ) : !directSrc ? (
          <div className="flex aspect-video w-full items-center justify-center rounded-2xl bg-slate-900 text-xs font-bold text-slate-300">
            Loading peek…
          </div>
        ) : (
          <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black">
            <video
              ref={videoRef}
              src={directSrc}
              controls
              playsInline
              muted={muted}
              onTimeUpdate={(e) => {
                if (e.currentTarget.currentTime >= peekEndSec) {
                  e.currentTarget.pause();
                }
              }}
              className="h-full w-full"
            />
          </div>
        )
      ) : !parsed || !parsed.ok ? (
        <div className="rounded-2xl bg-rose-950/80 p-4 text-xs font-bold text-rose-200">
          Unable to load video peek: {parsed ? parsed.error : "Invalid video."}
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
            muted={muted}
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
