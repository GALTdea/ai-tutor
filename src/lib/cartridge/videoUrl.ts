export type ParsedIntroVideo =
  | {
      kind: "YOUTUBE";
      videoId: string;
      embedUrl: string;
      watchUrl: string;
      parsedStartSec?: number;
    }
  | {
      kind: "DIRECT_VIDEO";
      srcUrl: string;
    };

const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
  "www.youtu.be",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
]);

/**
 * Parses YouTube time parameters like "90", "90s", "1m30s", or "1h2m3s" into seconds.
 */
export function parseYouTubeTimeParam(raw: string | null): number | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim().toLowerCase();
  if (/^\d+$/.test(trimmed)) {
    const secs = Number(trimmed);
    return Number.isFinite(secs) && secs >= 0 ? secs : undefined;
  }
  const match = trimmed.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  if (!match || (!match[1] && !match[2] && !match[3])) return undefined;
  const hours = Number(match[1] || 0);
  const mins = Number(match[2] || 0);
  const secs = Number(match[3] || 0);
  return hours * 3600 + mins * 60 + secs;
}

/**
 * Validates and normalizes a cartridge intro video URL.
 * Allows YouTube URLs (normalized to youtube-nocookie embed) and HTTPS/local MP4/WebM files.
 */
export function parseIntroVideoUrl(
  rawUrl: string,
  options?: {
    startSec?: number;
    endSec?: number;
    captionsOn?: boolean;
    autoplay?: boolean;
  }
):
  | { ok: true; value: ParsedIntroVideo }
  | { ok: false; error: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { ok: false, error: "videoUrl cannot be empty." };
  }

  // Allow safe workspace-relative MP4/WebM assets (e.g. "/videos/lesson.mp4")
  if (trimmed.startsWith("/")) {
    const cleanPath = trimmed.split(/[?#]/)[0].toLowerCase();
    if (cleanPath.endsWith(".mp4") || cleanPath.endsWith(".webm")) {
      return { ok: true, value: { kind: "DIRECT_VIDEO", srcUrl: trimmed } };
    }
    return {
      ok: false,
      error: "Relative videoUrl paths must end in .mp4 or .webm.",
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      ok: false,
      error: "videoUrl must be a valid YouTube URL or HTTPS .mp4/.webm URL.",
    };
  }

  const isLocalHttp =
    parsed.protocol === "http:" &&
    (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1");
  if (parsed.protocol !== "https:" && !isLocalHttp) {
    return {
      ok: false,
      error: "videoUrl must use https:// (or a YouTube link).",
    };
  }

  const host = parsed.hostname.toLowerCase();
  if (YOUTUBE_HOSTS.has(host)) {
    let videoId: string | null = null;
    const segments = parsed.pathname.split("/").filter(Boolean);

    if (host === "youtu.be" || host === "www.youtu.be") {
      videoId = segments[0] ?? null;
    } else if (parsed.pathname === "/watch") {
      videoId = parsed.searchParams.get("v");
    } else if (
      segments[0] === "embed" ||
      segments[0] === "shorts" ||
      segments[0] === "live"
    ) {
      videoId = segments[1] ?? null;
    }

    if (!videoId || !YOUTUBE_ID_REGEX.test(videoId)) {
      return {
        ok: false,
        error:
          "Could not extract a valid 11-character YouTube video ID from videoUrl.",
      };
    }

    const parsedStartSec =
      parseYouTubeTimeParam(parsed.searchParams.get("t")) ??
      parseYouTubeTimeParam(parsed.searchParams.get("start"));
    const effectiveStart = options?.startSec ?? parsedStartSec;

    const embedParams = new URLSearchParams({
      rel: "0",
      modestbranding: "1",
      playsinline: "1",
    });
    if (effectiveStart !== undefined && effectiveStart > 0) {
      embedParams.set("start", String(effectiveStart));
    }
    if (options?.endSec !== undefined && options.endSec > 0) {
      embedParams.set("end", String(options.endSec));
    }
    if (options?.captionsOn) {
      embedParams.set("cc_load_policy", "1");
    }
    if (options?.autoplay) {
      embedParams.set("autoplay", "1");
    }

    const watchUrl =
      effectiveStart !== undefined && effectiveStart > 0
        ? `https://www.youtube.com/watch?v=${videoId}&t=${effectiveStart}s`
        : `https://www.youtube.com/watch?v=${videoId}`;

    return {
      ok: true,
      value: {
        kind: "YOUTUBE",
        videoId,
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?${embedParams.toString()}`,
        watchUrl,
        parsedStartSec,
      },
    };
  }

  const lowerPath = parsed.pathname.toLowerCase();
  if (lowerPath.endsWith(".mp4") || lowerPath.endsWith(".webm")) {
    return {
      ok: true,
      value: { kind: "DIRECT_VIDEO", srcUrl: parsed.toString() },
    };
  }

  return {
    ok: false,
    error:
      "videoUrl must be a YouTube link (youtube.com / youtu.be) or a direct .mp4 / .webm URL.",
  };
}

/**
 * Strips redundant leading timestamp prefixes (e.g. "0:00 · ", "1:25 - ")
 * from chapter labels since the UI renders the formatted timestamp badge separately.
 */
export function cleanChapterLabel(label: string): string {
  const stripped = label
    .replace(/^\d{1,2}:\d{2}(?::\d{2})?\s*[·\-–—:]?\s*/, "")
    .trim();
  return stripped || label.trim();
}
