import { LessonScriptSpec } from "../types";

export const NB_00_LESSON: LessonScriptSpec = {
  moduleId: "nb-00-number-sense-superpower",
  title: "Friendly Tens: Your Mental Math Superpower",
  assetSlots: {
    // Drop Nano Banana 3 transparent PNG/SVG layers into tools/theater-pipeline/public/assets/nb-00/
    // and reference them here (e.g. "assets/nb-00/coach-encouraging.png")
  },
  beats: [
    {
      id: "beat-1-concrete-hook",
      headline: "The Snack Jar Puzzle",
      narration:
        "Suppose you pour thirty-eight pretzels into one bowl, and twenty-five more into a second bowl. Can we add them in our heads without counting one by one?",
      visualSummary:
        "Grid-paper board showing two snack cards: Bowl A with 38 pretzels (indigo) and Bowl B with 25 pretzels (amber), plus a question banner asking how to add them fast without counting one by one.",
      coachPose: "thinking",
      holdAfterSec: 1.3,
      visual: {
        type: "CONCRETE_HOOK",
        eyebrow: "Real-Life Puzzle",
        headline: "How Many Pretzels Total?",
        leftCard: {
          label: "Bowl A",
          value: "38",
          sublabel: "pretzels",
          tone: "indigo",
        },
        rightCard: {
          label: "Bowl B",
          value: "25",
          sublabel: "pretzels",
          tone: "amber",
        },
        questionBanner: "How can we add 38 + 25 in 2 seconds—no fingers?",
      },
    },
    {
      id: "beat-2-see-the-blocks",
      headline: "Spot the Almost-Full Ten",
      narration:
        "Look at the snap cubes! Thirty-eight is three tall tens and eight loose cubes... and it is SO close to forty. Look closely before we move anything.",
      visualSummary:
        "Snap-cube workspace showing 38 on the left (3 indigo ten-rods + 8 loose cubes) and 25 on the right (2 amber ten-rods + 5 loose cubes), equation 38 + 25 = ? at the bottom.",
      coachPose: "pointing",
      holdAfterSec: 1.4,
      visual: {
        type: "SNAP_CUBE_TRANSFER",
        headline: "Look at the Loose Cubes",
        leftCount: 38,
        rightCount: 25,
        transferCount: 0,
        leftLabel: "3 Tens + 8 Ones",
        rightLabel: "2 Tens + 5 Ones",
        equationBefore: "38 + 25 = ?",
        equationAfter: "38 + 25 = ?",
      },
    },
    {
      id: "beat-3-friendly-slide",
      headline: "Slide Two to Make Forty",
      narration:
        "Watch! Take two amber cubes from twenty-five and slide them onto thirty-eight. Now we have forty plus twenty-three... which snaps straight to sixty-three!",
      visualSummary:
        "2 amber snap cubes glide from 25 over to 38, turning the left pile into 4 emerald ten-rods (40) and leaving 23 on the right. Bottom equation updates from 38 + 25 to 40 + 23 = 63.",
      coachPose: "celebrating",
      holdAfterSec: 1.5,
      visual: {
        type: "SNAP_CUBE_TRANSFER",
        headline: "Give 2 to Make 40!",
        leftCount: 38,
        rightCount: 25,
        transferCount: 2,
        leftLabel: "38",
        rightLabel: "25",
        equationBefore: "38 + 25",
        equationAfter: "40 + 23 = 63",
        calloutNote: "Same total cubes!",
      },
    },
    {
      id: "beat-4-ten-frame-proof",
      headline: "Why Eight Loves Two",
      narration:
        "Zoom in on the ones! On a ten-frame, eight only has two empty spots left. Filling that ten-frame turns eight plus five into an instant ten plus three—thirteen.",
      visualSummary:
        "Twin 5x2 ten-frames: First Frame starts with 8 indigo counters, Second Frame starts with 5 amber counters. 2 counters move over to fill the First Frame to 10, leaving 3 in the second (10 + 3 = 13).",
      coachPose: "encouraging",
      holdAfterSec: 1.4,
      visual: {
        type: "TEN_FRAME_BUILDER",
        headline: "Fill the Empty Spots to Make 10",
        frameACount: 8,
        frameBCount: 5,
        transferCount: 2,
        equationBefore: "8 + 5",
        equationAfter: "10 + 3 = 13",
        calloutNote: "8 + 2 = 10!",
      },
    },
    {
      id: "beat-5-bigger-numbers",
      headline: "Works on Any Almost-Ten!",
      narration:
        "What about forty-nine plus seventeen? Forty-nine is just one away from fifty! Slide one cube over, and fifty plus sixteen is sixty-six.",
      visualSummary:
        "Snap-cube transfer with 49 on the left (4 ten-rods + 9 ones) and 17 on the right (1 ten-rod + 7 ones). 1 amber cube slides across to make 50 + 16 = 66.",
      coachPose: "pointing",
      holdAfterSec: 1.3,
      visual: {
        type: "SNAP_CUBE_TRANSFER",
        headline: "One Away from 50!",
        leftCount: 49,
        rightCount: 17,
        transferCount: 1,
        leftLabel: "49",
        rightLabel: "17",
        equationBefore: "49 + 17",
        equationAfter: "50 + 16 = 66",
        calloutNote: "9 + 1 = 10!",
      },
    },
    {
      id: "beat-6-jump-bridge",
      headline: "Friendly Jumps in Your Head",
      narration:
        "Even without blocks, your brain can make friendly jumps! Start at thirty-eight... hop two to land on forty... jump twenty to sixty... and three more makes sixty-three!",
      visualSummary:
        "Number line starting at 38 with 3 curved jump arcs: +2 (amber) to 40, +20 (indigo) to 60, and +3 (emerald) to 63.",
      coachPose: "encouraging",
      holdAfterSec: 1.4,
      visual: {
        type: "NUMBER_JUMP_BRIDGE",
        headline: "Hop to the Friendly Ten First",
        startValue: 38,
        targetEquation: "38 + 25 = 63",
        jumps: [
          { from: 38, to: 40, deltaLabel: "+2", note: "Friendly 40!", tone: "amber" },
          { from: 40, to: 60, deltaLabel: "+20", note: "2 Tens", tone: "indigo" },
          { from: 60, to: 63, deltaLabel: "+3", note: "3 Left", tone: "emerald" },
        ],
      },
    },
    {
      id: "beat-7-name-superpower",
      headline: "Your Superpower: Make a Ten",
      narration:
        "Mathematicians call this Make a Friendly Ten—or Give and Take! Whenever you move cubes from one pile to the other, the total stays the exact same, just way easier to see.",
      visualSummary:
        "Summary badge card titled 'Make a Friendly Ten (Give & Take)' showing examples: 38 + 25 -> 40 + 23, 8 + 5 -> 10 + 3, 49 + 17 -> 50 + 16.",
      coachPose: "celebrating",
      holdAfterSec: 1.4,
      visual: {
        type: "SUMMARY_BADGE_CARD",
        eyebrow: "Superpower Unlocked",
        superpowerTitle: "Make a Friendly Ten (Give & Take)",
        ruleLine: "Slide just enough from one number to round the other to a clean 10!",
        examples: [
          "38 + 25 → 40 + 23 = 63",
          "8 + 5 → 10 + 3 = 13",
          "49 + 17 → 50 + 16 = 66",
        ],
        bridgePrompt: "Total never changes—only the grouping!",
      },
    },
    {
      id: "beat-8-practice-bridge",
      headline: "Your Turn on the Board!",
      narration:
        "Now you are ready! In practice, you will sort friendly-ten partners, hop across a number line, and help Math Bot fix a sneaky mistake. Tap Start Practice whenever you are ready!",
      visualSummary:
        "Practice bridge card previewing the 3 stages ahead: 1. Sort Make-10 Partners, 2. Friendly Jump Number Line, 3. Fix Math Bot's Mistake.",
      coachPose: "encouraging",
      holdAfterSec: 1.5,
      visual: {
        type: "SUMMARY_BADGE_CARD",
        eyebrow: "Up Next · Stages 1–3",
        superpowerTitle: "Put Your Superpower to Work",
        ruleLine: "Three hands-on challenges waiting on your board:",
        examples: [
          "1. Sort Friendly-Ten Partners",
          "2. Hop on the Number Line",
          "3. Fix Math Bot's Glitch",
        ],
        bridgePrompt: "Tap Start Practice → when you're ready!",
      },
    },
  ],
  checkpoints: [
    {
      id: "cp-make-40",
      afterBeatId: "beat-2-see-the-blocks",
      offsetFromBeatEndSec: 0.4,
      question: "Pause & Predict: How many cubes should slide from 25 over to 38 to make a friendly 40?",
      options: [
        { id: "a", label: "2 cubes", isCorrect: true },
        { id: "b", label: "5 cubes", isCorrect: false },
        { id: "c", label: "10 cubes", isCorrect: false },
      ],
    },
    {
      id: "cp-nine-plus-six",
      afterBeatId: "beat-4-ten-frame-proof",
      offsetFromBeatEndSec: 0.4,
      question: "Pause & Predict: If we use a ten-frame for 9 + 6, what friendly problem do we get?",
      options: [
        { id: "a", label: "10 + 5 = 15", isCorrect: true },
        { id: "b", label: "10 + 6 = 16", isCorrect: false },
        { id: "c", label: "9 + 10 = 19", isCorrect: false },
      ],
    },
    {
      id: "cp-67-plus-15",
      afterBeatId: "beat-6-jump-bridge",
      offsetFromBeatEndSec: 0.4,
      question: "Pause & Predict: For 67 + 15, what is the best first jump from 67 to reach 70?",
      options: [
        { id: "a", label: "Jump +3 to 70", isCorrect: true },
        { id: "b", label: "Jump +5 to 72", isCorrect: false },
      ],
    },
  ],
};
