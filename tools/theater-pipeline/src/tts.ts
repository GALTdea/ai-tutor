import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

function resolveRemotionBinary(toolName: "ffmpeg" | "ffprobe"): {
  bin: string;
  libDir?: string;
} {
  const pipelineRoot = path.resolve(import.meta.dirname, "..");
  const platformPkg = `compositor-${process.platform}-${process.arch}`;
  const dir = path.join(pipelineRoot, "node_modules", "@remotion", platformPkg);
  const candidate = path.join(
    dir,
    process.platform === "win32" ? `${toolName}.exe` : toolName
  );
  if (fs.existsSync(candidate)) {
    return { bin: candidate, libDir: dir };
  }
  return { bin: toolName };
}

const FFMPEG_RESOLVED = resolveRemotionBinary("ffmpeg");
const FFPROBE_RESOLVED = resolveRemotionBinary("ffprobe");

export const FFMPEG_BIN = FFMPEG_RESOLVED.bin;
export const FFPROBE_BIN = FFPROBE_RESOLVED.bin;

export function getMediaToolEnv(libDir?: string): NodeJS.ProcessEnv {
  if (!libDir) return process.env;
  const existing = process.env.DYLD_LIBRARY_PATH;
  return {
    ...process.env,
    DYLD_LIBRARY_PATH: existing ? `${libDir}:${existing}` : libDir,
  };
}

export function loadRepoEnvLocal(repoRoot: string): Record<string, string> {
  const envMap: Record<string, string> = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (typeof v === "string") envMap[k] = v;
  }

  const envPath = path.join(repoRoot, ".env.local");
  if (!fs.existsSync(envPath)) return envMap;

  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (key && !envMap[key]) {
      envMap[key] = val;
    }
  }
  return envMap;
}

function pcm16ToWav(pcmBuffer: Buffer, sampleRate = 24000): Buffer {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);
  return Buffer.concat([header, pcmBuffer]);
}

export async function measureAudioDurationSec(filePath: string): Promise<number> {
  const { stdout } = await execFileAsync(
    FFPROBE_BIN,
    [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      filePath,
    ],
    { env: getMediaToolEnv(FFPROBE_RESOLVED.libDir) }
  );
  const parsed = Number.parseFloat(stdout.trim());
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`Could not measure valid duration for ${filePath}: "${stdout}"`);
  }
  return parsed;
}

export async function generateChimeSfx(outWavPath: string): Promise<void> {
  if (fs.existsSync(outWavPath)) return;
  fs.mkdirSync(path.dirname(outWavPath), { recursive: true });
  const sampleRate = 24000;
  const durationSec = 0.36;
  const totalSamples = Math.floor(sampleRate * durationSec);
  const pcm = Buffer.alloc(totalSamples * 2);

  for (let i = 0; i < totalSamples; i += 1) {
    const t = i / sampleRate;
    const freq = t < 0.14 ? 587.33 : 880;
    const localT = t < 0.14 ? t : t - 0.14;
    const env = Math.exp(-localT * 10) * Math.min(1, localT / 0.012);
    const sample = Math.sin(2 * Math.PI * freq * t) * 0.14 * env;
    pcm.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(sample * 32767))), i * 2);
  }

  fs.writeFileSync(outWavPath, pcm16ToWav(pcm, sampleRate));
}

export async function synthesizeBeatAudio(options: {
  text: string;
  outPathBase: string;
  env: Record<string, string>;
}): Promise<{ filePath: string; engine: string; durationSec: number }> {
  const { text, outPathBase, env } = options;
  fs.mkdirSync(path.dirname(outPathBase), { recursive: true });

  const mp3Path = `${outPathBase}.mp3`;
  const wavPath = `${outPathBase}.wav`;

  if (fs.existsSync(mp3Path)) {
    return {
      filePath: mp3Path,
      engine: "cached-mp3",
      durationSec: await measureAudioDurationSec(mp3Path),
    };
  }
  if (fs.existsSync(wavPath)) {
    return {
      filePath: wavPath,
      engine: "cached-wav",
      durationSec: await measureAudioDurationSec(wavPath),
    };
  }

  const openaiKey = env.OPENAI_API_KEY?.trim();
  const geminiKey = env.GEMINI_API_KEY?.trim();

  // 1. OpenAI Expressive TTS
  if (openaiKey) {
    try {
      const res = await fetch("https://api.openai.com/v1/audio/speech", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openaiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-4o-mini-tts",
          voice: "coral",
          input: text,
          instructions:
            "You are Coach Mia, a warm, upbeat, expressive math tutor speaking clearly to a 9-year-old student. Pause naturally between ideas.",
        }),
      });
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        fs.writeFileSync(mp3Path, buf);
        return {
          filePath: mp3Path,
          engine: "openai-gpt-4o-mini-tts",
          durationSec: await measureAudioDurationSec(mp3Path),
        };
      }
    } catch (err) {
      console.warn("OpenAI TTS failed, trying fallback:", err);
    }
  }

  // 2. Gemini Native Audio TTS
  if (geminiKey) {
    try {
      const res = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-lite-tts:generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": geminiKey,
          },
          signal: AbortSignal.timeout(20000),
          body: JSON.stringify({
            contents: [{ parts: [{ text }] }],
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: "Aoede" },
                },
              },
            },
          }),
        }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ inlineData?: { data?: string; mimeType?: string } }> };
          }>;
        };
        const inline = data.candidates?.[0]?.content?.parts?.find(
          (p) => p.inlineData?.data
        )?.inlineData;
        if (inline?.data) {
          const rawBuf = Buffer.from(inline.data, "base64");
          const isWav =
            (inline.mimeType || "").toLowerCase().includes("wav") ||
            (rawBuf.length >= 4 && rawBuf.subarray(0, 4).toString("ascii") === "RIFF");
          const finalWav = isWav ? rawBuf : pcm16ToWav(rawBuf, 24000);
          fs.writeFileSync(wavPath, finalWav);
          return {
            filePath: wavPath,
            engine: "gemini-tts",
            durationSec: await measureAudioDurationSec(wavPath),
          };
        }
      }
    } catch (err) {
      console.warn("Gemini TTS failed, trying local fallback:", err);
    }
  }

  // 3. macOS `say` local TTS fallback (outputs standard PCM16 WAV directly)
  if (process.platform === "darwin") {
    try {
      await execFileAsync("say", [
        "-v",
        "Samantha",
        "-r",
        "172",
        "--file-format=WAVE",
        "--data-format=LEI16@24000",
        "-o",
        wavPath,
        text,
      ]);
      return {
        filePath: wavPath,
        engine: "macos-say-samantha",
        durationSec: await measureAudioDurationSec(wavPath),
      };
    } catch (err) {
      if (fs.existsSync(wavPath)) fs.unlinkSync(wavPath);
      console.warn("macOS say fallback unavailable, generating timed silence:", err);
    }
  }

  // 4. Deterministic silent WAV fallback
  const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
  const estSec = Math.max(4.5, Math.round(wordCount * 0.42 * 10) / 10);
  const sampleRate = 24000;
  const silentPcm = Buffer.alloc(Math.floor(estSec * sampleRate) * 2);
  fs.writeFileSync(wavPath, pcm16ToWav(silentPcm, sampleRate));
  return {
    filePath: wavPath,
    engine: "silent-fallback",
    durationSec: await measureAudioDurationSec(wavPath),
  };
}
