import { NextRequest, NextResponse } from "next/server";
import { normalizeMathForSpeech } from "@/lib/speech";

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

export async function POST(req: NextRequest) {
  try {
    const {
      text,
      openaiKey,
      geminiKey,
      voice = "coral",
    } = await req.json();

    if (!text) {
      return NextResponse.json({ fallbackToBrowserTTS: true }, { status: 200 });
    }

    const spokenText = normalizeMathForSpeech(text);
    const activeOpenaiKey =
      openaiKey?.trim() || process.env.OPENAI_API_KEY?.trim();
    const activeGeminiKey =
      geminiKey?.trim() || process.env.GEMINI_API_KEY?.trim();

    // 1. Try OpenAI Steerable Expressive TTS (gpt-4o-mini-tts) first if OpenAI key is available
    if (activeOpenaiKey) {
      const response = await fetch("https://api.openai.com/v1/audio/speech", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${activeOpenaiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-4o-mini-tts",
          voice,
          input: spokenText,
          instructions:
            "You are a warm, upbeat, expressive 1-on-1 tutor talking to a 10-year-old girl. Sound genuinely curious, playful, and encouraging—never robotic or monotone. Pause naturally before asking a question.",
        }),
      });

      if (response.ok) {
        const audioBuffer = await response.arrayBuffer();
        return new NextResponse(audioBuffer, {
          headers: {
            "Content-Type": "audio/mpeg",
            "Cache-Control": "no-store",
            "X-Voice-Engine": "OpenAI gpt-4o-mini-tts (Expressive)",
          },
        });
      }

      // Fallback to tts-1-hd if gpt-4o-mini-tts is not enabled on the key
      const hdResponse = await fetch("https://api.openai.com/v1/audio/speech", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${activeOpenaiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "tts-1-hd",
          voice: "nova",
          input: spokenText,
          speed: 1.0,
        }),
      });

      if (hdResponse.ok) {
        const audioBuffer = await hdResponse.arrayBuffer();
        return new NextResponse(audioBuffer, {
          headers: {
            "Content-Type": "audio/mpeg",
            "Cache-Control": "no-store",
            "X-Voice-Engine": "OpenAI TTS-1-HD (Nova)",
          },
        });
      }
    }

    // 2. Try Gemini 2.5 Flash Native Audio TTS if Gemini key is available
    if (activeGeminiKey) {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${activeGeminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `Say in a warm, friendly, enthusiastic, natural tutoring voice: ${spokenText}`,
                  },
                ],
              },
            ],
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

      if (geminiRes.ok) {
        const data = await geminiRes.json();
        const base64Audio =
          data?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (base64Audio) {
          const pcmBuffer = Buffer.from(base64Audio, "base64");
          const wavBuffer = pcm16ToWav(pcmBuffer, 24000);
          return new NextResponse(new Uint8Array(wavBuffer), {
            headers: {
              "Content-Type": "audio/wav",
              "Cache-Control": "no-store",
              "X-Voice-Engine": "Gemini 2.5 Native Audio (Aoede)",
            },
          });
        }
      }
    }

    return NextResponse.json(
      { fallbackToBrowserTTS: true, normalizedText: spokenText },
      { status: 200 }
    );
  } catch (err) {
    console.error("TTS error:", err);
    return NextResponse.json({ fallbackToBrowserTTS: true }, { status: 200 });
  }
}
