import { NextRequest, NextResponse } from "next/server";
import {
  BoardState,
  TutorResponse,
  buildTutorSystemPrompt,
  getPlateCounts,
  getPlateTotal,
} from "@/lib/lessonPrompt";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      messages = [],
      boardState,
      provider = "gemini",
      geminiKey,
      openaiKey,
    }: {
      messages: { role: "user" | "assistant"; content: string }[];
      boardState: BoardState;
      provider?: "gemini" | "openai";
      geminiKey?: string;
      openaiKey?: string;
    } = body;

    const systemPrompt = buildTutorSystemPrompt(boardState);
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
        const parsed = JSON.parse(rawText) as TutorResponse;
        return NextResponse.json({ ...parsed, usedProvider: "Gemini 2.5 Flash" });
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
        const parsed = JSON.parse(rawText) as TutorResponse;
        return NextResponse.json({ ...parsed, usedProvider: "OpenAI GPT-4o-mini" });
      }
      console.error("OpenAI tutor error:", res.status, await res.text());
    }

    // 3. Built-in Socratic Engine fallback (follows the exact Gemini 4-stage script if no API key is configured yet)
    const lastUserMessage =
      messages[messages.length - 1]?.content?.toLowerCase() || "";
    const fallback = evaluateScriptedSocraticTurn(lastUserMessage, boardState);
    return NextResponse.json({
      ...fallback,
      usedProvider: "Scripted Socratic Engine (Add API Key for Live AI)",
    });
  } catch (err) {
    console.error("Tutor API error:", err);
    return NextResponse.json(
      {
        speech:
          "Let's look closely at the fraction bars on the board! What do you notice about the size of the pieces?",
        stage: 1,
        visualAction: "NONE",
        coachNote: "Recovery prompt",
      },
      { status: 200 }
    );
  }
}

function evaluateOrangeScriptedTurn(
  input: string,
  board: BoardState
): TutorResponse {
  const pieces = board.pieces || [];

  // SUBMODULE 1: Like Terms Sorting
  if (board.stage === 1) {
    const halves = getPlateCounts(pieces, "plate-halves");
    const quarters = getPlateCounts(pieces, "plate-quarters");
    const center = getPlateCounts(pieces, "center");

    if (halves.eighths > 0 || quarters.eighths > 0) {
      return {
        speech:
          "Hold on! Look closely at that tiny 1/8 piece on the plate—is it the exact same size as the other slices on that plate?",
        stage: 1,
        visualAction: "NONE",
        coachNote: "Prompting: Spot the 1/8 Intruder",
      };
    }

    const sortedCorrectly =
      halves.halves === 3 &&
      halves.quarters === 0 &&
      quarters.quarters === 2 &&
      quarters.halves === 0 &&
      center.eighths === 1 &&
      center.halves === 0 &&
      center.quarters === 0;

    const explainsSizeRule =
      input.includes("size") ||
      input.includes("small") ||
      input.includes("tiny") ||
      input.includes("eighth") ||
      input.includes("1/8") ||
      input.includes("different") ||
      input.includes("not a half") ||
      input.includes("not a quarter") ||
      input.includes("doesn't fit") ||
      input.includes("same");

    if (sortedCorrectly && explainsSizeRule && !input.startsWith("[student action")) {
      return {
        speech:
          "Exactly! Slices have to be the exact same size to belong in the same group. Now let's divide a snack fairly between Gianna and Giuliana—make sure both plates have the exact same amount of orange!",
        stage: 2,
        visualAction: "ADVANCE_STAGE",
        celebrate: true,
        coachNote: "Mastered Like-Size Grouping!",
      };
    }

    if (sortedCorrectly) {
      return {
        speech:
          "Nice sorting! You left that tiny 1/8 piece in the middle. If it's still an orange, why didn't it go on the Halves or Quarters plate?",
        stage: 1,
        visualAction: "NONE",
        coachNote: "Socratic Follow-up: Why Leave 1/8?",
      };
    }

    return {
      speech:
        "Take a look at the slices on the cutting board. Move all the 1/2 pieces to the Halves plate and all the 1/4 pieces to the Quarters plate!",
      stage: 1,
      visualAction: "NONE",
      coachNote: "Guiding: Sort Like Slices",
    };
  }

  // SUBMODULE 2: Fair Share Challenge
  if (board.stage === 2) {
    const gianna = getPlateCounts(pieces, "plate-gianna");
    const giuliana = getPlateCounts(pieces, "plate-giuliana");
    const giannaTotal = getPlateTotal(pieces, "plate-gianna");
    const giulianaTotal = getPlateTotal(pieces, "plate-giuliana");
    const remaining = pieces.filter((p) => p.location === "center").length;

    const isEqual =
      remaining === 0 &&
      giannaTotal > 0 &&
      Math.abs(giannaTotal - giulianaTotal) < 0.001;

    const isAsymmetric =
      isEqual &&
      ((gianna.halves === 2 && giuliana.quarters === 4) ||
        (giuliana.halves === 2 && gianna.quarters === 4));

    const explainsEquivalence =
      input.includes("same") ||
      input.includes("equal") ||
      input.includes("whole") ||
      input.includes("two fourth") ||
      input.includes("two quarter") ||
      input.includes("2/4") ||
      input.includes("half") ||
      input.includes("4/4") ||
      input.includes("fair");

    if (isEqual && explainsEquivalence && !input.startsWith("[student action")) {
      return {
        speech:
          "Spot on—two quarters take up the exact same space as one half! Now Nani is making a smoothie and needs 3/4 of an orange. Put pieces into the blender to make exactly 3/4!",
        stage: 3,
        visualAction: "ADVANCE_STAGE",
        celebrate: true,
        coachNote: "Mastered Equivalence (2/4 = 1/2)!",
      };
    }

    if (isAsymmetric) {
      return {
        speech:
          "Interesting! One plate has two big pieces, and the other plate has four small pieces. Are you sure that's exactly fair? How do you know?",
        stage: 2,
        visualAction: "NONE",
        coachNote: "Socratic Probe: Asymmetric Equivalence",
      };
    }

    if (isEqual) {
      return {
        speech:
          "You gave both plates the exact same pieces! Now for a bonus puzzle: can you keep both plates equal at 1 whole orange, but put ALL the big halves on one plate and ALL the small quarters on the other?",
        stage: 2,
        visualAction: "NONE",
        coachNote: "Bonus Challenge: Try Asymmetric Split",
      };
    }

    return {
      speech:
        "Look at the two circles on Gianna's and Giuliana's plates. Try moving all the slices so both plates are filled the exact same amount!",
      stage: 2,
      visualAction: "NONE",
      coachNote: "Guiding: Make Plates Equal",
    };
  }

  // SUBMODULE 3: Nani's 3/4 Smoothie
  const blenderCounts = getPlateCounts(pieces, "blender");
  const blenderTotal = getPlateTotal(pieces, "blender");

  const explainsCombined =
    input.includes("half") ||
    input.includes("1/2") ||
    input.includes("2/4") ||
    input.includes("two quarter") ||
    input.includes("two fourth") ||
    input.includes("same") ||
    input.includes("three") ||
    input.includes("3/4");

  if (
    Math.abs(blenderTotal - 0.75) < 0.001 &&
    blenderCounts.halves === 1 &&
    blenderCounts.quarters === 1
  ) {
    if (explainsCombined && !input.startsWith("[student action")) {
      return {
        speech:
          "You nailed it! Because one-half is the exact same amount as two-quarters, adding one more quarter gives us three-quarters. You're officially a fraction chef!",
        stage: 3,
        visualAction: "NONE",
        celebrate: true,
        coachNote: "Module 1 Mastered! (1/2 + 1/4 = 3/4)",
      };
    }
    return {
      speech:
        "Whoa, you used a 1/2 piece and a 1/4 piece to make 3/4! How did you know that one-half plus one-fourth equals three-fourths?",
      stage: 3,
      visualAction: "NONE",
      coachNote: "Socratic Probe: 1/2 + 1/4 = 3/4",
    };
  }

  if (
    Math.abs(blenderTotal - 0.75) < 0.001 &&
    blenderCounts.quarters === 3
  ) {
    return {
      speech:
        "That works perfectly—three 1/4 pieces make 3/4! But what if we wanted to use that big 1/2 piece instead? Swap it into the blender—what else would we need to add to it to make 3/4?",
      stage: 3,
      visualAction: "NONE",
      coachNote: "Prompting: Swap in the 1/2 Piece",
    };
  }

  if (blenderTotal > 0.75) {
    return {
      speech:
        "Ooh, that's more than 3/4 of an orange! Tap a slice in the blender to take one out so we hit the 3/4 line.",
      stage: 3,
      visualAction: "NONE",
      coachNote: "Guiding: Too Much in Blender",
    };
  }

  return {
    speech:
      "Look at the 3/4 dashed arc on Nani's blender. Which slices from the cutting board can we combine to fill it up to 3/4?",
    stage: 3,
    visualAction: "NONE",
    coachNote: "Guiding: Fill Blender to 3/4",
  };
}

function evaluateScriptedSocraticTurn(
  input: string,
  board: BoardState
): TutorResponse {
  if (board.moduleId === "oranges") {
    return evaluateOrangeScriptedTurn(input, board);
  }

  // STAGE 1: 1/2 + 1/4 Hook
  if (board.stage === 1) {
    if (
      input.includes("yes") ||
      input.includes("2/6") ||
      input.includes("two sixth") ||
      input.includes("2 out of 6")
    ) {
      return {
        speech:
          "Look at how tiny two-sixths is compared to our big half slice—adding more training time couldn't give us less than we started with! Why do you think pushing these two different pieces together feels tricky right now?",
        stage: 1,
        visualAction: "SHOW_TWO_SIXTHS_COMPARISON",
        coachNote: "Misconception Visual: 2/6 < 1/2",
      };
    }
    if (
      input.includes("no") ||
      input.includes("different") ||
      input.includes("size") ||
      input.includes("bigger") ||
      input.includes("smaller") ||
      input.includes("not equal") ||
      input.includes("same")
    ) {
      return {
        speech:
          "Spot on! You can't count them together when one piece is way bigger than the other. Our orange piece is measured in fourths, but our blue piece is one giant half—tap the blue bar to slice it until its pieces are the exact same size as the orange fourths!",
        stage: 2,
        visualAction: "HIGHLIGHT_SLICE_TOOL",
        coachNote: "Unlocked Stage 2: Slice Tool",
      };
    }
    return {
      speech:
        "Look closely at the blue 1/2 bar and the orange 1/4 piece. Are those two pieces the exact same size, or is one much bigger?",
      stage: 1,
      visualAction: "NONE",
      coachNote: "Socratic Size Comparison",
    };
  }

  // STAGE 2: Slicing 1/2 into 2/4 and combining into 3/4
  if (board.stage === 2) {
    if (
      input.includes("3/4") ||
      input.includes("three fourth") ||
      input.includes("three-fourth") ||
      input.includes("3 fourth") ||
      input.includes("three quarters")
    ) {
      return {
        speech:
          "Boom, three-fourths! Now we're measuring Choco's water bowl: he drank 1/2 bowl before his walk and 1/3 bowl after. We can't slice thirds into halves, so try slicing both bars until their grid lines line up perfectly!",
        stage: 3,
        visualAction: "ADVANCE_STAGE",
        celebrate: true,
        coachNote: "Mastered 1/2 + 1/4 = 3/4",
      };
    }
    if (input.trim() === "3" || input.includes("three pieces") || input.includes("3 blocks")) {
      return {
        speech:
          "We definitely have 3 colored blocks! But out of a full bar cut into fourths, what fraction name describes those 3 pieces together?",
        stage: 2,
        visualAction: "COMBINE_INTO_TARGET",
        coachNote: "Prompting for Denominator Unit",
      };
    }
    if (
      board.barASubdivisions === 2 ||
      input.includes("2/4") ||
      input.includes("two fourth") ||
      input.includes("sliced bar a into 4")
    ) {
      return {
        speech:
          "Boom! Now that every single piece on the screen is a fourth, how many total fourths do we have if we combine the blue and orange blocks?",
        stage: 2,
        visualAction: "COMBINE_INTO_TARGET",
        coachNote: "Same-Size Units Achieved (2/4 + 1/4)",
      };
    }
    return {
      speech:
        "Try tapping the blue bar to slice it—can you make its pieces the same size as the orange fourth?",
      stage: 2,
      visualAction: "HIGHLIGHT_SLICE_TOOL",
      coachNote: "Guiding to Slice Tool",
    };
  }

  // STAGE 3: Choco's Water Bowls (1/2 + 1/3 -> 3/6 + 2/6 = 5/6)
  if (board.stage === 3) {
    const topSlices = 2 * board.bowlTopSubdivisions;
    const bottomSlices = 3 * board.bowlBottomSubdivisions;

    if (
      input.includes("5/6") ||
      input.includes("five sixth") ||
      input.includes("five-sixth") ||
      input.includes("5 sixth")
    ) {
      return {
        speech:
          "Five-sixths! You're unstoppable. Oh no—Math Bot just popped up and says one-third plus one-sixth equals two-ninths! How would you explain to Math Bot why he's wrong, and what should he do to the third instead?",
        stage: 4,
        visualAction: "ADVANCE_STAGE",
        celebrate: true,
        coachNote: "Mastered Common Denominator (5/6)",
      };
    }

    if (
      (topSlices === 6 && bottomSlices === 6) ||
      input.includes("6 slices") ||
      input.includes("sixths") ||
      input.includes("aligned to 6")
    ) {
      return {
        speech:
          "Spot on—sixths are the secret match for both! Now that they speak the exact same language, how many sixths did Choco drink in all?",
        stage: 3,
        visualAction: "COMBINE_BOWLS",
        coachNote: "Grid Lines Snapped to Sixths",
      };
    }

    return {
      speech:
        "Check out that red alignment wire—those lines don't match up just yet. Let's count by threes for the bottom bar: 3, 6, 9... can our top half bar slice cleanly into 6 pieces?",
      stage: 3,
      visualAction: "SHOW_RED_GUIDE_WIRE",
      coachNote: "Alignment Guide-Wire Triggered",
    };
  }

  // STAGE 4: Math Bot Boss Challenge (1/3 + 1/6 = 2/9 ERROR)
  const mentionsFix =
    input.includes("2/6") ||
    input.includes("two sixth") ||
    input.includes("3/6") ||
    input.includes("three sixth") ||
    input.includes("1/2") ||
    input.includes("cut") ||
    input.includes("slice") ||
    input.includes("split") ||
    input.includes("middle") ||
    input.includes("double");

  if (mentionsFix) {
    return {
      speech:
        "You completely cracked the code! You can't count things together until the pieces are identical—slicing one-third into two-sixths gives us three-sixths, and you just taught a computer how to see it!",
      stage: 4,
      visualAction: "FIX_MATH_BOT_WHITEBOARD",
      celebrate: true,
      coachNote: "Module Mastered! Teach-It-Back Complete",
    };
  }

  return {
    speech:
      "You spotted why Math Bot's pieces don't match! Now think about our slice rule: one of those thirds is twice as big as a sixth. What happens if you cut that single third right down the middle?",
    stage: 4,
    visualAction: "SHOW_MATH_BOT_KNIFE_HINT",
    coachNote: "Knife Hint Visual Activated",
  };
}
