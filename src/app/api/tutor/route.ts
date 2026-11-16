import { NextRequest, NextResponse } from "next/server";
import type { BoardState } from "@/lib/lessonPrompt";
import { getBuiltInCartridge } from "@/cartridges";
import { adaptLegacyBoardState } from "@/lib/cartridge/legacyAdapter";
import { buildCartridgeSystemPrompt } from "@/lib/cartridge/promptBuilder";
import { evaluateReferee, RefereeResult } from "@/lib/cartridge/referee";
import {
  parseCartridge,
  PrimitiveBoardState,
  StageSpec,
  TutorCartridge,
  TutorTurnResponse,
} from "@/lib/cartridge/schema";
import { evaluateDataDrivenScriptedTurn } from "@/lib/cartridge/scriptedFallback";

interface TutorRequestPayload {
  messages?: { role: "user" | "assistant"; content: string }[];
  // Cartridge-native fields
  cartridge?: unknown;
  cartridgeId?: string;
  stageNumber?: number;
  primitiveState?: PrimitiveBoardState;
  // Legacy Phase-0 field (adapted seamlessly until Phase 1B migrates page.tsx)
  boardState?: BoardState;
  provider?: "gemini" | "openai";
  geminiKey?: string;
  openaiKey?: string;
}

function resolveTurnContext(body: TutorRequestPayload): {
  cartridge: TutorCartridge;
  stage: StageSpec;
  primitiveState: PrimitiveBoardState;
} {
  if (body.primitiveState && body.stageNumber) {
    let cartridge: TutorCartridge | undefined;
    if (body.cartridge) {
      const parsed = parseCartridge(body.cartridge);
      if (!parsed.success) {
        throw new Error(`Invalid cartridge payload: ${parsed.errors.join("; ")}`);
      }
      cartridge = parsed.data;
    } else if (body.cartridgeId) {
      cartridge = getBuiltInCartridge(body.cartridgeId);
    }

    if (!cartridge) {
      throw new Error("Missing or unknown cartridge.");
    }

    const stage =
      cartridge.stages.find((s) => s.stageNumber === body.stageNumber) ||
      cartridge.stages[0];

    return {
      cartridge,
      stage,
      primitiveState: body.primitiveState,
    };
  }

  if (body.boardState) {
    const adapted = adaptLegacyBoardState(body.boardState);
    const stage =
      adapted.cartridge.stages.find(
        (s) => s.stageNumber === adapted.stageNumber
      ) || adapted.cartridge.stages[0];
    return {
      cartridge: adapted.cartridge,
      stage,
      primitiveState: adapted.primitiveState,
    };
  }

  throw new Error("Request must provide either primitiveState or boardState.");
}

/**
 * Hard Two-Key Referee Guard:
 * Prevents a live LLM from advancing the stage if the deterministic board goal
 * is required and has not yet been achieved on screen.
 */
function enforceTwoKeyStageGate(
  response: TutorTurnResponse,
  stage: StageSpec,
  refereeResult: RefereeResult
): TutorTurnResponse {
  if (refereeResult.requiresBoardGoal && !refereeResult.boardGoalReached) {
    const clampedStage = Math.min(response.stage ?? stage.stageNumber, stage.stageNumber);
    const safeAction =
      response.visualAction === "ADVANCE_STAGE" ? "NONE" : response.visualAction;
    return {
      ...response,
      stage: clampedStage,
      visualAction: safeAction,
      celebrate: false,
    };
  }
  return response;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as TutorRequestPayload;
    const {
      messages = [],
      provider = "gemini",
      geminiKey,
      openaiKey,
    } = body;

    const { cartridge, stage, primitiveState } = resolveTurnContext(body);
    const lastUserMessage =
      messages[messages.length - 1]?.content?.toLowerCase() || "";
    const refereeResult = evaluateReferee(stage, primitiveState, lastUserMessage);
    const systemPrompt = buildCartridgeSystemPrompt(
      cartridge,
      stage,
      primitiveState,
      refereeResult
    );

    const activeGeminiKey =
      geminiKey?.trim() || process.env.GEMINI_API_KEY?.trim();
    const activeOpenaiKey =
      openaiKey?.trim() || process.env.OPENAI_API_KEY?.trim();

    // 1. Try Gemini first if selected and key exists (or if only Gemini key exists)
    if (
      (provider === "gemini" && activeGeminiKey) ||
      (!activeOpenaiKey && activeGeminiKey)
    ) {
      const geminiContents = messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${activeGeminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: systemPrompt }],
            },
            contents: geminiContents,
            generationConfig: {
              temperature: 0.4,
              responseMimeType: "application/json",
            },
          }),
        }
      );

      if (res.ok) {
        const data = await res.json();
        const rawText =
          data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
        const parsed = JSON.parse(rawText) as TutorTurnResponse;
        const gated = enforceTwoKeyStageGate(parsed, stage, refereeResult);
        return NextResponse.json({
          ...gated,
          refereeStatus: refereeResult.statusLabel,
          boardGoalReached: refereeResult.boardGoalReached,
          usedProvider: "Gemini 2.5 Flash",
        });
      }
      console.error("Gemini tutor error:", res.status, await res.text());
    }

    // 2. Try OpenAI if selected and key exists (or as backup)
    if (activeOpenaiKey) {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${activeOpenaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.4,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            ...messages,
          ],
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const rawText = data?.choices?.[0]?.message?.content || "{}";
        const parsed = JSON.parse(rawText) as TutorTurnResponse;
        const gated = enforceTwoKeyStageGate(parsed, stage, refereeResult);
        return NextResponse.json({
          ...gated,
          refereeStatus: refereeResult.statusLabel,
          boardGoalReached: refereeResult.boardGoalReached,
          usedProvider: "OpenAI GPT-4o-mini",
        });
      }
      console.error("OpenAI tutor error:", res.status, await res.text());
    }

    // 3. Universal Data-Driven Scripted Socratic Engine fallback (no API key needed)
    const fallback = evaluateDataDrivenScriptedTurn(
      cartridge,
      stage,
      primitiveState,
      refereeResult,
      lastUserMessage
    );

    return NextResponse.json({
      ...fallback,
      refereeStatus: refereeResult.statusLabel,
      boardGoalReached: refereeResult.boardGoalReached,
      usedProvider: "Scripted Socratic Engine (Add API Key for Live AI)",
    });
  } catch (err) {
    console.error("Tutor API error:", err);
    return NextResponse.json(
      {
        speech:
          "Let's look closely at the pieces on the board! What do you notice about their sizes?",
        stage: 1,
        visualAction: "NONE",
        coachNote: "Recovery prompt",
      },
      { status: 200 }
    );
  }
}
