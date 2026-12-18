import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  createInitialPrimitiveState,
  parseCartridge,
  TutorCartridge,
} from "../src/lib/cartridge/schema";
import { cleanChapterLabel, parseIntroVideoUrl } from "../src/lib/cartridge/videoUrl";
import {
  evaluateComprehensionCheck,
  evaluateFluencyRepDeterministic,
  evaluateKey2Deterministic,
  evaluatePaperCheckpointDeterministic,
  evaluateReferee,
  serializeIntroBeatVisual,
  serializeStageStateForAI,
} from "../src/lib/cartridge/referee";
import {
  buildCartridgeSystemPrompt,
  buildIntroSystemPrompt,
  buildPaperCheckpointSystemPrompt,
} from "../src/lib/cartridge/promptBuilder";
import {
  evaluateDataDrivenScriptedTurn,
  evaluateIntroScriptedFallback,
  evaluatePaperCheckpointScriptedFallback,
} from "../src/lib/cartridge/scriptedFallback";
import {
  filterActiveTracksForLearners,
  getResolvedTrackSteps,
  isSafePdfUrl,
  PaperCheckpointStep,
  parseTrackCatalogIndex,
  parseTrackSpec,
  syncTrackModuleIdsFromSteps,
  TrackCatalogIndex,
} from "../src/lib/cartridge/trackSchema";
import {
  computeTrackProgress,
  mergeCatalogAndDraftModules,
  resolveModulePriority,
} from "../src/lib/cartridge/trackRepository";
import {
  addModuleToTrackSpec,
  buildExportableCatalogIndex,
  createEmptyTrackSandbox,
  deleteSandboxTrackInState,
  getTrackMembershipsForModules,
  mergeTracksWithSandbox,
  moveModuleInTrackSpec,
  removeModuleFromTrackSpec,
  upsertSandboxTrackInState,
} from "../src/lib/cartridge/trackSandboxStore";
import {
  applyTrackAssignment,
  ChildProfileSchema,
  createDefaultSeedProfiles,
  getAssignedTracksForProfile,
  getNextUncompletedModuleId,
  getResumeStageNumber,
  makeCheckpointProgressKey,
  ModuleProgressSchema,
  resolveProfileActiveTrack,
  stripDeletedTrackFromProfile,
  stripInactiveContentFromProfile,
  stripInactiveContentFromProfiles,
} from "../src/lib/profile/profileStore";
import {
  appendSessionTurn,
  buildSessionLogExportPayload,
  createSessionLogEntry,
  markSessionCompleted,
  markSessionStageOutcome,
  MAX_SESSION_LOGS,
  MAX_TURNS_PER_SESSION,
  recordSessionStageCheck,
  recordStageTimeDelta,
  SessionLogEntry,
  SessionLogExportPayloadSchema,
  upsertSessionLogInList,
} from "../src/lib/diagnostics/sessionLogStore";
import {
  sanitizeNextPath,
  signHouseholdToken,
  verifyHouseholdToken,
  verifyPasscodeMatch,
} from "../src/lib/security/householdAuth";
import { checkRateLimit } from "../src/lib/security/rateLimit";
import {
  isSafeTheaterAssetUrl,
  parseTheaterManifest,
} from "../src/lib/cartridge/theaterManifest";

const ROOT = process.cwd();

function loadJson(relPath: string): unknown {
  const full = path.join(ROOT, relPath);
  return JSON.parse(fs.readFileSync(full, "utf8"));
}

function makeBaseCartridge(
  stages: unknown[],
  introLesson?: unknown
): Record<string, unknown> {
  return {
    schemaVersion: "2.0",
    manifest: {
      id: "verify-fixture",
      version: "2.0.0",
      title: "Verification Fixture",
      subtitle: "Automated Regression Suite",
      author: "WonderMath QA",
      gradeLevel: "5th Grade",
      subject: "Math",
      chapter: "Chapter 1",
      order: 1,
      skills: ["verification"],
      description: "Covers Phase 6A, 6A.5, 6B, and 7A contracts.",
      icon: "🧪",
      forkedFrom: null,
    },
    tutorPersona: {
      name: "Coach Mia",
      voice: "coral",
      language: "en-US",
      systemInstructions: "Warm Socratic tutor.",
    },
    vibe: {
      themeAnchor: "Testing concepts clearly",
      hintPatience: "high",
      explanationLength: "bite_sized",
      celebrationStyle: "warm_understated",
    },
    ...(introLesson ? { introLesson } : {}),
    stages,
  };
}

function makeDefaultPlaybook(overrides: Record<string, unknown> = {}) {
  return {
    initialSpeech: "Move the pieces onto the matching spots now.",
    coachNote: "Verify Stage",
    hookAndAnalogy: "Use the visual cues on the board.",
    toneAndPacing: "Warm and patient.",
    neverDoList: ["Never spoil the final answer."],
    onBoardSolvedSpeech: "Why did those pieces belong together?",
    onBoardSolvedVisualAction: "NONE",
    masteryVibe: "Student explains the rule clearly.",
    masteryCheck: { type: "OPEN_SOCRATIC" },
    masteryCelebrationSpeech: "Awesome reasoning!",
    masteryVisualAction: "ADVANCE_STAGE",
    masteryAdvanceStage: true,
    masteryCelebrate: true,
    masteryCoachNote: "Stage Mastered!",
    trapCards: [
      {
        id: "trap-1",
        trap: "Confuses category rule",
        teacherMove: "Ask them to test one example.",
        visualAction: "NONE",
      },
    ],
    expectedKeywords: ["equal", "same", "factor"],
    ...overrides,
  };
}

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
}

async function testAsync(name: string, fn: () => Promise<void>) {
  await fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
}

console.log("Running Consolidated Cartridge & Referee Verification (Phases 6A–7A)...");

// ---------------------------------------------------------------------------
// 1. Built-in & sample cartridges
// ---------------------------------------------------------------------------
test("Built-in oranges, bars, and sample pizza-party cartridges parse cleanly", () => {
  for (const rel of [
    "src/cartridges/oranges.tutor.json",
    "src/cartridges/bars.tutor.json",
    "public/samples/pizza-party.tutor.json",
  ]) {
    const res = parseCartridge(loadJson(rel));
    assert.equal(res.success, true, `${rel} failed: ${res.success ? "" : res.errors.join("; ")}`);
    const c = (res as { success: true; data: TutorCartridge }).data;
    assert.equal(c.introLesson, undefined);
    for (const s of c.stages) {
      const state = createInitialPrimitiveState(s);
      const ref = evaluateReferee(s, state);
      assert.equal(typeof ref.boardGoalReached, "boolean");
      assert.ok(serializeStageStateForAI(s, state).length > 10);
    }
  }
});

// ---------------------------------------------------------------------------
// 2. Phase 6A: visualPack, BUCKET_CLASSIFIER, SEQUENCE_TRACK, text BOSS
// ---------------------------------------------------------------------------
test("Phase 6A: BUCKET_CLASSIFIER, SEQUENCE_TRACK, and text-only BOSS_ERROR_WHITEBOARD", () => {
  const raw = makeBaseCartridge([
    {
      id: "s-bucket",
      stageNumber: 1,
      tabLabel: "Sort",
      title: "1. Prime vs Composite",
      subtitle: "Sort cards",
      primitive: "BUCKET_CLASSIFIER",
      theme: {
        badgeEmoji: "⚡",
        badgeLabel: "Lab",
        accentColor: "indigo",
        itemSingular: "card",
        itemPlural: "cards",
        visualPack: "cyber-circuit",
      },
      config: {
        deckLabel: "Deck",
        buckets: [
          { id: "prime", label: "Prime" },
          { id: "comp", label: "Composite" },
        ],
        items: [
          { id: "i7", label: "7" },
          { id: "i9", label: "9" },
        ],
      },
      referee: {
        requiresBoardGoal: true,
        strikeScaffoldAction: "HIGHLIGHT_MISPLACED_ITEMS",
        misconceptionTriggers: [
          {
            id: "odd-trap",
            when: { type: "ITEM_IN_BUCKET", itemId: "i9", bucketId: "prime" },
            fallbackSpeech: "Nine is odd, but three times three is nine.",
            coachNote: "Odd != Prime",
            visualAction: "NONE",
          },
        ],
        boardGoal: {
          type: "EXACT_BUCKET_ITEMS",
          mapping: { prime: ["i7"], comp: ["i9"] },
        },
      },
      playbook: makeDefaultPlaybook(),
    },
    {
      id: "s-numline",
      stageNumber: 2,
      tabLabel: "Line",
      title: "2. Number Line",
      subtitle: "Place half",
      primitive: "SEQUENCE_TRACK",
      theme: {
        badgeEmoji: "🚀",
        badgeLabel: "Track",
        accentColor: "sky",
        itemSingular: "pin",
        itemPlural: "pins",
        visualPack: "space-station",
      },
      config: {
        layoutMode: "NUMBER_LINE",
        trackLabel: "0 to 1",
        min: 0,
        max: 1,
        step: 0.25,
        tickFormat: "fraction",
        pins: [{ id: "p1", label: "1/2", initialValue: 0 }],
      },
      referee: {
        requiresBoardGoal: true,
        strikeScaffoldAction: "SHOW_SEQUENCE_HINTS",
        misconceptionTriggers: [],
        boardGoal: { type: "TARGET_LINE_POSITIONS", targets: { p1: 0.5 } },
      },
      playbook: makeDefaultPlaybook(),
    },
    {
      id: "s-boss",
      stageNumber: 3,
      tabLabel: "Boss",
      title: "3. Boss Debug",
      subtitle: "Fix claim",
      primitive: "BOSS_ERROR_WHITEBOARD",
      theme: {
        badgeEmoji: "🤖",
        badgeLabel: "Boss",
        accentColor: "rose",
        itemSingular: "claim",
        itemPlural: "claims",
        visualPack: "dojo-arena",
      },
      config: {
        bossName: "Logic Bot",
        bossEmoji: "🤖",
        flawedEquation: "All odd numbers are prime",
        fixedEquation: "9 is odd and composite (3 x 3)",
        hintClueText: "Try dividing 9 by 3.",
      },
      referee: {
        requiresBoardGoal: false,
        strikeScaffoldAction: "SHOW_MATH_BOT_KNIFE_HINT",
        misconceptionTriggers: [],
        boardGoal: { type: "ERROR_WHITEBOARD_FIXED", requirePieceSliced: false },
      },
      playbook: makeDefaultPlaybook({
        masteryVisualAction: "FIX_MATH_BOT_WHITEBOARD",
        masteryAdvanceStage: false,
      }),
    },
  ]);

  const parsed = parseCartridge(raw);
  assert.equal(parsed.success, true, parsed.success ? "" : parsed.errors.join("; "));
  const c = (parsed as { success: true; data: TutorCartridge }).data;

  // Grounding notice check (ISSUE-001)
  const bucketState = createInitialPrimitiveState(c.stages[0]);
  const summary = serializeStageStateForAI(c.stages[0], bucketState);
  assert.ok(summary.includes("[Screen Visuals:"));

  // Misconception & solved check
  if (bucketState.primitive === "BUCKET_CLASSIFIER") {
    const trapBoard = {
      ...bucketState,
      placements: { i7: "prime", i9: "prime" },
    };
    const trapRef = evaluateReferee(c.stages[0], trapBoard);
    assert.equal(trapRef.activeMisconception?.id, "odd-trap");

    const solvedBoard = {
      ...bucketState,
      placements: { i7: "prime", i9: "comp" },
    };
    const solvedRef = evaluateReferee(c.stages[0], solvedBoard);
    assert.equal(solvedRef.boardGoalReached, true);
  }
});

// ---------------------------------------------------------------------------
// 3. Phase 6A.5: Deterministic Key 2 (MULTIPLE_CHOICE & SHORT_INPUT)
// ---------------------------------------------------------------------------
test("Phase 6A.5: Deterministic Key 2 MULTIPLE_CHOICE and SHORT_INPUT normalizer", () => {
  const raw = makeBaseCartridge([
    {
      id: "s-mc",
      stageNumber: 1,
      tabLabel: "MC",
      title: "1. MC Check",
      subtitle: "Hinge",
      primitive: "BOSS_ERROR_WHITEBOARD",
      theme: {
        badgeEmoji: "🍕",
        badgeLabel: "Kitchen",
        accentColor: "amber",
        itemSingular: "piece",
        itemPlural: "pieces",
      },
      config: {
        flawedEquation: "1/2 = 1/4",
        fixedEquation: "1/2 = 2/4",
      },
      referee: {
        requiresBoardGoal: false,
        boardGoal: { type: "ERROR_WHITEBOARD_FIXED", requirePieceSliced: false },
      },
      playbook: makeDefaultPlaybook({
        masteryCheck: {
          type: "MULTIPLE_CHOICE",
          options: [
            { id: "a", label: "Two fourths equals one half", isCorrect: true },
            { id: "b", label: "Four is bigger than two", isCorrect: false, trapId: "trap-1" },
          ],
        },
      }),
    },
    {
      id: "s-short",
      stageNumber: 2,
      tabLabel: "Short",
      title: "2. Short Input",
      subtitle: "Equivalence",
      primitive: "BOSS_ERROR_WHITEBOARD",
      theme: {
        badgeEmoji: "🍕",
        badgeLabel: "Kitchen",
        accentColor: "amber",
        itemSingular: "piece",
        itemPlural: "pieces",
      },
      config: {
        flawedEquation: "0.5 = 1/3",
        fixedEquation: "0.5 = 1/2",
      },
      referee: {
        requiresBoardGoal: false,
        boardGoal: { type: "ERROR_WHITEBOARD_FIXED", requirePieceSliced: false },
      },
      playbook: makeDefaultPlaybook({
        masteryCheck: {
          type: "SHORT_INPUT",
          acceptedValues: ["1/2", "0.5"],
          numericEquivalent: 0.5,
          escalateToLLMOnMiss: true,
        },
      }),
    },
  ]);

  const parsed = parseCartridge(raw);
  assert.equal(parsed.success, true);
  const c = (parsed as { success: true; data: TutorCartridge }).data;

  const wrongMc = evaluateKey2Deterministic(c.stages[0], { optionId: "b" }, 0);
  assert.equal(wrongMc.passed, false);
  assert.equal(wrongMc.handled, true);

  const rightMc = evaluateKey2Deterministic(c.stages[0], { optionId: "a" }, 1);
  assert.equal(rightMc.passed, true);
  assert.equal(rightMc.advanceStage, true);

  const fracShort = evaluateKey2Deterministic(c.stages[1], { text: "2/4" }, 0);
  assert.equal(fracShort.passed, true);
  assert.equal(fracShort.handled, true);
});

// ---------------------------------------------------------------------------
// 4. Phase 6B: NODE_TREE_BUILDER & HOTSPOT_CANVAS
// ---------------------------------------------------------------------------
test("Phase 6B: NODE_TREE_BUILDER and HOTSPOT_CANVAS validation + referee", () => {
  const validRaw = makeBaseCartridge([
    {
      id: "s-factor",
      stageNumber: 1,
      tabLabel: "Factor",
      title: "1. Factor 24",
      subtitle: "Prime tree",
      primitive: "NODE_TREE_BUILDER",
      theme: {
        badgeEmoji: "🌿",
        badgeLabel: "Tree",
        accentColor: "emerald",
        itemSingular: "node",
        itemPlural: "nodes",
        visualPack: "nature-field",
      },
      config: { layoutMode: "FACTOR_TREE", treeLabel: "Factor 24", rootValue: 24 },
      referee: {
        requiresBoardGoal: true,
        boardGoal: { type: "VALID_PRIME_FACTORIZATION" },
      },
      playbook: makeDefaultPlaybook(),
    },
    {
      id: "s-hotspot",
      stageNumber: 2,
      tabLabel: "Cell",
      title: "2. Plant Cell",
      subtitle: "Label organelles",
      primitive: "HOTSPOT_CANVAS",
      theme: {
        badgeEmoji: "🧬",
        badgeLabel: "Bio",
        accentColor: "emerald",
        itemSingular: "label",
        itemPlural: "labels",
        visualPack: "nature-field",
      },
      config: {
        templateId: "plant-cell",
        canvasLabel: "Plant Cell",
        labels: [
          { id: "lbl-nuc", text: "Nucleus" },
          { id: "lbl-chl", text: "Chloroplast" },
        ],
      },
      referee: {
        requiresBoardGoal: true,
        misconceptionTriggers: [
          {
            id: "swap",
            when: { type: "LABEL_ON_ANCHOR", labelId: "lbl-nuc", anchorId: "chloroplast" },
            fallbackSpeech: "Green ovals make food—look for the purple control center.",
            coachNote: "Nucleus vs Chloroplast",
            visualAction: "NONE",
          },
        ],
        boardGoal: {
          type: "ALL_PINS_MATCHED",
          matches: { nucleus: "lbl-nuc", chloroplast: "lbl-chl" },
        },
      },
      playbook: makeDefaultPlaybook(),
    },
  ]);

  const parsed = parseCartridge(validRaw);
  assert.equal(parsed.success, true, parsed.success ? "" : parsed.errors.join("; "));

  // Prime rootValue rejection
  const primeRootRaw = makeBaseCartridge([
    {
      ...(validRaw.stages as Record<string, unknown>[])[0],
      config: { layoutMode: "FACTOR_TREE", treeLabel: "Factor 17", rootValue: 17 },
    },
  ]);
  const badPrime = parseCartridge(primeRootRaw);
  assert.equal(badPrime.success, false);

  // Invalid anchorId rejection
  const badAnchorRaw = makeBaseCartridge([
    {
      ...(validRaw.stages as Record<string, unknown>[])[1],
      referee: {
        requiresBoardGoal: true,
        boardGoal: {
          type: "ALL_PINS_MATCHED",
          matches: { "mitochondria-invalid": "lbl-nuc" },
        },
      },
    },
  ]);
  const badAnchor = parseCartridge(badAnchorRaw);
  assert.equal(badAnchor.success, false);
});

// ---------------------------------------------------------------------------
// 5. Phase 7A: Stage 0 Concept Theater (All 8 templates + negative checks)
// ---------------------------------------------------------------------------
test("Phase 7A: All 8 Stage 0 AI_STORYBOARD templates + 45s..300s bounds pass", () => {
  const stageOne = {
    id: "s-1",
    stageNumber: 1,
    tabLabel: "Boss",
    title: "1. Practice",
    subtitle: "Check concept",
    primitive: "BOSS_ERROR_WHITEBOARD",
    theme: {
      badgeEmoji: "🎬",
      badgeLabel: "Studio",
      accentColor: "indigo",
      itemSingular: "claim",
      itemPlural: "claims",
      visualPack: "space-station",
    },
    config: { flawedEquation: "1/2 = 1/4", fixedEquation: "1/2 = 2/4" },
    referee: {
      requiresBoardGoal: false,
      boardGoal: { type: "ERROR_WHITEBOARD_FIXED", requirePieceSliced: false },
    },
    playbook: makeDefaultPlaybook(),
  };

  const fullIntro = {
    type: "AI_STORYBOARD",
    title: "Visual Concepts Tour",
    estimatedSeconds: 45,
    visualPack: "space-station",
    beats: [
      {
        id: "b1",
        headline: "Core Idea",
        narration: "Fractions show equal parts of one whole object.",
        durationSec: 12,
        visual: {
          type: "CONCEPT_CALLOUT",
          heroText: "Equal Parts",
          heroEmoji: "🍕",
          callouts: [
            { id: "c1", title: "Top", detail: "Parts you count", tone: "info" },
          ],
        },
      },
      {
        id: "b2",
        headline: "Myth vs Fact",
        narration: "A bigger bottom number actually means smaller pieces.",
        durationSec: 15,
        visual: {
          type: "COMPARE_CARDS",
          variant: "myth-vs-fact",
          left: { title: "Myth", heroValue: "1/8 > 1/2", points: ["8 is larger"] },
          right: { title: "Fact", heroValue: "1/2 > 1/8", points: ["Fewer cuts = bigger slice"] },
          takeaway: "More cuts make smaller slices!",
        },
      },
      {
        id: "b3",
        headline: "Slice Models",
        narration: "One half covers the exact same amount as two fourths.",
        durationSec: 15,
        visual: {
          type: "FRACTION_SLICE_DEMO",
          shape: "circle",
          models: [
            { label: "One Half", numerator: 1, denominator: 2, color: "indigo" },
            { label: "Two Fourths", numerator: 2, denominator: 4, color: "emerald", highlightSplitFrom: 2 },
          ],
          equalityNote: "1/2 = 2/4",
        },
      },
      {
        id: "b4",
        headline: "Factor Split",
        narration: "We can split twenty-four down into prime numbers.",
        durationSec: 15,
        visual: {
          type: "TREE_SPLIT_DEMO",
          mode: "FACTOR_TREE",
          rootLabel: "24",
          rootValue: 24,
          nodes: [
            { id: "r", parentId: null, label: "24", value: 24 },
            { id: "l", parentId: "r", label: "4", value: 4 },
            { id: "ri", parentId: "r", label: "6", value: 6 },
            { id: "l1", parentId: "l", label: "2", value: 2, isLeafHighlight: true },
            { id: "l2", parentId: "l", label: "2", value: 2, isLeafHighlight: true },
            { id: "r1", parentId: "ri", label: "2", value: 2, isLeafHighlight: true },
            { id: "r2", parentId: "ri", label: "3", value: 3, isLeafHighlight: true },
          ],
        },
      },
      {
        id: "b5",
        headline: "Number Line Hops",
        narration: "Start at zero and hop one-half of the way to one.",
        durationSec: 15,
        visual: {
          type: "NUMBER_LINE_DEMO",
          min: 0,
          max: 1,
          step: 0.25,
          tickFormat: "fraction",
          markers: [{ value: 0.5, label: "1/2", emoji: "🚀" }],
          hops: [{ from: 0, to: 0.5, label: "+1/2" }],
        },
      },
      {
        id: "b6",
        headline: "Coordinate Walk",
        narration: "Walk two steps across X first, then climb three up Y.",
        durationSec: 15,
        visual: {
          type: "COORDINATE_WALK",
          maxGrid: 5,
          point: { x: 2, y: 3, label: "(2, 3)", emoji: "⭐" },
        },
      },
      {
        id: "b7",
        headline: "Process Timeline",
        narration: "First read the problem, next align sizes, then combine.",
        durationSec: 15,
        visual: {
          type: "TIMELINE_STEP_DEMO",
          steps: [
            { id: "t1", badge: "Step 1", title: "Compare", detail: "Check denominators" },
            { id: "t2", badge: "Step 2", title: "Align", detail: "Slice to match" },
          ],
        },
      },
      {
        id: "b8",
        headline: "Plant Cell Tour",
        narration: "Notice the purple nucleus and green chloroplasts inside the cell.",
        durationSec: 15,
        visual: {
          type: "DIAGRAM_SPOTLIGHT",
          templateId: "plant-cell",
          spotlights: [
            { anchorId: "nucleus", label: "Nucleus", detail: "Control center" },
            { anchorId: "chloroplast", label: "Chloroplast", detail: "Makes food" },
          ],
        },
      },
    ],
  };

  const parsed = parseCartridge(makeBaseCartridge([stageOne], fullIntro));
  assert.equal(parsed.success, true, parsed.success ? "" : parsed.errors.join("; "));

  // Scripted fallback stays intact with introLesson present
  const c = (parsed as { success: true; data: TutorCartridge }).data;
  const board = createInitialPrimitiveState(c.stages[0]);
  const ref = evaluateReferee(c.stages[0], board);
  const turn = evaluateDataDrivenScriptedTurn(c, c.stages[0], board, ref, "because 2/4 is same size", "NONE", 0);
  assert.ok(turn.speech.length > 0);
});

test("Phase 7A: Rejects invalid introLesson bounds, duplicate beat IDs, bad math trees, and invalid anchors", () => {
  const stageOne = {
    id: "s-1",
    stageNumber: 1,
    tabLabel: "Boss",
    title: "1. Practice",
    subtitle: "Check",
    primitive: "BOSS_ERROR_WHITEBOARD",
    theme: {
      badgeEmoji: "🎬",
      badgeLabel: "Studio",
      accentColor: "indigo",
      itemSingular: "claim",
      itemPlural: "claims",
    },
    config: { flawedEquation: "1 = 2", fixedEquation: "1 = 1" },
    referee: {
      requiresBoardGoal: false,
      boardGoal: { type: "ERROR_WHITEBOARD_FIXED", requirePieceSliced: false },
    },
    playbook: makeDefaultPlaybook(),
  };

  const baseBeat = (id: string, visual: unknown) => ({
    id,
    headline: "Beat",
    narration: "Short narration for test beat.",
    durationSec: 15,
    visual,
  });

  const validBeat = baseBeat("ok-1", {
    type: "CONCEPT_CALLOUT",
    heroText: "Test",
    callouts: [{ id: "c1", title: "A", detail: "B" }],
  });

  // Too short estimatedSeconds (< 30) and > 300
  for (const badSec of [20, 301]) {
    const res = parseCartridge(
      makeBaseCartridge([stageOne], {
        type: "AI_STORYBOARD",
        title: "Bad Seconds",
        estimatedSeconds: badSec,
        beats: [validBeat, baseBeat("ok-2", validBeat.visual), baseBeat("ok-3", validBeat.visual)],
      })
    );
    assert.equal(res.success, false, `Expected failure for estimatedSeconds=${badSec}`);
  }

  // Duplicate beat id
  const dupRes = parseCartridge(
    makeBaseCartridge([stageOne], {
      type: "AI_STORYBOARD",
      title: "Dup Beat",
      estimatedSeconds: 60,
      beats: [validBeat, baseBeat("ok-1", validBeat.visual), baseBeat("ok-3", validBeat.visual)],
    })
  );
  assert.equal(dupRes.success, false);

  // Bad FACTOR_TREE product (4 * 5 != 24)
  const badTreeRes = parseCartridge(
    makeBaseCartridge([stageOne], {
      type: "AI_STORYBOARD",
      title: "Bad Tree",
      estimatedSeconds: 60,
      beats: [
        validBeat,
        baseBeat("ok-2", validBeat.visual),
        baseBeat("bad-tree", {
          type: "TREE_SPLIT_DEMO",
          mode: "FACTOR_TREE",
          rootLabel: "24",
          rootValue: 24,
          nodes: [
            { id: "r", parentId: null, label: "24", value: 24 },
            { id: "a", parentId: "r", label: "4", value: 4 },
            { id: "b", parentId: "r", label: "5", value: 5 },
          ],
        }),
      ],
    })
  );
  assert.equal(badTreeRes.success, false);

  // Bad DIAGRAM_SPOTLIGHT anchor
  const badSpotlightRes = parseCartridge(
    makeBaseCartridge([stageOne], {
      type: "AI_STORYBOARD",
      title: "Bad Anchor",
      estimatedSeconds: 60,
      beats: [
        validBeat,
        baseBeat("ok-2", validBeat.visual),
        baseBeat("bad-anchor", {
          type: "DIAGRAM_SPOTLIGHT",
          templateId: "plant-cell",
          spotlights: [{ anchorId: "non-existent-organelle", label: "Oops" }],
        }),
      ],
    })
  );
  assert.equal(badSpotlightRes.success, false);
});

// ---------------------------------------------------------------------------
// 6. Phase 7B: Stage 0 HUMAN_VIDEO (YouTube Embedding + Clip Validation)
// ---------------------------------------------------------------------------
test("Phase 7B: HUMAN_VIDEO parses YouTube URLs (watch, youtu.be, shorts) and rejects unsafe URLs/clips", () => {
  const stageOne = {
    id: "s-1",
    stageNumber: 1,
    tabLabel: "Boss",
    title: "1. Practice",
    subtitle: "Check",
    primitive: "BOSS_ERROR_WHITEBOARD",
    theme: {
      badgeEmoji: "🎬",
      badgeLabel: "Studio",
      accentColor: "indigo",
      itemSingular: "claim",
      itemPlural: "claims",
    },
    config: { flawedEquation: "1 = 2", fixedEquation: "1 = 1" },
    referee: {
      requiresBoardGoal: false,
      boardGoal: { type: "ERROR_WHITEBOARD_FIXED", requirePieceSliced: false },
    },
    playbook: makeDefaultPlaybook(),
  };

  for (const ytUrl of [
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://youtu.be/dQw4w9WgXcQ?t=45",
    "https://www.youtube.com/shorts/dQw4w9WgXcQ",
    "https://example.com/lessons/fractions.mp4",
  ]) {
    const res = parseCartridge(
      makeBaseCartridge([stageOne], {
        type: "HUMAN_VIDEO",
        title: "Watch Fraction Intro",
        estimatedSeconds: 90,
        visualPack: "space-station",
        videoUrl: ytUrl,
        startSec: 15,
        endSec: 105,
        coachPrompt: "Watch this quick clip, then tap Start Practice!",
        keyTakeaways: ["Denominators count total equal parts"],
      })
    );
    assert.equal(res.success, true, `${ytUrl} failed: ${res.success ? "" : res.errors.join("; ")}`);
  }

  // Normalization checks
  const ytParsed = parseIntroVideoUrl("https://youtu.be/dQw4w9WgXcQ?t=1m30s", {
    captionsOn: true,
  });
  assert.equal(ytParsed.ok, true);
  if (ytParsed.ok && ytParsed.value.kind === "YOUTUBE") {
    assert.ok(ytParsed.value.embedUrl.startsWith("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"));
    assert.ok(ytParsed.value.embedUrl.includes("start=90"));
    assert.ok(ytParsed.value.embedUrl.includes("cc_load_policy=1"));
  }

  // Invalid clip bounds (endSec <= startSec)
  const badClipRes = parseCartridge(
    makeBaseCartridge([stageOne], {
      type: "HUMAN_VIDEO",
      title: "Bad Clip",
      estimatedSeconds: 60,
      videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      startSec: 90,
      endSec: 45,
    })
  );
  assert.equal(badClipRes.success, false);

  // Reject unsafe javascript: or unallowlisted domains
  for (const badUrl of [
    "javascript:alert(1)",
    "https://evil-iframe.example.com/embed/123",
    "https://www.youtube.com/watch?v=too_short",
  ]) {
    const badRes = parseCartridge(
      makeBaseCartridge([stageOne], {
        type: "HUMAN_VIDEO",
        title: "Bad URL",
        estimatedSeconds: 60,
        videoUrl: badUrl,
      })
    );
    assert.equal(badRes.success, false, `Expected failure for ${badUrl}`);
  }
});

// ---------------------------------------------------------------------------
// 7. Phase 7C: Stage 0 Interactive Q&A, Video Chapters & Comprehension Check
// ---------------------------------------------------------------------------
test("Phase 7C: HUMAN_VIDEO chapters, comprehensionCheck, and buildIntroSystemPrompt grounding", () => {
  const stageOne = {
    id: "s-1",
    stageNumber: 1,
    tabLabel: "Boss",
    title: "1. Practice",
    subtitle: "Check",
    primitive: "BOSS_ERROR_WHITEBOARD",
    theme: {
      badgeEmoji: "🎬",
      badgeLabel: "Studio",
      accentColor: "indigo",
      itemSingular: "claim",
      itemPlural: "claims",
    },
    config: { flawedEquation: "1 = 2", fixedEquation: "1 = 1" },
    referee: {
      requiresBoardGoal: false,
      boardGoal: { type: "ERROR_WHITEBOARD_FIXED", requirePieceSliced: false },
    },
    playbook: makeDefaultPlaybook(),
  };

  const parsed = parseCartridge(
    makeBaseCartridge([stageOne], {
      type: "HUMAN_VIDEO",
      title: "Coordinate Grid Video",
      estimatedSeconds: 120,
      videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      startSec: 10,
      endSec: 130,
      chapters: [
        { label: "X-Axis First", timeSec: 15 },
        { label: "Y-Axis Second", timeSec: 65 },
      ],
      comprehensionCheck: {
        type: "MULTIPLE_CHOICE",
        options: [
          { id: "a", label: "Walk across X before climbing Y", isCorrect: true },
          { id: "b", label: "Climb Y before walking X", isCorrect: false },
        ],
      },
    })
  );
  assert.equal(parsed.success, true, parsed.success ? "" : parsed.errors.join("; "));
  const c = (parsed as { success: true; data: TutorCartridge }).data;

  // Out-of-bounds chapter rejected
  const badChapRes = parseCartridge(
    makeBaseCartridge([stageOne], {
      type: "HUMAN_VIDEO",
      title: "Bad Chapter",
      estimatedSeconds: 90,
      videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      startSec: 20,
      endSec: 100,
      chapters: [{ label: "Too Early", timeSec: 10 }],
    })
  );
  assert.equal(badChapRes.success, false);

  // Comprehension check evaluator
  if (c.introLesson?.type === "HUMAN_VIDEO" && c.introLesson.comprehensionCheck) {
    const wrong = evaluateComprehensionCheck(c.introLesson.comprehensionCheck, {
      optionId: "b",
    });
    assert.equal(wrong.handled, true);
    assert.equal(wrong.passed, false);

    const right = evaluateComprehensionCheck(c.introLesson.comprehensionCheck, {
      optionId: "a",
    });
    assert.equal(right.handled, true);
    assert.equal(right.passed, true);
  }

  // Stage 0 Q&A visual serialization + prompt builder + offline fallback
  const visualDesc = serializeIntroBeatVisual({
    type: "COORDINATE_WALK",
    maxGrid: 5,
    point: { x: 2, y: 3, label: "(2, 3)" },
    xStepLabel: "Over X",
    yStepLabel: "Up Y",
  });
  assert.ok(visualDesc.includes("(2, 3)"));

  const introCtx = {
    mode: "AI_STORYBOARD" as const,
    title: "Coordinate Grid Intro",
    beatIndex: 1,
    totalBeats: 5,
    beatHeadline: "Walk Across X First",
    beatNarration: "Start at zero and walk two steps right.",
    visualSummary: visualDesc,
  };
  const prompt = buildIntroSystemPrompt(c, introCtx);
  assert.ok(prompt.includes("Walk Across X First"));
  assert.ok(prompt.includes("STAGE 0"));

  const fallback = evaluateIntroScriptedFallback(c, introCtx);
  assert.ok(fallback.speech.includes("Start at zero"));
  assert.equal(fallback.visualAction, "NONE");
});

test("Phase 7C.5: comprehensionCheck.question, cleanChapterLabel, and video currentTimeSec prompt grounding", () => {
  const stageOne = {
    id: "s-1",
    stageNumber: 1,
    tabLabel: "Boss",
    title: "1. Practice",
    subtitle: "Check",
    primitive: "BOSS_ERROR_WHITEBOARD",
    theme: {
      badgeEmoji: "🎬",
      badgeLabel: "Studio",
      accentColor: "indigo",
      itemSingular: "claim",
      itemPlural: "claims",
    },
    config: { flawedEquation: "1 = 2", fixedEquation: "1 = 1" },
    referee: {
      requiresBoardGoal: false,
      boardGoal: { type: "ERROR_WHITEBOARD_FIXED", requirePieceSliced: false },
    },
    playbook: makeDefaultPlaybook(),
  };

  const parsed = parseCartridge(
    makeBaseCartridge([stageOne], {
      type: "HUMAN_VIDEO",
      title: "Coordinate Grid Video",
      estimatedSeconds: 120,
      videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      chapters: [{ label: "0:00 · The Origin (0, 0)", timeSec: 0 }],
      comprehensionCheck: {
        type: "MULTIPLE_CHOICE",
        question: "How do you plot (4, 1)?",
        options: [
          { id: "a", label: "4 right, then 1 up", isCorrect: true },
          { id: "b", label: "4 up, then 1 right", isCorrect: false },
        ],
      },
    })
  );
  assert.equal(parsed.success, true, parsed.success ? "" : parsed.errors.join("; "));
  const c = (parsed as { success: true; data: TutorCartridge }).data;

  if (
    c.introLesson?.type === "HUMAN_VIDEO" &&
    c.introLesson.comprehensionCheck?.type === "MULTIPLE_CHOICE"
  ) {
    assert.equal(
      c.introLesson.comprehensionCheck.question,
      "How do you plot (4, 1)?"
    );
  }

  assert.equal(cleanChapterLabel("0:00 · The Origin (0, 0)"), "The Origin (0, 0)");
  assert.equal(cleanChapterLabel("1:25 - Plotting Points"), "Plotting Points");

  const videoPrompt = buildIntroSystemPrompt(c, {
    mode: "HUMAN_VIDEO",
    title: "Coordinate Grid Video",
    currentTimeSec: 52,
    activeChapterLabel: "The Origin (0, 0)",
    keyTakeaways: ["Walk X first, then Y"],
  });
  assert.ok(videoPrompt.includes("0:52 (52s)"));
  assert.ok(videoPrompt.includes("The Origin (0, 0)"));
});

// ---------------------------------------------------------------------------
// 8. Phase 8A: Mid-Video Checkpoints & Stage 1+ Video Peek Bounds
// ---------------------------------------------------------------------------
test("Phase 8A: HUMAN_VIDEO checkpoints and stage videoPeekSec bounds validate cleanly", () => {
  const makeStage = (playbookExtra: Record<string, unknown> = {}) => ({
    id: "s-1",
    stageNumber: 1,
    tabLabel: "Boss",
    title: "1. Practice",
    subtitle: "Check",
    primitive: "BOSS_ERROR_WHITEBOARD",
    theme: {
      badgeEmoji: "🎬",
      badgeLabel: "Studio",
      accentColor: "indigo",
      itemSingular: "claim",
      itemPlural: "claims",
    },
    config: { flawedEquation: "1 = 2", fixedEquation: "1 = 1" },
    referee: {
      requiresBoardGoal: false,
      boardGoal: { type: "ERROR_WHITEBOARD_FIXED", requirePieceSliced: false },
    },
    playbook: makeDefaultPlaybook(playbookExtra),
  });

  const validRes = parseCartridge(
    makeBaseCartridge(
      [
        makeStage({
          videoPeekSec: 45,
          trapCards: [
            {
              id: "trap-1",
              trap: "Swapped X and Y",
              teacherMove: "Remember to walk across X first.",
              visualAction: "NONE",
              videoPeekSec: 75,
            },
          ],
        }),
      ],
      {
        type: "HUMAN_VIDEO",
        title: "Interactive Video Lesson",
        estimatedSeconds: 120,
        videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        startSec: 15,
        endSec: 135,
        checkpoints: [
          {
            id: "cp-1",
            timeSec: 50,
            question: "Which axis comes first?",
            options: [
              { id: "a", label: "X-axis", isCorrect: true },
              { id: "b", label: "Y-axis", isCorrect: false },
            ],
          },
        ],
      }
    )
  );
  assert.equal(validRes.success, true, validRes.success ? "" : validRes.errors.join("; "));

  // Out-of-bounds checkpoint rejected
  const badCpRes = parseCartridge(
    makeBaseCartridge([makeStage()], {
      type: "HUMAN_VIDEO",
      title: "Bad Checkpoint",
      estimatedSeconds: 90,
      videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      startSec: 20,
      endSec: 100,
      checkpoints: [
        {
          id: "cp-1",
          timeSec: 110,
          question: "Past endSec?",
          options: [
            { id: "a", label: "Yes", isCorrect: true },
            { id: "b", label: "No", isCorrect: false },
          ],
        },
      ],
    })
  );
  assert.equal(badCpRes.success, false);

  // Duplicate checkpoint ID rejected
  const dupCpRes = parseCartridge(
    makeBaseCartridge([makeStage()], {
      type: "HUMAN_VIDEO",
      title: "Dup Checkpoint",
      estimatedSeconds: 90,
      videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      startSec: 10,
      endSec: 120,
      checkpoints: [
        {
          id: "cp-1",
          timeSec: 30,
          question: "Q1?",
          options: [
            { id: "a", label: "A", isCorrect: true },
            { id: "b", label: "B", isCorrect: false },
          ],
        },
        {
          id: "cp-1",
          timeSec: 60,
          question: "Q2?",
          options: [
            { id: "a", label: "A", isCorrect: true },
            { id: "b", label: "B", isCorrect: false },
          ],
        },
      ],
    })
  );
  assert.equal(dupCpRes.success, false);

  // Out-of-bounds trapCard videoPeekSec rejected
  const badPeekRes = parseCartridge(
    makeBaseCartridge(
      [
        makeStage({
          trapCards: [
            {
              id: "trap-1",
              trap: "Mistake",
              teacherMove: "Hint",
              visualAction: "NONE",
              videoPeekSec: 200,
            },
          ],
        }),
      ],
      {
        type: "HUMAN_VIDEO",
        title: "Bad Peek",
        estimatedSeconds: 90,
        videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        startSec: 10,
        endSec: 120,
      }
    )
  );
  assert.equal(badPeekRes.success, false);
});

// ---------------------------------------------------------------------------
// Phase 9: Learning Tracks, public/content/ Catalog, PDF Safety & Draft Precedence
// ---------------------------------------------------------------------------
test("Phase 9: Strict PDF URL validation (/content/.../*.pdf & https:// only)", () => {
  assert.equal(
    isSafePdfUrl("/content/tracks/fraction-foundations/pdfs/fraction-field-guide.pdf"),
    true
  );
  assert.equal(isSafePdfUrl("https://cdn.example.org/guides/sprint-1.pdf"), true);

  assert.equal(isSafePdfUrl("http://insecure.example.org/guide.pdf"), false);
  assert.equal(isSafePdfUrl("javascript:alert(1)"), false);
  assert.equal(isSafePdfUrl("data:application/pdf;base64,JVBERi0="), false);
  assert.equal(isSafePdfUrl("/content/../../etc/passwd.pdf"), false);
  assert.equal(isSafePdfUrl("/content/tracks/not-a-pdf.txt"), false);
  assert.equal(isSafePdfUrl("/samples/guide.pdf"), false);
});

test("Phase 9: public/content/catalog.json, Tracks, PDFs, and No Orphan Modules", () => {
  const catalogRaw = loadJson("public/content/catalog.json");
  const parsedCatalog = parseTrackCatalogIndex(catalogRaw);
  assert.equal(
    parsedCatalog.success,
    true,
    parsedCatalog.success ? "" : parsedCatalog.errors.join("; ")
  );
  const catalog = (parsedCatalog as { success: true; data: TrackCatalogIndex }).data;
  assert.ok(catalog.tracks.length >= 1, "Expected at least 1 launch Track");

  // Every indexed moduleSummary resolves on disk, parses cleanly, and matches id
  const indexedModulePaths = new Set<string>();
  for (const mod of catalog.moduleSummaries) {
    const diskRel = path.join("public", mod.path.replace(/^\/+/, ""));
    assert.ok(fs.existsSync(path.join(ROOT, diskRel)), `Missing module file on disk: ${diskRel}`);
    indexedModulePaths.add(path.basename(diskRel));

    const parsedMod = parseCartridge(loadJson(diskRel));
    assert.equal(
      parsedMod.success,
      true,
      `${diskRel} failed validation: ${parsedMod.success ? "" : parsedMod.errors.join("; ")}`
    );
    const cartridge = (parsedMod as { success: true; data: TutorCartridge }).data;
    assert.equal(
      cartridge.manifest.id,
      mod.id,
      `Catalog summary id "${mod.id}" does not match manifest.id "${cartridge.manifest.id}"`
    );

    if (
      cartridge.introLesson?.type === "THEATER_BUNDLE" &&
      cartridge.introLesson.manifestUrl.startsWith("/content/")
    ) {
      const manifestDiskPath = path.join(
        ROOT,
        "public",
        cartridge.introLesson.manifestUrl.replace(/^\/+/, "")
      );
      assert.ok(
        fs.existsSync(manifestDiskPath),
        `Missing THEATER_BUNDLE manifest on disk: ${manifestDiskPath}`
      );
      const manifestParsed = parseTheaterManifest(
        JSON.parse(fs.readFileSync(manifestDiskPath, "utf8"))
      );
      assert.equal(
        manifestParsed.success,
        true,
        `${manifestDiskPath} failed validation: ${manifestParsed.success ? "" : manifestParsed.errors.join("; ")}`
      );
      if (manifestParsed.success) {
        const tm = manifestParsed.data;
        if (tm.mediaSrc.startsWith("/content/")) {
          const mediaDiskPath = path.join(
            ROOT,
            "public",
            tm.mediaSrc.replace(/^\/+/, "")
          );
          assert.ok(
            fs.existsSync(mediaDiskPath),
            `Missing THEATER_BUNDLE video on disk: ${mediaDiskPath}`
          );
        }
        if (tm.captionsVttUrl?.startsWith("/content/")) {
          const vttDiskPath = path.join(
            ROOT,
            "public",
            tm.captionsVttUrl.replace(/^\/+/, "")
          );
          assert.ok(
            fs.existsSync(vttDiskPath),
            `Missing THEATER_BUNDLE captions on disk: ${vttDiskPath}`
          );
        }
        for (const st of cartridge.stages) {
          if (st.playbook.videoPeekSec !== undefined) {
            assert.ok(
              st.playbook.videoPeekSec <= tm.durationSec,
              `${cartridge.manifest.id} stage ${st.stageNumber} videoPeekSec (${st.playbook.videoPeekSec}) exceeds manifest durationSec (${tm.durationSec})`
            );
          }
          for (const tc of st.playbook.trapCards) {
            if (tc.videoPeekSec !== undefined) {
              assert.ok(
                tc.videoPeekSec <= tm.durationSec,
                `${cartridge.manifest.id} stage ${st.stageNumber} trapCard videoPeekSec (${tc.videoPeekSec}) exceeds manifest durationSec (${tm.durationSec})`
              );
            }
          }
        }
      }
    }
  }

  // No Orphan Modules guardrail: every .tutor.json in public/content/modules/ must be indexed
  const modulesDir = path.join(ROOT, "public/content/modules");
  const diskModuleFiles = fs
    .readdirSync(modulesDir)
    .filter((f) => f.endsWith(".tutor.json"));
  for (const file of diskModuleFiles) {
    assert.ok(
      indexedModulePaths.has(file),
      `Orphan module detected in public/content/modules/${file} — add it to public/content/catalog.json`
    );
  }

  // Every Track parses and all local /content/.../*.pdf files exist & are real PDFs
  for (const track of catalog.tracks) {
    const trackCheck = parseTrackSpec(track);
    assert.equal(trackCheck.success, true);
    for (const pdf of track.pdfs) {
      if (pdf.url.startsWith("/content/")) {
        const pdfDiskPath = path.join(ROOT, "public", pdf.url.replace(/^\/+/, ""));
        assert.ok(fs.existsSync(pdfDiskPath), `Missing Track PDF on disk: ${pdfDiskPath}`);
        const header = fs.readFileSync(pdfDiskPath).subarray(0, 5).toString("utf8");
        assert.equal(header, "%PDF-", `Invalid PDF header in ${pdfDiskPath}`);
      }
    }
  }
});

test("Phase 9: Local Draft Sandbox overrides published modules & Track progress computes next step", () => {
  const catalog = (
    parseTrackCatalogIndex(loadJson("public/content/catalog.json")) as {
      success: true;
      data: TrackCatalogIndex;
    }
  ).data;

  const publishedPizza = (
    parseCartridge(
      loadJson("public/content/modules/pizza-party-fractions.tutor.json")
    ) as { success: true; data: TutorCartridge }
  ).data;

  const draftPizza: TutorCartridge = {
    ...publishedPizza,
    manifest: {
      ...publishedPizza.manifest,
      title: "Pizza Party (Edited Local Draft)",
    },
  };

  const merged = mergeCatalogAndDraftModules(catalog, [draftPizza]);
  const pizzaSummary = merged.find((m) => m.id === "pizza-party-fractions");
  assert.ok(pizzaSummary);
  assert.equal(pizzaSummary.isLocalDraft, true);
  assert.equal(pizzaSummary.hasPublishedVersion, true);
  assert.equal(pizzaSummary.title, "Pizza Party (Edited Local Draft)");

  const resolved = resolveModulePriority(
    "pizza-party-fractions",
    [draftPizza],
    [],
    publishedPizza
  );
  assert.equal(resolved?.manifest.title, "Pizza Party (Edited Local Draft)");

  // Non-playtest published launch ignores stale localStorage drafts when published exists
  const resolvedPreferPublished = resolveModulePriority(
    "pizza-party-fractions",
    [draftPizza],
    [],
    publishedPizza,
    { preferPublished: true }
  );
  assert.equal(resolvedPreferPublished?.manifest.title, publishedPizza.manifest.title);

  const mergedPreferPublished = mergeCatalogAndDraftModules(
    catalog,
    [draftPizza],
    undefined,
    undefined,
    { preferPublished: true }
  );
  const pubPizzaSummary = mergedPreferPublished.find(
    (m) => m.id === "pizza-party-fractions"
  );
  assert.equal(pubPizzaSummary?.isLocalDraft, false);
  assert.equal(pubPizzaSummary?.title, publishedPizza.manifest.title);

  const progress = computeTrackProgress(catalog.tracks[0], merged);
  assert.equal(progress.totalCount, catalog.tracks[0].moduleIds.length);
  assert.equal(progress.nextModuleId, catalog.tracks[0].moduleIds[0]);
});

test("Phase 9.5: completedStageIds backward compatibility, smart resume & skip-safe completion", () => {
  const catalog = (
    parseTrackCatalogIndex(loadJson("public/content/catalog.json")) as {
      success: true;
      data: TrackCatalogIndex;
    }
  ).data;
  const oranges = (
    parseCartridge(loadJson("public/content/modules/oranges.tutor.json")) as {
      success: true;
      data: TutorCartridge;
    }
  ).data;
  const track = catalog.tracks[0];
  const baseProfile = createDefaultSeedProfiles()[0];

  // Backward-compatible legacy progress without completedStageIds
  const legacyParsed = ModuleProgressSchema.parse({
    cartridgeId: "oranges",
    highestStageReached: 2,
    completed: false,
    cleanCompletion: false,
    lastPlayedAt: new Date().toISOString(),
  });
  assert.deepEqual(legacyParsed.completedStageIds, []);

  // Untouched profile resumes at Step 1, Stage 1
  const untouchedTrack = getNextUncompletedModuleId(track, baseProfile);
  assert.equal(untouchedTrack.moduleId, track.moduleIds[0]);
  assert.equal(untouchedTrack.isComplete, false);
  assert.equal(getResumeStageNumber(oranges, baseProfile), oranges.stages[0].stageNumber);

  // Stage 1 done -> resumes directly at Stage 2
  const stage1DoneProfile = {
    ...baseProfile,
    moduleProgress: {
      oranges: {
        cartridgeId: "oranges",
        highestStageReached: 2,
        completedStageIds: [oranges.stages[0].id],
        completed: false,
        cleanCompletion: false,
        lastPlayedAt: new Date().toISOString(),
      },
    },
  };
  assert.equal(
    getResumeStageNumber(oranges, stage1DoneProfile),
    oranges.stages[1].stageNumber
  );

  // Stage 1 skipped & Stage 2 done -> resumes at Stage 1 (first uncompleted)
  const skippedStage1Profile = {
    ...baseProfile,
    moduleProgress: {
      oranges: {
        cartridgeId: "oranges",
        highestStageReached: 3,
        completedStageIds: [oranges.stages[1].id],
        completed: false,
        cleanCompletion: false,
        lastPlayedAt: new Date().toISOString(),
      },
    },
  };
  assert.equal(
    getResumeStageNumber(oranges, skippedStage1Profile),
    oranges.stages[0].stageNumber
  );

  // Step 1 completed -> Track resumes at Step 2
  const step1DoneProfile = {
    ...baseProfile,
    moduleProgress: {
      [track.moduleIds[0]]: {
        cartridgeId: track.moduleIds[0],
        highestStageReached: 3,
        completedStageIds: oranges.stages.map((s) => s.id),
        completed: true,
        cleanCompletion: true,
        lastPlayedAt: new Date().toISOString(),
      },
    },
  };
  const step2Resume = getNextUncompletedModuleId(track, step1DoneProfile);
  assert.equal(step2Resume.moduleId, track.moduleIds[1]);
  assert.equal(step2Resume.stepIndex, 1);
  assert.equal(step2Resume.completedCount, 1);
  assert.equal(step2Resume.isComplete, false);

  // Completed module clicked for Redo starts back at Stage 1
  assert.equal(
    getResumeStageNumber(oranges, step1DoneProfile),
    oranges.stages[0].stageNumber
  );

  // All Track steps completed -> isComplete true & Redo points to Step 1
  const allDoneProgress: Record<string, typeof legacyParsed> = {};
  for (const id of track.moduleIds) {
    allDoneProgress[id] = {
      cartridgeId: id,
      highestStageReached: 3,
      completedStageIds: [],
      completed: true,
      cleanCompletion: true,
      lastPlayedAt: new Date().toISOString(),
    };
  }
  const fullTrack = getNextUncompletedModuleId(track, {
    ...baseProfile,
    moduleProgress: allDoneProgress,
  });
  assert.equal(fullTrack.isComplete, true);
  assert.equal(fullTrack.moduleId, track.moduleIds[0]);
});

test("Phase 9.7: Per-child assignedTrackIds backward compatibility, filtering & activeTrackId fallback", () => {
  const catalog = (
    parseTrackCatalogIndex(loadJson("public/content/catalog.json")) as {
      success: true;
      data: TrackCatalogIndex;
    }
  ).data;
  const baseTrack = catalog.tracks[0];
  const secondTrack = parseTrackSpec({
    schemaVersion: "1.0",
    format: "skill-sprint",
    manifest: {
      ...baseTrack.manifest,
      id: "decimals-sprint",
      title: "Decimals Sprint",
    },
    moduleIds: [baseTrack.moduleIds[0]],
    pdfs: [],
  });
  assert.equal(secondTrack.success, true);
  const twoTracks = [
    baseTrack,
    (secondTrack as { success: true; data: typeof baseTrack }).data,
  ];
  const allIds = twoTracks.map((t) => t.manifest.id);

  // Backward-compatible legacy profile without assignedTrackIds sees all published tracks
  const seed = createDefaultSeedProfiles()[0];
  const parsedSeed = ChildProfileSchema.parse(seed);
  assert.equal(parsedSeed.assignedTrackIds, undefined);
  assert.equal(getAssignedTracksForProfile(twoTracks, parsedSeed).length, 2);
  assert.equal(
    resolveProfileActiveTrack(twoTracks, parsedSeed)?.manifest.id,
    baseTrack.manifest.id
  );

  // Unassigning the first track scopes child strictly to the second track and updates activeTrackId
  const afterRemoveFirst = applyTrackAssignment(
    parsedSeed,
    baseTrack.manifest.id,
    allIds,
    false
  );
  assert.deepEqual(afterRemoveFirst.assignedTrackIds, ["decimals-sprint"]);
  assert.equal(afterRemoveFirst.activeTrackId, "decimals-sprint");
  assert.deepEqual(
    getAssignedTracksForProfile(twoTracks, afterRemoveFirst).map(
      (t) => t.manifest.id
    ),
    ["decimals-sprint"]
  );
  assert.equal(
    resolveProfileActiveTrack(twoTracks, afterRemoveFirst)?.manifest.id,
    "decimals-sprint"
  );

  // Unassigning remaining track leaves empty [] and resolves activeTrack to null
  const afterRemoveAll = applyTrackAssignment(
    afterRemoveFirst,
    "decimals-sprint",
    allIds,
    false
  );
  assert.deepEqual(afterRemoveAll.assignedTrackIds, []);
  assert.equal(afterRemoveAll.activeTrackId, undefined);
  assert.equal(getAssignedTracksForProfile(twoTracks, afterRemoveAll).length, 0);
  assert.equal(resolveProfileActiveTrack(twoTracks, afterRemoveAll), null);

  // Re-assigning restores access and sets activeTrackId
  const afterReassign = applyTrackAssignment(
    afterRemoveAll,
    baseTrack.manifest.id,
    allIds,
    true
  );
  assert.deepEqual(afterReassign.assignedTrackIds, [baseTrack.manifest.id]);
  assert.equal(afterReassign.activeTrackId, baseTrack.manifest.id);
  assert.equal(
    resolveProfileActiveTrack(twoTracks, afterReassign)?.manifest.id,
    baseTrack.manifest.id
  );
});

test("Phase 9.8: Track Sandbox merge, compose/reorder, catalog export & profile cleanup", () => {
  const catalog = (
    parseTrackCatalogIndex(loadJson("public/content/catalog.json")) as {
      success: true;
      data: TrackCatalogIndex;
    }
  ).data;
  const baseTrack = catalog.tracks[0];
  const oranges = (
    parseCartridge(loadJson("public/content/modules/oranges.tutor.json")) as {
      success: true;
      data: TutorCartridge;
    }
  ).data;

  // Create a local-only draft module not yet in public/content
  const standaloneDraft: TutorCartridge = {
    ...oranges,
    manifest: {
      ...oranges.manifest,
      id: "custom-standalone-lab",
      title: "Custom Standalone Lab",
    },
  };

  // Upsert a brand-new local Track referencing the local draft module
  const emptySandbox = createEmptyTrackSandbox();
  const createdRes = upsertSandboxTrackInState(
    {
      schemaVersion: "1.0",
      format: "skill-sprint",
      manifest: {
        id: "admin-custom-sprint",
        title: "Admin Custom Sprint",
        description: "Created locally in the Admin Console.",
        icon: "🚀",
        gradeLevel: "5th Grade",
        subject: "Math",
        tags: ["custom"],
      },
      moduleIds: ["custom-standalone-lab", "oranges"],
      pdfs: [],
    },
    emptySandbox
  );
  assert.equal(createdRes.success, true);
  if (!createdRes.success) return;

  // Compose & reorder helpers
  const added = addModuleToTrackSpec(createdRes.track, "bars");
  assert.deepEqual(added.moduleIds, ["custom-standalone-lab", "oranges", "bars"]);
  const movedUp = moveModuleInTrackSpec(added, 2, -1);
  assert.deepEqual(movedUp.moduleIds, ["custom-standalone-lab", "bars", "oranges"]);
  const removed = removeModuleFromTrackSpec(movedUp, "bars");
  assert.deepEqual(removed.moduleIds, ["custom-standalone-lab", "oranges"]);

  // Merge published + local Track sandbox
  const mergedEntries = mergeTracksWithSandbox(catalog.tracks, createdRes.sandbox);
  assert.equal(mergedEntries.length, catalog.tracks.length + 1);
  assert.equal(mergedEntries[0].source, "published");
  assert.equal(
    mergedEntries.find((e) => e.track.manifest.id === "admin-custom-sprint")?.source,
    "local_draft"
  );

  // Module Track memberships distinguish Track-assigned vs Standalone
  const memberships = getTrackMembershipsForModules(
    mergedEntries.map((e) => e.track)
  );
  assert.equal(memberships["oranges"].length, 2);
  assert.equal(memberships["custom-standalone-lab"].length, 1);
  assert.equal(memberships["unassigned-mod"], undefined);

  // Override published Track locally
  const overriddenRes = upsertSandboxTrackInState(
    {
      ...baseTrack,
      manifest: {
        ...baseTrack.manifest,
        title: "Fraction Foundations (Local Override)",
      },
    },
    createdRes.sandbox
  );
  assert.equal(overriddenRes.success, true);
  if (!overriddenRes.success) return;

  const afterOverride = mergeTracksWithSandbox(
    catalog.tracks,
    overriddenRes.sandbox
  );
  assert.equal(afterOverride[0].source, "local_override");
  assert.equal(
    afterOverride[0].track.manifest.title,
    "Fraction Foundations (Local Override)"
  );

  // Export catalog.json validates cleanly and detects local-only draft modules
  const mergedSummaries = mergeCatalogAndDraftModules(catalog, [standaloneDraft]);
  const exported = buildExportableCatalogIndex(
    afterOverride.map((e) => e.track),
    mergedSummaries
  );
  assert.deepEqual(exported.validationErrors, []);
  assert.deepEqual(exported.localOnlyModuleIds, ["custom-standalone-lab"]);

  // Deleting a local Track removes it; deleting a published Track adds to deletedTrackIds
  const afterDeleteLocal = deleteSandboxTrackInState(
    "admin-custom-sprint",
    catalog.tracks.map((t) => t.manifest.id),
    overriddenRes.sandbox
  );
  const afterDeletePublished = deleteSandboxTrackInState(
    baseTrack.manifest.id,
    catalog.tracks.map((t) => t.manifest.id),
    afterDeleteLocal
  );
  assert.deepEqual(afterDeletePublished.deletedTrackIds, [baseTrack.manifest.id]);
  assert.equal(
    mergeTracksWithSandbox(catalog.tracks, afterDeletePublished).length,
    catalog.tracks.length - 1
  );

  // Deleting a Track cleans stale references in ChildProfile
  const child = {
    ...createDefaultSeedProfiles()[0],
    assignedTrackIds: [baseTrack.manifest.id, "admin-custom-sprint"],
    activeTrackId: "admin-custom-sprint",
  };
  const cleaned = stripDeletedTrackFromProfile(
    child,
    "admin-custom-sprint",
    [baseTrack.manifest.id]
  );
  assert.deepEqual(cleaned.assignedTrackIds, [baseTrack.manifest.id]);
  assert.equal(cleaned.activeTrackId, baseTrack.manifest.id);
});

test("Phase 10A: Session Log store tracks checks, 3-strikes, timing, turns, and 40-session export cap", () => {
  const stage1 = {
    stageNumber: 1,
    stageTitle: "Sorting Halves",
    primitive: "RADIAL_SORTING_TABLE",
  };
  let session = createSessionLogEntry({
    id: "sess-test-1",
    profileId: "child-gianna",
    profileName: "Gianna",
    trackId: "fraction-foundations",
    trackTitle: "Fraction Foundations",
    moduleId: "oranges",
    moduleTitle: "Fraction Chef: Orange Slices",
    now: "2026-11-30T10:00:00.000Z",
  });

  session = recordStageTimeDelta(session, stage1, 42);
  session = recordSessionStageCheck(session, stage1, {
    passed: false,
    trapId: "intruder-eighth-on-plate",
  });
  session = recordSessionStageCheck(session, stage1, { isHelp: true });
  session = recordSessionStageCheck(session, stage1, {
    passed: false,
    hitThreeStrikes: true,
    trapId: "intruder-eighth-on-plate",
  });
  session = appendSessionTurn(session, {
    role: "student",
    view: "STAGE",
    stageNumber: 1,
    content: "[Check My Board]",
    source: "check-action",
    circuitBreakerEvent: "THREE_STRIKES",
  });
  session = appendSessionTurn(session, {
    role: "tutor",
    view: "STAGE",
    stageNumber: 1,
    content: "Look at the tiny slice next to the bigger ones.",
    source: "llm",
    circuitBreakerEvent: "THREE_STRIKES",
    coachNote: "3-Strike Scaffold",
    providerUsed: "Gemini 3.5 Flash-Lite",
  });
  session = markSessionStageOutcome(session, stage1, { completed: true });
  session = markSessionCompleted(session, {
    completed: true,
    cleanCompletion: true,
  });

  assert.equal(session.totalTimeSec, 42);
  assert.equal(session.hadThreeStrikes, true);
  assert.equal(session.cleanCompletion, false); // forced false when hadThreeStrikes is true
  assert.equal(session.stages[0].checkCount, 2);
  assert.equal(session.stages[0].helpCount, 1);
  assert.equal(session.stages[0].strikeCount, 2);
  assert.deepEqual(session.stages[0].trapIdsTriggered, [
    "intruder-eighth-on-plate",
  ]);
  assert.equal(session.turns.length, 2);

  // Turn cap enforcement
  let turnHeavy = session;
  for (let i = 0; i < MAX_TURNS_PER_SESSION + 10; i++) {
    turnHeavy = appendSessionTurn(turnHeavy, {
      role: "student",
      view: "STAGE",
      stageNumber: 1,
      content: `Turn ${i}`,
    });
  }
  assert.equal(turnHeavy.turns.length, MAX_TURNS_PER_SESSION);

  // 40-session cap & newest-first ordering
  let list: SessionLogEntry[] = [];
  for (let i = 0; i < MAX_SESSION_LOGS + 5; i++) {
    const ts = new Date(Date.UTC(2026, 10, 1, 0, i)).toISOString();
    list = upsertSessionLogInList(
      list,
      createSessionLogEntry({
        id: `sess-${i}`,
        profileId: "child-gianna",
        profileName: "Gianna",
        moduleId: "oranges",
        moduleTitle: "Oranges",
        now: ts,
      })
    );
  }
  assert.equal(list.length, MAX_SESSION_LOGS);
  assert.equal(list[0].id, `sess-${MAX_SESSION_LOGS + 4}`);

  // Export payload validates cleanly for both full & single-session export
  const exportAll = buildSessionLogExportPayload(list);
  assert.equal(SessionLogExportPayloadSchema.safeParse(exportAll).success, true);
  assert.equal(exportAll.sessionCount, MAX_SESSION_LOGS);

  const exportOne = buildSessionLogExportPayload(list, `sess-${MAX_SESSION_LOGS + 4}`);
  assert.equal(SessionLogExportPayloadSchema.safeParse(exportOne).success, true);
  assert.equal(exportOne.sessionCount, 1);
});

test("Phase 10B: PAPER_CHECKPOINT Track steps, progress, deterministic/prompt debriefs & session logging", () => {
  const checkpointStep: PaperCheckpointStep = {
    type: "paper_checkpoint",
    id: "tens-frame-sketch",
    title: "Sketch 47 on Tens-Frames",
    subtitle: "Draw & decompose on paper",
    icon: "✏️",
    pdfId: "ns-guide",
    pageHint: "Field Guide p. 2",
    estimatedMinutes: 5,
    instructions: [
      "Draw 4 full tens-frames and 7 extra dots on paper.",
      "Circle one way to make 50 by borrowing 3 dots.",
    ],
    exampleTip: "Remember: 1 full tens-frame equals 10!",
    debriefPrompt: "How many tens and ones did you draw for 47?",
    masteryVibe: "Student states 4 tens and 7 ones.",
    masteryCheck: {
      type: "SHORT_INPUT",
      question: "How many full tens-frames did you draw?",
      acceptedValues: ["4", "four"],
      numericEquivalent: 4,
      escalateToLLMOnMiss: true,
    },
    masteryCelebrationSpeech: "Spot on! 4 tens and 7 ones makes 47.",
    trapCards: [],
    coachNote: "Paper Checkpoint",
  };

  const hybridTrackRes = parseTrackSpec({
    schemaVersion: "1.0",
    format: "skill-sprint",
    manifest: {
      id: "number-sense-hybrid",
      title: "Number Sense Hybrid Sprint",
      description: "Modules + paper checkpoints",
      icon: "✏️",
      gradeLevel: "3rd Grade",
      subject: "Math",
      tags: ["number-sense"],
    },
    moduleIds: syncTrackModuleIdsFromSteps([
      { type: "module", moduleId: "oranges" },
      checkpointStep,
    ]),
    steps: [{ type: "module", moduleId: "oranges" }, checkpointStep],
    pdfs: [
      {
        id: "ns-guide",
        title: "Number Sense Field Guide",
        url: "/content/tracks/fraction-foundations/pdfs/field-guide.pdf",
        category: "field-guide",
      },
    ],
  });
  assert.equal(hybridTrackRes.success, true);
  if (!hybridTrackRes.success) return;

  const track = hybridTrackRes.data;
  assert.equal(getResolvedTrackSteps(track).length, 2);

  // Rejects unknown pdfId inside paper_checkpoint
  const badPdfTrack = parseTrackSpec({
    ...track,
    steps: [
      { type: "module", moduleId: "oranges" },
      { ...checkpointStep, pdfId: "missing-pdf" },
    ],
  });
  assert.equal(badPdfTrack.success, false);

  // Progress & smart resume advance from completed module -> paper_checkpoint -> complete
  const baseChild = createDefaultSeedProfiles()[0];
  const afterMod = {
    ...baseChild,
    moduleProgress: {
      oranges: {
        cartridgeId: "oranges",
        highestStageReached: 3,
        completedStageIds: ["s1", "s2", "s3"],
        completed: true,
        cleanCompletion: true,
        lastPlayedAt: "2026-11-30T12:00:00.000Z",
      },
    },
  };
  const nextResume = getNextUncompletedModuleId(track, afterMod);
  assert.equal(nextResume.isComplete, false);
  assert.equal(nextResume.stepIndex, 1);
  assert.equal(nextResume.step?.type, "paper_checkpoint");

  const afterCp = {
    ...afterMod,
    checkpointProgress: {
      [makeCheckpointProgressKey(track.manifest.id, checkpointStep.id)]: {
        checkpointId: checkpointStep.id,
        completed: true,
        cleanCompletion: true,
        completedAt: "2026-11-30T12:05:00.000Z",
      },
    },
  };
  const summaryDone = computeTrackProgress(track, [], afterCp);
  assert.equal(summaryDone.completedCount, 2);
  assert.equal(summaryDone.isTrackCompleted, true);

  // Deterministic check, prompt grounding, and offline fallback
  const shortPass = evaluatePaperCheckpointDeterministic(checkpointStep, {
    text: "4",
  });
  assert.equal(shortPass.handled, true);
  assert.equal(shortPass.passed, true);

  const promptStillWorking = buildPaperCheckpointSystemPrompt(
    track.manifest.title,
    checkpointStep,
    false
  );
  assert.match(promptStillWorking, /STILL WORKING ON PAPER/);

  const fallbackNotReady = evaluatePaperCheckpointScriptedFallback(
    checkpointStep,
    "[Help / Hint requested]",
    false
  );
  assert.equal(fallbackNotReady.celebrate, false);
  const fallbackReadyPass = evaluatePaperCheckpointScriptedFallback(
    checkpointStep,
    "I drew four full tens frames and seven dots",
    true
  );
  assert.equal(fallbackReadyPass.celebrate, true);

  // Paper checkpoint logs cleanly into sessionLogStore
  let paperSession = createSessionLogEntry({
    profileId: baseChild.id,
    profileName: baseChild.name,
    trackId: track.manifest.id,
    trackTitle: track.manifest.title,
    moduleId: checkpointStep.id,
    moduleTitle: checkpointStep.title,
    stepKind: "paper-checkpoint",
  });
  paperSession = recordStageTimeDelta(
    paperSession,
    { stageNumber: 1, stageTitle: checkpointStep.title, primitive: "PAPER_CHECKPOINT" },
    95
  );
  assert.equal(paperSession.stepKind, "paper-checkpoint");
  assert.equal(paperSession.totalTimeSec, 95);
});

test("Phase 10C: fluencyReps[] sequential quick checks, duplicate-id validation & Socratic pacing prompt", () => {
  const fluencyCartridge = parseCartridge(
    makeBaseCartridge([
      {
        id: "stage-fluency",
        stageNumber: 1,
        tabLabel: "Fluency",
        title: "1. Make Ten Fluency",
        subtitle: "Quick mental math bursts",
        primitive: "BUCKET_CLASSIFIER",
        theme: {
          badgeEmoji: "⚡",
          badgeLabel: "Sprint",
          accentColor: "amber",
          itemSingular: "card",
          itemPlural: "cards",
        },
        config: {
          deckLabel: "Deck",
          buckets: [
            { id: "b1", label: "Makes 10" },
            { id: "b2", label: "Not 10" },
          ],
          items: [
            { id: "i1", label: "6 + 4" },
            { id: "i2", label: "5 + 3" },
          ],
        },
        referee: {
          requiresBoardGoal: true,
          misconceptionTriggers: [],
          boardGoal: {
            type: "EXACT_BUCKET_ITEMS",
            mapping: { b1: ["i1"], b2: ["i2"] },
          },
          strikeScaffoldAction: "NONE",
        },
        playbook: makeDefaultPlaybook({
          transferPrompt: "Now what if we started with 16 instead of 6?",
          fluencyReps: [
            {
              id: "rep-1",
              type: "SHORT_INPUT",
              prompt: "Quick Check 1: 7 + ___ = 10?",
              acceptedValues: ["3", "three"],
              numericEquivalent: 3,
              successSpeech: "Fast!",
            },
            {
              id: "rep-2",
              type: "MULTIPLE_CHOICE",
              prompt: "Quick Check 2: Which pair makes 10?",
              options: [
                { id: "a", label: "8 + 2", isCorrect: true },
                { id: "b", label: "8 + 3", isCorrect: false, trapId: "trap-1" },
              ],
            },
          ],
        }),
      },
    ])
  );
  assert.equal(fluencyCartridge.success, true);
  if (!fluencyCartridge.success) return;

  const stage = fluencyCartridge.data.stages[0];
  const board = createInitialPrimitiveState(stage);
  const rep1Miss = evaluateFluencyRepDeterministic(stage, 0, { text: "4" });
  assert.equal(rep1Miss.handled, true);
  assert.equal(rep1Miss.passed, false);

  const rep1Pass = evaluateFluencyRepDeterministic(stage, 0, { text: "3" });
  assert.equal(rep1Pass.passed, true);
  assert.equal(rep1Pass.nextRepIndex, 1);
  assert.equal(rep1Pass.advanceStage, false);

  const rep2Pass = evaluateFluencyRepDeterministic(stage, 1, { optionId: "a" });
  assert.equal(rep2Pass.passed, true);
  assert.equal(rep2Pass.finishedFluencyBurst, true);
  assert.equal(rep2Pass.advanceStage, true);
  assert.equal(rep2Pass.celebrate, true);

  // Rejects duplicate fluencyRep IDs
  const dupCartridge = parseCartridge(
    makeBaseCartridge([
      {
        ...(fluencyCartridge.data.stages[0] as unknown as Record<string, unknown>),
        playbook: makeDefaultPlaybook({
          fluencyReps: [
            {
              id: "dup-id",
              type: "SHORT_INPUT",
              prompt: "1 + 1?",
              acceptedValues: ["2"],
            },
            {
              id: "dup-id",
              type: "SHORT_INPUT",
              prompt: "2 + 2?",
              acceptedValues: ["4"],
            },
          ],
        }),
      },
    ])
  );
  assert.equal(dupCartridge.success, false);

  // Prompt builder includes pacing limit, concrete-first rule, and transfer stretch
  const refereeResult = evaluateReferee(stage, board);
  const prompt = buildCartridgeSystemPrompt(
    fluencyCartridge.data,
    stage,
    board,
    { ...refereeResult, boardGoalReached: true }
  );
  assert.match(prompt, /CONCRETE-FIRST COACHING/);
  assert.match(prompt, /Ask AT MOST ONE question per turn/);
  assert.match(prompt, /Now what if we started with 16 instead of 6\?/);
});

await testAsync(
  "Phase 11B: Household auth tokens, redirect sanitization & rate limiting",
  async () => {
    assert.equal(verifyPasscodeMatch("secret-42", "secret-42"), true);
    assert.equal(verifyPasscodeMatch(" secret-42 ", "secret-42"), true);
    assert.equal(verifyPasscodeMatch("wrong", "secret-42"), false);
    assert.equal(verifyPasscodeMatch("", "secret-42"), false);

    assert.equal(sanitizeNextPath("/studio?track=a"), "/studio?track=a");
    assert.equal(sanitizeNextPath("//evil.com"), "/");
    assert.equal(sanitizeNextPath("https://evil.com"), "/");
    assert.equal(sanitizeNextPath("/\\evil"), "/");

    const token = await signHouseholdToken("family-pass", 60);
    assert.equal(await verifyHouseholdToken(token, "family-pass"), true);
    assert.equal(await verifyHouseholdToken(token, "other-pass"), false);
    assert.equal(await verifyHouseholdToken(`${token}x`, "family-pass"), false);

    const expiredToken = await signHouseholdToken("family-pass", -10);
    assert.equal(await verifyHouseholdToken(expiredToken, "family-pass"), false);

    const key = `verify-test-${Date.now()}`;
    assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
    assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
    const blocked = checkRateLimit(key, 2, 60_000);
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterSec >= 1);
  }
);

test("Phase 11C Part 1: THEATER_BUNDLE schema, TheaterManifest validation & prompt grounding", () => {
  assert.equal(
    isSafeTheaterAssetUrl("/content/media/nb-00/manifest.json", [".json"]).ok,
    true
  );
  assert.equal(
    isSafeTheaterAssetUrl("https://cdn.example.org/nb-00/lesson.mp4", [".mp4", ".webm"]).ok,
    true
  );
  assert.equal(
    isSafeTheaterAssetUrl("/content/media/../secret.json", [".json"]).ok,
    false
  );
  assert.equal(
    isSafeTheaterAssetUrl("/samples/bad.json", [".json"]).ok,
    false
  );
  assert.equal(
    isSafeTheaterAssetUrl("http://insecure.example.org/lesson.mp4", [".mp4"]).ok,
    false
  );

  const bundleCartridge = parseCartridge(
    makeBaseCartridge(
      [
        {
          id: "s1",
          stageNumber: 1,
          tabLabel: "Sort",
          title: "Stage 1",
          subtitle: "Practice",
          primitive: "BUCKET_CLASSIFIER",
          theme: {
            badgeEmoji: "🧱",
            badgeLabel: "Test",
            accentColor: "indigo",
            itemSingular: "block",
            itemPlural: "blocks",
          },
          config: {
            buckets: [
              { id: "b1", label: "Ten" },
              { id: "b2", label: "Not Ten" },
            ],
            items: [{ id: "i1", label: "6 + 4" }],
          },
          referee: {
            requiresBoardGoal: true,
            boardGoal: { type: "EXACT_BUCKET_ITEMS", mapping: { b1: ["i1"], b2: [] } },
          },
          playbook: makeDefaultPlaybook(),
        },
      ],
      {
        type: "THEATER_BUNDLE",
        title: "Making Friendly Tens",
        estimatedSeconds: 165,
        manifestUrl: "/content/media/nb-00/manifest.json",
        coachPrompt: "Tap Play Concept Lesson when ready!",
        keyTakeaways: ["Look for partners that sum to 10"],
      }
    )
  );
  assert.equal(bundleCartridge.success, true);

  const badBundleCartridge = parseCartridge(
    makeBaseCartridge(
      [
        {
          id: "s1",
          stageNumber: 1,
          tabLabel: "Sort",
          title: "Stage 1",
          subtitle: "Practice",
          primitive: "BUCKET_CLASSIFIER",
          theme: {
            badgeEmoji: "🧱",
            badgeLabel: "Test",
            accentColor: "indigo",
            itemSingular: "block",
            itemPlural: "blocks",
          },
          config: {
            buckets: [
              { id: "b1", label: "Ten" },
              { id: "b2", label: "Not Ten" },
            ],
            items: [{ id: "i1", label: "6 + 4" }],
          },
          referee: {
            requiresBoardGoal: true,
            boardGoal: { type: "EXACT_BUCKET_ITEMS", mapping: { b1: ["i1"], b2: [] } },
          },
          playbook: makeDefaultPlaybook(),
        },
      ],
      {
        type: "THEATER_BUNDLE",
        title: "Bad Path",
        manifestUrl: "/content/modules/not-media.json",
      }
    )
  );
  assert.equal(badBundleCartridge.success, false);

  const validManifest = parseTheaterManifest({
    schemaVersion: "1.0",
    moduleId: "nb-00",
    title: "Making Friendly Tens",
    mediaSrc: "/content/media/nb-00/lesson.mp4",
    captionsVttUrl: "/content/media/nb-00/captions.vtt",
    durationSec: 40,
    beats: [
      {
        id: "beat-1",
        startSec: 0,
        endSec: 20,
        headline: "The Messy Stack",
        narration: "Suppose you have thirty-eight snap cubes and twenty-five more.",
        visualSummary: "Grid board showing 38 blue cubes (3 tens + 8 ones) next to 25 amber cubes.",
      },
      {
        id: "beat-2",
        startSec: 20,
        endSec: 40,
        headline: "Slide Two to Make Forty",
        narration: "Move two cubes from twenty-five over to thirty-eight to make forty!",
        visualSummary: "2 amber cubes slide across to complete a 4th ten-rod, leaving 40 and 23.",
      },
    ],
    checkpoints: [
      {
        id: "cp-1",
        timeSec: 19,
        question: "How many cubes should slide to turn 38 into 40?",
        options: [
          { id: "a", label: "2 cubes", isCorrect: true },
          { id: "b", label: "5 cubes", isCorrect: false },
        ],
      },
    ],
  });
  assert.equal(validManifest.success, true);

  const overlappingManifest = parseTheaterManifest({
    schemaVersion: "1.0",
    moduleId: "nb-00",
    title: "Overlap",
    mediaSrc: "/content/media/nb-00/lesson.mp4",
    durationSec: 30,
    beats: [
      {
        id: "b1",
        startSec: 0,
        endSec: 20,
        headline: "One",
        narration: "First beat",
        visualSummary: "Visual 1",
      },
      {
        id: "b2",
        startSec: 15,
        endSec: 30,
        headline: "Two",
        narration: "Second beat",
        visualSummary: "Visual 2",
      },
    ],
    checkpoints: [],
  });
  assert.equal(overlappingManifest.success, false);

  if (bundleCartridge.success) {
    const prompt = buildIntroSystemPrompt(bundleCartridge.data, {
      mode: "THEATER_BUNDLE",
      title: "Making Friendly Tens",
      beatIndex: 1,
      totalBeats: 2,
      beatHeadline: "Slide Two to Make Forty",
      beatNarration: "Move two cubes from twenty-five over to thirty-eight to make forty!",
      visualSummary: "2 amber cubes slide across to complete a 4th ten-rod, leaving 40 and 23.",
      currentTimeSec: 24,
    });
    assert.match(prompt, /Active Beat 2 of 2: "Slide Two to Make Forty"/);
    assert.match(prompt, /Visual Scene on Screen: 2 amber cubes slide across/);
    assert.match(prompt, /Paused Timestamp: 0:24/);

    const fallback = evaluateIntroScriptedFallback(bundleCartridge.data, {
      mode: "THEATER_BUNDLE",
      title: "Making Friendly Tens",
      beatIndex: 1,
      totalBeats: 2,
      beatHeadline: "Slide Two to Make Forty",
      beatNarration: "Move two cubes from twenty-five over to thirty-eight to make forty!",
      visualSummary: "2 amber cubes slide across.",
    });
    assert.match(fallback.speech, /Move two cubes from twenty-five/);
  }
});

// ---------------------------------------------------------------------------
// 11. Track & Module Active/Inactive Lifecycle, Empty-Track Guard & Profile Cleanup
// ---------------------------------------------------------------------------
test("Inactive content lifecycle: catalog.json status, single source of truth, empty-track guard & profile cleanup", () => {
  const catalog = (
    parseTrackCatalogIndex(loadJson("public/content/catalog.json")) as {
      success: true;
      data: TrackCatalogIndex;
    }
  ).data;

  // Verify retired vs active status in catalog.json
  const retiredTrack = catalog.tracks.find(
    (t) => t.manifest.id === "fraction-foundations-sprint"
  );
  assert.ok(retiredTrack, "Expected fraction-foundations-sprint in catalog");
  assert.equal(retiredTrack.manifest.status, "inactive");

  for (const activeId of ["number-sense", "fraction-mastery-5"]) {
    const tr = catalog.tracks.find((t) => t.manifest.id === activeId);
    assert.ok(tr, `Expected active track ${activeId}`);
    assert.equal(tr.manifest.status, "active");
  }

  for (const inactiveModId of ["oranges", "bars", "pizza-party-fractions"]) {
    const mod = catalog.moduleSummaries.find((m) => m.id === inactiveModId);
    assert.ok(mod, `Expected retired module ${inactiveModId} in catalog`);
    assert.equal(mod.status, "inactive");
  }

  for (const activeModId of [
    "nb-00-number-sense-superpower",
    "frac-5-01-equivalence-engine",
  ]) {
    const mod = catalog.moduleSummaries.find((m) => m.id === activeModId);
    assert.ok(mod, `Expected active module ${activeModId} in catalog`);
    assert.equal(mod.status, "active");
  }

  // Single source of truth: local draft .tutor.json overriding a retired module preserves catalog.json's inactive status unless CurriculumOverride flips it
  const orangesCartridge = parseCartridge(
    loadJson("public/content/modules/oranges.tutor.json")
  );
  assert.equal(orangesCartridge.success, true);
  if (orangesCartridge.success) {
    const mergedWithDraft = mergeCatalogAndDraftModules(
      catalog,
      [orangesCartridge.data]
    );
    const mergedOranges = mergedWithDraft.find((m) => m.id === "oranges");
    assert.equal(mergedOranges?.status, "inactive");

    const mergedWithAdminOverride = mergeCatalogAndDraftModules(
      catalog,
      [orangesCartridge.data],
      undefined,
      undefined,
      {
        curriculumOverrides: {
          oranges: {
            cartridgeId: "oranges",
            chapter: "Chapter 1",
            order: 1,
            skills: ["fractions"],
            status: "active",
          },
        },
      }
    );
    assert.equal(
      mergedWithAdminOverride.find((m) => m.id === "oranges")?.status,
      "active"
    );

    const exported = buildExportableCatalogIndex(
      catalog.tracks,
      mergedWithDraft,
      {
        "nb-00-number-sense-superpower": {
          cartridgeId: "nb-00-number-sense-superpower",
          chapter: "Chapter 0",
          order: 1,
          skills: ["make-a-ten"],
          status: "inactive",
        },
      }
    );
    assert.equal(exported.validationErrors.length, 0);
    assert.equal(
      exported.catalog.moduleSummaries.find(
        (m) => m.id === "nb-00-number-sense-superpower"
      )?.status,
      "inactive"
    );
  }

  // Empty-Track Guard & inactive module step stripping
  const inactiveMods = new Set(["oranges", "bars", "pizza-party-fractions"]);
  const activeWithMixedAndEmpty = filterActiveTracksForLearners(
    [
      ...catalog.tracks,
      // Active track whose only module is inactive (plus a paper checkpoint) -> dropped by Empty-Track Guard
      {
        schemaVersion: "1.0",
        format: "skill-sprint",
        manifest: {
          id: "active-but-empty-track",
          title: "Empty After Filter",
          description: "Has only inactive modules.",
          icon: "🧪",
          gradeLevel: "5th Grade",
          subject: "Math",
          tags: [],
          status: "active",
        },
        moduleIds: ["oranges"],
        steps: [
          { type: "module", moduleId: "oranges" },
          {
            type: "paper_checkpoint",
            id: "cp-orphan",
            title: "Orphan Paper",
            icon: "✏️",
            estimatedMinutes: 5,
            instructions: ["Draw a circle."],
            debriefPrompt: "Explain.",
            masteryVibe: "Clear.",
            masteryCheck: { type: "OPEN_SOCRATIC" },
            masteryCelebrationSpeech: "Nice!",
            trapCards: [],
            coachNote: "Paper",
          },
        ],
        pdfs: [],
      },
      // Active track with 1 inactive + 1 active module -> keeps only active module
      {
        schemaVersion: "1.0",
        format: "skill-sprint",
        manifest: {
          id: "mixed-track",
          title: "Mixed Track",
          description: "Mix of inactive and active modules.",
          icon: "🧭",
          gradeLevel: "5th Grade",
          subject: "Math",
          tags: [],
          status: "active",
        },
        moduleIds: ["oranges", "nb-00-number-sense-superpower"],
        pdfs: [],
      },
    ],
    inactiveMods
  );

  const filteredIds = activeWithMixedAndEmpty.map((t) => t.manifest.id);
  assert.deepEqual(filteredIds, [
    "number-sense",
    "fraction-mastery-5",
    "mixed-track",
  ]);
  const mixedFiltered = activeWithMixedAndEmpty.find(
    (t) => t.manifest.id === "mixed-track"
  );
  assert.deepEqual(mixedFiltered?.moduleIds, ["nb-00-number-sense-superpower"]);

  // Automatic child profile cleanup removes inactive tracks, modules, checkpoints & deficits
  const baseProfile = createDefaultSeedProfiles()[0];
  const dirtyProfile = {
    ...baseProfile,
    assignedTrackIds: ["fraction-foundations-sprint", "number-sense"],
    activeTrackId: "fraction-foundations-sprint",
    moduleProgress: {
      oranges: {
        cartridgeId: "oranges",
        highestStageReached: 2,
        completedStageIds: ["stage-1"],
        completed: false,
        cleanCompletion: false,
        lastPlayedAt: new Date().toISOString(),
      },
      "nb-00-number-sense-superpower": {
        cartridgeId: "nb-00-number-sense-superpower",
        highestStageReached: 1,
        completedStageIds: [],
        completed: false,
        cleanCompletion: false,
        lastPlayedAt: new Date().toISOString(),
      },
    },
    checkpointProgress: {
      [makeCheckpointProgressKey("fraction-foundations-sprint", "cp-1")]: {
        checkpointId: "cp-1",
        completed: true,
        cleanCompletion: true,
        completedAt: new Date().toISOString(),
      },
      [makeCheckpointProgressKey("number-sense", "cp-2")]: {
        checkpointId: "cp-2",
        completed: true,
        cleanCompletion: true,
        completedAt: new Date().toISOString(),
      },
    },
    activeDeficits: [
      {
        id: "def-1",
        skillTag: "like-denominators",
        cartridgeId: "oranges",
        stageTitle: "Stage 1",
        trapSummary: "Mixed halves and quarters",
        strikeCount: 1,
        lastSeenAt: new Date().toISOString(),
      },
      {
        id: "def-2",
        skillTag: "make-a-ten",
        cartridgeId: "nb-00-number-sense-superpower",
        stageTitle: "Stage 1",
        trapSummary: "Forgot to take from second addend",
        strikeCount: 1,
        lastSeenAt: new Date().toISOString(),
      },
    ],
  };

  const cleanedRes = stripInactiveContentFromProfile(
    dirtyProfile,
    ["number-sense", "fraction-mastery-5"],
    ["nb-00-number-sense-superpower", "frac-5-01-equivalence-engine"]
  );
  assert.equal(cleanedRes.changed, true);
  assert.deepEqual(cleanedRes.profile.assignedTrackIds, ["number-sense"]);
  assert.equal(cleanedRes.profile.activeTrackId, "number-sense");
  assert.deepEqual(Object.keys(cleanedRes.profile.moduleProgress), [
    "nb-00-number-sense-superpower",
  ]);
  assert.deepEqual(Object.keys(cleanedRes.profile.checkpointProgress), [
    "number-sense:cp-2",
  ]);
  assert.equal(cleanedRes.profile.activeDeficits.length, 1);
  assert.equal(
    cleanedRes.profile.activeDeficits[0].cartridgeId,
    "nb-00-number-sense-superpower"
  );

  // Idempotent on second run
  const secondPass = stripInactiveContentFromProfiles(
    [cleanedRes.profile],
    ["number-sense", "fraction-mastery-5"],
    ["nb-00-number-sense-superpower", "frac-5-01-equivalence-engine"]
  );
  assert.equal(secondPass.changed, false);
});

console.log(`\nAll ${passed} consolidated verification checks passed!`);
