import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { resolveFractionEngineAssets } from "./assets";
import { FRAC_5_01_LESSON } from "./lessons/frac-5-01-equivalence-engine";
import { NB_00_LESSON } from "./lessons/nb-00-number-sense-superpower";
import {
  FFMPEG_BIN,
  generateChimeSfx,
  getMediaToolEnv,
  loadRepoEnvLocal,
  synthesizeBeatAudio,
} from "./tts";
import {
  LessonCompositionProps,
  LessonScriptSpec,
  TimedBeatRenderSpec,
} from "./types";

const execFileAsync = promisify(execFile);

const LESSONS: Record<string, LessonScriptSpec> = {
  [NB_00_LESSON.moduleId]: NB_00_LESSON,
  [FRAC_5_01_LESSON.moduleId]: FRAC_5_01_LESSON,
};

function formatVttTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = Math.floor(safe % 60);
  const ms = Math.round((safe - Math.floor(safe)) * 1000);
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(
    secs
  ).padStart(2, "0")}.${String(ms).padStart(3, "0")}`;
}

function buildWebVtt(beats: TimedBeatRenderSpec[]): string {
  const lines = ["WEBVTT", ""];
  for (const beat of beats) {
    lines.push(
      `${formatVttTime(beat.startSec)} --> ${formatVttTime(beat.endSec)}`
    );
    lines.push(beat.narration);
    lines.push("");
  }
  return lines.join("\n");
}

async function main() {
  const args = process.argv.slice(2);
  const forceTts = args.includes("--force-tts");
  const lessonFlagIdx = args.indexOf("--lesson");
  const lessonId =
    lessonFlagIdx !== -1 && args[lessonFlagIdx + 1]
      ? args[lessonFlagIdx + 1]
      : NB_00_LESSON.moduleId;

  const lesson = LESSONS[lessonId];
  if (!lesson) {
    throw new Error(
      `Unknown lesson "${lessonId}". Available: ${Object.keys(LESSONS).join(", ")}`
    );
  }

  const pipelineDir = path.resolve(import.meta.dirname, "..");
  const repoRoot = path.resolve(pipelineDir, "../..");
  const compositorDir = path.dirname(FFMPEG_BIN);
  if (compositorDir && compositorDir !== ".") {
    process.env.DYLD_LIBRARY_PATH = process.env.DYLD_LIBRARY_PATH
      ? `${compositorDir}:${process.env.DYLD_LIBRARY_PATH}`
      : compositorDir;
  }
  const publicBuildDir = path.join(pipelineDir, "public");
  const audioSubdir = path.join("build", lesson.moduleId);
  const audioDiskDir = path.join(publicBuildDir, audioSubdir);
  const outMediaDir = path.join(
    repoRoot,
    "public",
    "content",
    "media",
    lesson.moduleId
  );
  fs.mkdirSync(audioDiskDir, { recursive: true });
  fs.mkdirSync(outMediaDir, { recursive: true });

  const env = loadRepoEnvLocal(repoRoot);
  const fps = 30;

  console.log(`\n🎬 Building Stage 0 THEATER_BUNDLE for "${lesson.moduleId}"...`);
  const chimeRel = path.join("build", "chime.wav").replace(/\\/g, "/");
  await generateChimeSfx(path.join(publicBuildDir, chimeRel));

  const timedBeats: TimedBeatRenderSpec[] = [];
  let cursorFrames = 0;

  for (let i = 0; i < lesson.beats.length; i += 1) {
    const beat = lesson.beats[i];
    const baseName = `beat-${String(i + 1).padStart(2, "0")}-${beat.id}`;
    const audioResult = await synthesizeBeatAudio({
      text: beat.narration,
      outPathBase: path.join(audioDiskDir, baseName),
      env,
      forceTts,
    });

    const holdAfterSec = beat.holdAfterSec ?? 1.2;
    const totalBeatSec = audioResult.durationSec + holdAfterSec;
    const durationInFrames = Math.max(45, Math.ceil(totalBeatSec * fps));
    const startFrame = cursorFrames;
    const startSec = Number((startFrame / fps).toFixed(3));
    const endSec = Number(((startFrame + durationInFrames) / fps).toFixed(3));

    const audioFileName = path.basename(audioResult.filePath);
    const audioStaticPath = path
      .join(audioSubdir, audioFileName)
      .replace(/\\/g, "/");

    console.log(
      `  • Beat ${i + 1}/${lesson.beats.length} [${beat.id}] (${audioResult.engine}): audio=${audioResult.durationSec.toFixed(2)}s + hold=${holdAfterSec.toFixed(1)}s => ${startSec.toFixed(2)}s–${endSec.toFixed(2)}s`
    );

    timedBeats.push({
      ...beat,
      audioStaticPath,
      startSec,
      endSec,
      startFrame,
      durationInFrames,
      audioDurationSec: audioResult.durationSec,
    });

    cursorFrames += durationInFrames;
  }

  const totalDurationSec = Number((cursorFrames / fps).toFixed(3));
  const beatById = new Map(timedBeats.map((b) => [b.id, b]));

  const manifestCheckpoints = lesson.checkpoints.map((cp) => {
    const targetBeat = beatById.get(cp.afterBeatId);
    if (!targetBeat) {
      throw new Error(
        `Checkpoint "${cp.id}" references unknown afterBeatId "${cp.afterBeatId}".`
      );
    }
    const timeSec = Number(
      Math.max(
        targetBeat.startSec + 0.5,
        Math.min(
          totalDurationSec - 0.5,
          targetBeat.endSec - (cp.offsetFromBeatEndSec ?? 0.4)
        )
      ).toFixed(2)
    );
    return {
      id: cp.id,
      timeSec,
      question: cp.question,
      options: cp.options,
    };
  });

  const resolvedAssetSlots =
    lesson.sharedAssetFolder === "fraction-engine"
      ? resolveFractionEngineAssets(pipelineDir, lesson.assetSlots)
      : lesson.assetSlots;

  const inputProps: LessonCompositionProps = {
    moduleId: lesson.moduleId,
    title: lesson.title,
    fps,
    width: 1280,
    height: 720,
    hideCoachBadge: Boolean(lesson.hideCoachBadge),
    assetSlots: resolvedAssetSlots,
    chimeStaticPath: chimeRel,
    beats: timedBeats,
  };

  console.log(`\n📦 Bundling Remotion composition (${totalDurationSec}s @ ${fps}fps)...`);
  const serveUrl = await bundle({
    entryPoint: path.join(pipelineDir, "src/remotion/index.ts"),
    publicDir: publicBuildDir,
  });

  const composition = await selectComposition({
    serveUrl,
    id: "WonderMathLesson",
    inputProps,
  });

  const rawMp4Path = path.join(outMediaDir, "lesson.raw.mp4");
  const finalMp4Path = path.join(outMediaDir, "lesson.mp4");

  console.log(`🎥 Rendering H.264 MP4 to ${finalMp4Path}...`);
  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    pixelFormat: "yuv420p",
    crf: 23,
    outputLocation: rawMp4Path,
    inputProps,
  });

  // Optimize MP4 with +faststart for instant iPad Safari streaming & Range seeking
  await execFileAsync(
    FFMPEG_BIN,
    [
      "-y",
      "-i",
      rawMp4Path,
      "-c",
      "copy",
      "-movflags",
      "+faststart",
      finalMp4Path,
    ],
    { env: getMediaToolEnv(path.dirname(FFMPEG_BIN)) }
  );
  fs.unlinkSync(rawMp4Path);

  const manifest = {
    schemaVersion: "1.0" as const,
    moduleId: lesson.moduleId,
    title: lesson.title,
    mediaSrc: `/content/media/${lesson.moduleId}/lesson.mp4`,
    captionsVttUrl: `/content/media/${lesson.moduleId}/captions.vtt`,
    durationSec: totalDurationSec,
    beats: timedBeats.map((b) => ({
      id: b.id,
      startSec: b.startSec,
      endSec: b.endSec,
      headline: b.headline,
      narration: b.narration,
      visualSummary: b.visualSummary,
    })),
    checkpoints: manifestCheckpoints,
  };

  const manifestPath = path.join(outMediaDir, "manifest.json");
  const vttPath = path.join(outMediaDir, "captions.vtt");
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  fs.writeFileSync(vttPath, buildWebVtt(timedBeats), "utf8");

  const mp4SizeMb = (fs.statSync(finalMp4Path).size / (1024 * 1024)).toFixed(2);
  console.log(
    `\n✅ Bundle ready in public/content/media/${lesson.moduleId}/:\n   - lesson.mp4 (${mp4SizeMb} MB, ${totalDurationSec}s)\n   - manifest.json (${timedBeats.length} beats, ${manifestCheckpoints.length} checkpoints)\n   - captions.vtt`
  );
}

main().catch((err) => {
  console.error("❌ Failed to build theater bundle:", err);
  process.exit(1);
});
