import { NextRequest, NextResponse } from "next/server";
import { normalizeMathForSpeech } from "@/lib/speech";
import { guardProtectedApiRequest } from "@/lib/security/apiGuard";

interface CachedAudio {
  bytes: Uint8Array;
  contentType: string;
  engine: string;
}

const MAX_CACHE_ENTRIES = 40;
const serverVoiceCache = new Map<string, CachedAudio>();

function getCachedVoice(key: string): CachedAudio | undefined {
  const hit = serverVoiceCache.get(key);
  if (!hit) return undefined;
  // Refresh LRU order
  serverVoiceCache.delete(key);
  serverVoiceCache.set(key, hit);
  return hit;
}

function setCachedVoice(key: string, value: CachedAudio): void {
  if (serverVoiceCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = serverVoiceCache.keys().next().value;
    if (oldestKey) serverVoiceCache.delete(oldestKey);
  }
  serverVoiceCache.set(key, value);
}

// Convert raw PCM16 24kHz mono (returned by Gemini TTS) into a valid WAV buffer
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
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // PCM format = 1
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

function audioResponse(
  bytes: Uint8Array,
  contentType: string,
  engine: string
): NextResponse {
  return new NextResponse(new Uint8Array(bytes), {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "no-store",
      "X-Voice-Engine": engine,
    },
  });
}

const COACH_GEMINI_STYLE =
  "warm, upbeat, encouraging, curious 1-on-1 math coach talking to a young student";

interface GeminiTtsModelSpec {
  id: string;
  label: string;
}

const GEMINI_TTS_MODELS: GeminiTtsModelSpec[] = [
  {
    id: "gemini-3.8-flash-lite-tts",
    label: "Gemini 3.8 Flash-Lite TTS (Aoede)",
  },
  {
    id: "gemini-3.8-flash-tts",
    label: "Gemini 3.8 Flash TTS (Aoede)",
  },
];

async function callGeminiTtsEndpoint(
  modelId: string,
  spokenText: string,
  apiKey: string,
  includeStyleMetadata: boolean
): Promise<Response> {
  const part: Record<string, unknown> = { text: spokenText };
  if (includeStyleMetadata) {
    part.speechMetadata = { style: COACH_GEMINI_STYLE };
  }

  return fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      signal: AbortSignal.timeout(18000),
      body: JSON.stringify({
        contents: [{ parts: [part] }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: "Aoede",
              },
            },
          },
        },
      }),
    }
  );
}

export async function POST(req: NextRequest) {
  const blockedResponse = await guardProtectedApiRequest(req, {
    scope: "voice",
    maxRequests: 60,
    windowMs: 60_000,
  });
  if (blockedResponse) {
    return blockedResponse;
  }

  try {
    const {
      text,
      openaiKey,
      geminiKey,
      voice = "coral",
    } = await req.json();

    if (!text) {
      return NextResponse.json(
        { fallbackToBrowserTTS: true, reason: "no_text" },
        { status: 200 }
      );
    }

    const spokenText = normalizeMathForSpeech(text);
    const activeOpenaiKey =
      openaiKey?.trim() || process.env.OPENAI_API_KEY?.trim();
    const activeGeminiKey =
      geminiKey?.trim() || process.env.GEMINI_API_KEY?.trim();

    if (!activeOpenaiKey && !activeGeminiKey) {
      return NextResponse.json(
        {
          fallbackToBrowserTTS: true,
          reason: "no_keys",
          normalizedText: spokenText,
        },
        { status: 200 }
      );
    }

    const cacheKey = `${activeOpenaiKey ? "oai" : "gem"}:${voice}:${spokenText}`;
    const cached = getCachedVoice(cacheKey);
    if (cached) {
      return audioResponse(cached.bytes, cached.contentType, cached.engine);
    }

    // 1. Try OpenAI Expressive TTS first if OpenAI key is available
    if (activeOpenaiKey) {
      try {
        const response = await fetch("https://api.openai.com/v1/audio/speech", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${activeOpenaiKey}`,
            "Content-Type": "application/json",
          },
          signal: AbortSignal.timeout(18000),
          body: JSON.stringify({
            model: "gpt-4o-mini-tts",
            voice,
            input: spokenText,
            instructions:
              "You are a warm, upbeat, expressive 1-on-1 tutor talking to a young student. Sound genuinely curious, playful, and encouraging—never robotic or monotone. Pause naturally before asking a question.",
          }),
        });

        if (response.ok) {
          const bytes = new Uint8Array(await response.arrayBuffer());
          const engine = "OpenAI gpt-4o-mini-tts (Expressive)";
          setCachedVoice(cacheKey, { bytes, contentType: "audio/mpeg", engine });
          return audioResponse(bytes, "audio/mpeg", engine);
        }

        console.warn(
          `OpenAI gpt-4o-mini-tts returned ${response.status}:`,
          await response.text()
        );

        const hdResponse = await fetch("https://api.openai.com/v1/audio/speech", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${activeOpenaiKey}`,
            "Content-Type": "application/json",
          },
          signal: AbortSignal.timeout(18000),
          body: JSON.stringify({
            model: "tts-1-hd",
            voice: "nova",
            input: spokenText,
            speed: 1.0,
          }),
        });

        if (hdResponse.ok) {
          const bytes = new Uint8Array(await hdResponse.arrayBuffer());
          const engine = "OpenAI TTS-1-HD (Nova)";
          setCachedVoice(cacheKey, { bytes, contentType: "audio/mpeg", engine });
          return audioResponse(bytes, "audio/mpeg", engine);
        }

        console.warn(
          `OpenAI tts-1-hd returned ${hdResponse.status}:`,
          await hdResponse.text()
        );
      } catch (openaiErr) {
        console.warn("OpenAI TTS error:", openaiErr);
      }
    }

    // 2. Try Gemini Native Audio TTS (3.8 Flash-Lite TTS for speed -> 3.8 Flash TTS fallback)
    if (activeGeminiKey) {
      for (const ttsModel of GEMINI_TTS_MODELS) {
        try {
          let geminiRes = await callGeminiTtsEndpoint(
            ttsModel.id,
            spokenText,
            activeGeminiKey,
            true
          );

          // Retry without speechMetadata if an endpoint rejects the style field
          if (geminiRes.status === 400) {
            geminiRes = await callGeminiTtsEndpoint(
              ttsModel.id,
              spokenText,
              activeGeminiKey,
              false
            );
          }

          if (geminiRes.ok) {
            const data = await geminiRes.json();
            const inlineData =
              data?.candidates?.[0]?.content?.parts?.find(
                (p: { inlineData?: { data?: string; mimeType?: string } }) =>
                  p?.inlineData?.data
              )?.inlineData;

            if (inlineData?.data) {
              const rawBuffer = Buffer.from(inlineData.data, "base64");
              const mimeType: string = (inlineData.mimeType || "").toLowerCase();
              const alreadyWav =
                mimeType.includes("wav") ||
                (rawBuffer.length >= 4 &&
                  rawBuffer.subarray(0, 4).toString("ascii") === "RIFF");

              const finalBytes = alreadyWav
                ? new Uint8Array(rawBuffer)
                : new Uint8Array(pcm16ToWav(rawBuffer, 24000));
              const responseContentType =
                mimeType && !mimeType.includes("l16") && !mimeType.includes("pcm")
                  ? mimeType
                  : "audio/wav";

              setCachedVoice(cacheKey, {
                bytes: finalBytes,
                contentType: responseContentType,
                engine: ttsModel.label,
              });
              return audioResponse(
                finalBytes,
                responseContentType,
                ttsModel.label
              );
            }
          } else {
            console.warn(
              `Gemini TTS (${ttsModel.id}) returned ${geminiRes.status}:`,
              await geminiRes.text()
            );
          }
        } catch (ttsErr) {
          console.warn(`Gemini TTS (${ttsModel.id}) error:`, ttsErr);
        }
      }
    }

    return NextResponse.json(
      {
        fallbackToBrowserTTS: true,
        reason: "upstream_error",
        normalizedText: spokenText,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("TTS error:", err);
    return NextResponse.json(
      { fallbackToBrowserTTS: true, reason: "upstream_error" },
      { status: 200 }
    );
  }
}
