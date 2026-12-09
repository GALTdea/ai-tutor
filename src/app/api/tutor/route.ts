import { NextRequest, NextResponse } from "next/server";
import { getBuiltInCartridge } from "@/cartridges";
import {
  buildCartridgeSystemPrompt,
  buildIntroSystemPrompt,
  buildPaperCheckpointSystemPrompt,
} from "@/lib/cartridge/promptBuilder";
import { evaluateReferee, RefereeResult } from "@/lib/cartridge/referee";
import {
  CircuitBreakerEvent,
  IntroTurnContext,
  parseCartridge,
  PrimitiveBoardState,
  StageSpec,
  TutorCartridge,
  TutorTurnResponse,
} from "@/lib/cartridge/schema";
import {
  PaperCheckpointStep,
  PaperCheckpointStepSchema,
} from "@/lib/cartridge/trackSchema";
import {
  evaluateDataDrivenScriptedTurn,
  evaluateIntroScriptedFallback,
  evaluatePaperCheckpointScriptedFallback,
} from "@/lib/cartridge/scriptedFallback";
import { StudentContextCardSchema } from "@/lib/profile/profileStore";
import { guardProtectedApiRequest } from "@/lib/security/apiGuard";

interface TutorRequestPayload {
  messages?: { role: "user" | "assistant"; content: string }[];
  cartridge?: unknown;
  cartridgeId?: string;
  stageNumber?: number;
  primitiveState?: PrimitiveBoardState;
  introContext?: IntroTurnContext;
  paperCheckpointContext?: {
    trackTitle: string;
    step: PaperCheckpointStep;
    paperReady: boolean;
  };
  circuitBreakerEvent?: CircuitBreakerEvent;
  consecutiveErrors?: number;
  attemptCount?: number;
  studentContext?: unknown;
  provider?: "gemini" | "openai";
  geminiKey?: string;
  openaiKey?: string;
}

function resolveCartridge(body: TutorRequestPayload): TutorCartridge {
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
  return cartridge;
}

function resolveTurnContext(body: TutorRequestPayload): {
  cartridge: TutorCartridge;
  stage: StageSpec;
  primitiveState: PrimitiveBoardState;
} {
  if (!body.primitiveState || !body.stageNumber) {
    throw new Error("Request must provide primitiveState and stageNumber.");
  }

  const cartridge = resolveCartridge(body);

  const stage =
    cartridge.stages.find((s) => s.stageNumber === body.stageNumber) ||
    cartridge.stages[0];

  return {
    cartridge,
    stage,
    primitiveState: body.primitiveState,
  };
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
    const clampedStage = Math.min(
      response.stage ?? stage.stageNumber,
      stage.stageNumber
    );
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
  const blockedResponse = await guardProtectedApiRequest(req, {
    scope: "tutor",
    maxRequests: 40,
    windowMs: 60_000,
  });
  if (blockedResponse) {
    return blockedResponse;
  }

  try {
    const body = (await req.json()) as TutorRequestPayload;
    const {
      messages = [],
      provider = "gemini",
      geminiKey,
      openaiKey,
      circuitBreakerEvent = "NONE",
      consecutiveErrors = 0,
      attemptCount = 0,
    } = body;

    const parsedStudent = body.studentContext
      ? StudentContextCardSchema.safeParse(body.studentContext)
      : null;
    const studentContext =
      parsedStudent && parsedStudent.success ? parsedStudent.data : undefined;

    const isIntroTurn = Boolean(body.introContext);
    const parsedPaperStep = body.paperCheckpointContext
      ? PaperCheckpointStepSchema.safeParse(body.paperCheckpointContext.step)
      : null;
    if (body.paperCheckpointContext && !parsedPaperStep?.success) {
      throw new Error("Invalid paperCheckpointContext payload.");
    }
    const isPaperCheckpointTurn = Boolean(parsedPaperStep?.success);

    const cartridge =
      isIntroTurn
        ? resolveCartridge(body)
        : isPaperCheckpointTurn
          ? undefined
          : resolveTurnContext(body).cartridge;
    const stage =
      isIntroTurn && cartridge
        ? cartridge.stages[0]
        : isPaperCheckpointTurn
          ? undefined
          : resolveTurnContext(body).stage;
    const primitiveState =
      isIntroTurn || isPaperCheckpointTurn
        ? undefined
        : resolveTurnContext(body).primitiveState;

    const lastUserMessage =
      messages[messages.length - 1]?.content?.toLowerCase() || "";
    const refereeResult = primitiveState && stage
      ? evaluateReferee(stage, primitiveState, lastUserMessage)
      : {
          boardGoalReached: isPaperCheckpointTurn
            ? Boolean(body.paperCheckpointContext?.paperReady)
            : false,
          requiresBoardGoal: isPaperCheckpointTurn,
          activeMisconception: null,
          bonusNudge: null,
          isAsymmetricSolved: false,
          statusLabel: isPaperCheckpointTurn
            ? body.paperCheckpointContext?.paperReady
              ? "PAPER_READY"
              : "PAPER_WORKING"
            : "Stage 0 Concept Lesson",
        };
    const systemPrompt = body.introContext && cartridge
      ? buildIntroSystemPrompt(cartridge, body.introContext, studentContext)
      : isPaperCheckpointTurn && parsedPaperStep?.success
        ? buildPaperCheckpointSystemPrompt(
            body.paperCheckpointContext!.trackTitle,
            parsedPaperStep.data,
            Boolean(body.paperCheckpointContext?.paperReady),
            studentContext
          )
        : buildCartridgeSystemPrompt(
            cartridge!,
            stage!,
            primitiveState!,
            refereeResult,
            circuitBreakerEvent,
            consecutiveErrors,
            studentContext
          );

    const clampTurnOutput = (parsed: TutorTurnResponse): TutorTurnResponse => {
      if (isIntroTurn) {
        return {
          ...parsed,
          stage: stage?.stageNumber ?? 1,
          visualAction: "NONE",
          celebrate: false,
        };
      }
      if (isPaperCheckpointTurn) {
        const paperReady = Boolean(body.paperCheckpointContext?.paperReady);
        if (!paperReady) {
          return {
            ...parsed,
            stage: 1,
            visualAction: "NONE",
            celebrate: false,
          };
        }
        return {
          ...parsed,
          stage: 1,
          visualAction:
            parsed.visualAction === "ADVANCE_STAGE" ? "ADVANCE_STAGE" : "NONE",
        };
      }
      return enforceTwoKeyStageGate(parsed, stage!, refereeResult);
    };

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

      const geminiModels: Array<{
        id: string;
        label: string;
        useLowThinking: boolean;
        timeoutMs: number;
      }> = [
          {
            id: "gemini-3.5-flash-lite",
            label: "Gemini 3.5 Flash-Lite",
            useLowThinking: false,
            timeoutMs: 7000,
          },
          {
            id: "gemini-3.1-flash-lite",
            label: "Gemini 3.1 Flash-Lite",
            useLowThinking: false,
            timeoutMs: 7000,
          },
          {
            id: "gemini-3.8-flash",
            label: "Gemini 3.8 Flash",
            useLowThinking: true,
            timeoutMs: 8000,
          },
        ];

      for (const model of geminiModels) {
        try {
          const generationConfig: Record<string, unknown> = {
            temperature: 0.45,
            responseMimeType: "application/json",
          };
          if (model.useLowThinking) {
            generationConfig.thinkingConfig = { thinkingLevel: "low" };
          }

          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model.id}:generateContent`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": activeGeminiKey,
              },
              signal: AbortSignal.timeout(model.timeoutMs),
              body: JSON.stringify({
                systemInstruction: {
                  parts: [{ text: systemPrompt }],
                },
                contents: geminiContents,
                generationConfig,
              }),
            }
          );

          if (res.ok) {
            const data = await res.json();
            const rawText =
              data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
            const parsed = JSON.parse(rawText) as TutorTurnResponse;
            const gated = clampTurnOutput(parsed);
            return NextResponse.json({
              ...gated,
              refereeStatus: refereeResult.statusLabel,
              boardGoalReached: refereeResult.boardGoalReached,
              usedProvider: model.label,
            });
          }
          console.warn(
            `Gemini tutor (${model.id}) returned ${res.status}:`,
            await res.text()
          );
        } catch (modelErr) {
          console.warn(`Gemini tutor (${model.id}) failed/timed out:`, modelErr);
        }
      }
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
          temperature: 0.45,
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
        const gated = clampTurnOutput(parsed);
        return NextResponse.json({
          ...gated,
          refereeStatus: refereeResult.statusLabel,
          boardGoalReached: refereeResult.boardGoalReached,
          usedProvider: "OpenAI GPT-4o-mini",
        });
      }
      console.error("OpenAI tutor error:", res.status, await res.text());
    }

    // 3. Lightweight Deterministic Playbook Fallback (no API key needed)
    const fallback =
      body.introContext && cartridge
        ? evaluateIntroScriptedFallback(cartridge, body.introContext)
        : isPaperCheckpointTurn && parsedPaperStep?.success
          ? evaluatePaperCheckpointScriptedFallback(
              parsedPaperStep.data,
              lastUserMessage,
              Boolean(body.paperCheckpointContext?.paperReady),
              attemptCount
            )
          : evaluateDataDrivenScriptedTurn(
              cartridge!,
              stage!,
              primitiveState!,
              refereeResult,
              lastUserMessage,
              circuitBreakerEvent,
              attemptCount
            );

    return NextResponse.json({
      ...fallback,
      refereeStatus: refereeResult.statusLabel,
      boardGoalReached: refereeResult.boardGoalReached,
      usedProvider: "Playbook Fallback (Add API Key for Live AI)",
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
