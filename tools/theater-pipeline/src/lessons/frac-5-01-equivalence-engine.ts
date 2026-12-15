import { LessonScriptSpec } from "../types";

export const FRAC_5_01_LESSON: LessonScriptSpec = {
  moduleId: "frac-5-01-equivalence-engine",
  title: "The Equivalence Engine: Same Amount, Different Slices",
  hideCoachBadge: true,
  sharedAssetFolder: "fraction-engine",
  beats: [
    {
      id: "beat-1-the-big-idea",
      headline: "Same Whole, Different Slices",
      narration:
        "Look at these two identical brass trays. Both hold one exact whole... yet the top tray is cut into three frosted cobalt thirds, while the bottom tray is cut into four amber fourths. Same whole frame—completely different slice sizes!",
      visualSummary:
        "Two identical brass whole trays stacked vertically on warm dot-grid paper: the top tray holds 3 frosted cobalt THIRDS tiles, and the bottom tray holds 4 frosted amber FOURTHS tiles, with a matching-width footer reading 'Exact Same Whole Width — Different Slice Sizes!' (no fraction equations shown yet).",
      coachPose: "thinking",
      holdAfterSec: 1.4,
      visual: {
        type: "FRACTION_TRAY_COMPARE",
        eyebrow: "1 · What We Are Learning",
        headline: "Same Whole Tray, Different Slice Sizes",
        leftTrayTitle: "Top Tray",
        leftNumerator: 3,
        leftDenominator: 3,
        leftTag: "THIRDS (3 Equal Slices)",
        rightTrayTitle: "Bottom Tray",
        rightNumerator: 4,
        rightDenominator: 4,
        rightTag: "FOURTHS (4 Equal Slices)",
        showFractions: false,
        footerNote: "Exact Same Whole Width — Different Slice Sizes!",
      },
    },
    {
      id: "beat-2-mismatched-puzzle",
      headline: "Why You Cannot Just Push Them Together",
      narration:
        "Now suppose we take two-thirds in cobalt and slide in one-fourth in amber. Look at that jagged seam inside our target tray! Because a third and a fourth are not the same size, we cannot just count three pieces and call it solved.",
      visualSummary:
        "Two top cards show Cobalt Thirds (2/3) + Amber Fourths (1/4). Below, the 2/3 cobalt tiles and 1/4 amber tile slide into a single target brass tray, exposing a red glowing unequal seam and a warning badge 'Unequal Seam · 2/3 + 1/4 = ?'.",
      coachPose: "pointing",
      holdAfterSec: 1.5,
      visual: {
        type: "FRACTION_MISMATCH_PUZZLE",
        eyebrow: "The Core Dilemma",
        headline: "Mismatched Pieces Leave an Unequal Seam",
        leftNumerator: 2,
        leftDenominator: 3,
        rightNumerator: 1,
        rightDenominator: 4,
        targetLabel: "Target Whole Tray",
        questionBadge: "2/3 + 1/4 = ?",
      },
    },
    {
      id: "beat-3-practical-superpower",
      headline: "Why Equivalence Is a Real-Life Superpower",
      narration:
        "Renaming fractions without changing their value unlocks everyday math! It lets bakers combine two-thirds and one-fourth of a cup... turns three-fourths straight into seventy-five percent on a hundred-grid... and scales recipes cleanly from two-to-three up to eight-to-twelve.",
      visualSummary:
        "Three practical superpower cards side by side: (1) Measuring Cups showing 2/3 cup + 1/4 cup beakers, (2) 100-Square Grid with 75 emerald squares lit showing '3/4 = 0.75 = 75%', and (3) Ratio Scaling card showing '2 : 3 -> x4 -> 8 : 12'.",
      coachPose: "encouraging",
      holdAfterSec: 1.4,
      visual: {
        type: "FRACTION_SUPERPOWER_CARDS",
        eyebrow: "2 · Why It Matters Practically",
        headline: "Three Real-World Superpowers of Renaming",
        cards: [
          {
            badge: "Cooking & Measure",
            title: "Combine Any Cups",
            visualType: "MEASURING_CUPS",
            caption: "Turn 2/3 cup + 1/4 cup into matching measuring scoops.",
          },
          {
            badge: "Decimals & %",
            title: "Snap to 100-Grids",
            visualType: "PERCENT_GRID",
            caption: "Rename fourths or fifths straight into hundredths & percents.",
          },
          {
            badge: "Ratios & Recipes",
            title: "Scale Without Distortion",
            visualType: "RATIO_SCALE",
            caption: "Multiply both parts together to keep the exact same flavor.",
          },
        ],
      },
    },
    {
      id: "beat-4-laser-slicing",
      headline: "Slice Without Changing the Amount",
      narration:
        "Watch how our Equivalence Engine works! Take two-thirds in the brass tray. One horizontal laser cut turns two-thirds into four-sixths... two cuts turn it into six-ninths. Look at the green ruler underneath—the shaded amount never moved an inch!",
      visualSummary:
        "Progression pills show '2/3 = 4/6 = 6/9'. Inside the brass tray, 2/3 cobalt is sliced horizontally by cyan laser beams first into 6ths (4/6 shaded) and then 9ths (6/9 shaded), while a locked emerald bracket underneath reads 'Shaded Width Locked = Exact Same Amount!'.",
      coachPose: "pointing",
      holdAfterSec: 1.5,
      visual: {
        type: "FRACTION_LASER_SLICER",
        eyebrow: "3 · How It Works Visually",
        headline: "Finer Laser Cuts Never Change the Amount",
        baseNumerator: 2,
        baseDenominator: 3,
        cutStages: [
          { multiplier: 1, label: "2/3" },
          { multiplier: 2, label: "4/6" },
          { multiplier: 3, label: "6/9" },
        ],
        rulerNote: "Shaded Width Locked = Exact Same Amount!",
      },
    },
    {
      id: "beat-5-predict-twelfths",
      headline: "Predict the Twelfth-Grid Count",
      narration:
        "Now it is your turn to predict! Look at our two-thirds cobalt bar inside the tray. If our laser slices each third horizontally into four equal rows... pause and predict how many twelfth-sized tiles will be shaded blue!",
      visualSummary:
        "Setup view showing 2/3 cobalt inside the brass tray with faint 4-row grid preview lines and progression pills '2/3 -> ?/12', locked emerald width bracket below, and a prediction banner: 'Slice each third into 4 equal pieces -> how many 1/12 tiles shaded blue?'.",
      coachPose: "thinking",
      holdAfterSec: 1.4,
      visual: {
        type: "FRACTION_LASER_SLICER",
        eyebrow: "Pause & Predict #1",
        headline: "What Happens When Each Third Splits into 4?",
        baseNumerator: 2,
        baseDenominator: 3,
        cutStages: [
          { multiplier: 1, label: "2/3" },
          { multiplier: 4, label: "?/12" },
        ],
        rulerNote: "Same 2/3 Shaded Width — Just Cut 4x Finer!",
        predictionBanner: "How many 1/12 tiles will be shaded blue?",
      },
    },
    {
      id: "beat-6-cross-grid-reveal",
      headline: "The Cross-Grid Reveal",
      narration:
        "Yes—eight-twelfths! When vertical thirds cross horizontal fourths, both trays snap into matching three-by-four twelve-tile grids. Two-thirds becomes eight-twelfths cobalt... one-fourth becomes three-twelfths amber... and together that makes eleven-twelfths!",
      visualSummary:
        "Side-by-side brass trays: left vertical thirds tray (2/3 cobalt) gets 4 horizontal laser cuts to show 8/12; right horizontal fourths tray (1/4 amber) gets 3 vertical laser cuts to show 3/12. Emerald result banner below displays '8/12 + 3/12 = 11/12' with badge 'Matching 3 x 4 = 12 Tile Grids!'.",
      coachPose: "celebrating",
      holdAfterSec: 1.6,
      visual: {
        type: "FRACTION_CROSS_GRID",
        eyebrow: "The Cross-Grid Reveal",
        headline: "Vertical Thirds × Horizontal Fourths = Twelfths!",
        leftNumerator: 2,
        leftDenominator: 3,
        rightNumerator: 1,
        rightDenominator: 4,
        combinedEquation: "8/12 + 3/12 = 11/12",
        gridNote: "Matching 3 × 4 = 12 Tile Grids!",
      },
    },
    {
      id: "beat-7-straight-across-trap",
      headline: "Catch the Straight-Across Trap",
      narration:
        "Watch out for the classic trap! Suppose a classmate adds straight across and writes two-thirds plus one-fourth equals three-sevenths. Look at our one-half benchmark line—without drawing any grid, how does one-half instantly prove three-sevenths is impossible?",
      visualSummary:
        "Red warning card displays 'Classmate Claim: 2/3 + 1/4 = 3/7'. Below is a 0 to 1 number-line benchmark card with a bold dark line at 'Benchmark 1/2': '2/3 (> 1/2)' sits clearly to the right of 1/2, while '3/7 (< 1/2)' sits to the left of 1/2, plus prompt 'How does the 1/2 benchmark prove 3/7 is impossible?'.",
      coachPose: "thinking",
      holdAfterSec: 1.5,
      visual: {
        type: "FRACTION_BENCHMARK_TRAP",
        eyebrow: "Pause & Predict #2 · Trap Check",
        headline: "Spot the Straight-Across Trap Using 1/2",
        flawedEquation: "2/3 + 1/4 = 3/7",
        benchmarkValue: "1/2",
        leftCompareLabel: "2/3 (> 1/2)",
        trapCompareLabel: "3/7 (< 1/2)",
        questionBanner: "How does our 1/2 benchmark prove 3/7 is impossible?",
      },
    },
    {
      id: "beat-8-symbolic-shortcut",
      headline: "Why Multiplying by 4/4 Works",
      narration:
        "Now look at the symbolic shortcut right beside our twelve-tile tray. Cutting every piece into four slices means multiplying two-thirds by four-fourths to get eight-twelfths. Why does the amount stay identical? Because four-fourths equals one whole!",
      visualSummary:
        "Left side shows the 3x4 brass tray with 8/12 cobalt tiles shaded. Right side shows a bold equation card: '2/3 x 4/4 = 8/12' with an amber highlight ring around '4/4' and a callout banner '4/4 = 1 Whole — Multiplying by 1 Never Changes Value!'.",
      coachPose: "encouraging",
      holdAfterSec: 1.5,
      visual: {
        type: "FRACTION_SYMBOLIC_BRIDGE",
        eyebrow: "Symbolic Connection",
        headline: "Slicing 4× Finer Means Multiplying by 1 Whole",
        baseFraction: "2/3",
        scaleFraction: "4/4",
        resultFraction: "8/12",
        wholeNote: "4/4 = 1 Whole — Value Stays Identical!",
        gridRows: 4,
        gridCols: 3,
        shadedCols: 2,
      },
    },
    {
      id: "beat-9-bridge-to-practice",
      headline: "One Quick Prediction Before Practice!",
      narration:
        "You have mastered the Equivalence Engine! One final prediction before your board unlocks: which equivalent pair lets you compare three-fifths and one-half on the exact same grid? Make your prediction, then tap Start Practice!",
      visualSummary:
        "Twin brass trays side by side showing '3/5' (cobalt) vs '1/2' (amber), prompt banner 'Which equivalent pair puts 3/5 and 1/2 on the same grid?', and 3 stage preview chips: '1. Slice to Match', '2. Benchmark Sorter', '3. Catch the Trap'.",
      coachPose: "celebrating",
      holdAfterSec: 1.5,
      visual: {
        type: "FRACTION_PRACTICE_PREVIEW",
        eyebrow: "Pause & Predict #3 · Bridge to Practice",
        headline: "Ready to Run the Equivalence Engine!",
        leftFraction: "3/5",
        rightFraction: "1/2",
        promptLine: "Which equivalent pair puts 3/5 and 1/2 on the same grid?",
        stageChips: [
          "1. Slice to Match",
          "2. Benchmark Sorter",
          "3. Catch the Trap",
        ],
      },
    },
  ],
  checkpoints: [
    {
      id: "cp-predict-twelfths",
      afterBeatId: "beat-5-predict-twelfths",
      offsetFromBeatEndSec: 0.4,
      question:
        "If we slice each third into 4 equal pieces, how many twelfth-sized tiles will be shaded blue in our 2/3 bar?",
      options: [
        { id: "a", label: "6/12", isCorrect: false, trapId: "half-trap" },
        { id: "b", label: "8/12", isCorrect: true },
        { id: "c", label: "2/12", isCorrect: false, trapId: "numerator-unchanged-trap" },
      ],
    },
    {
      id: "cp-straight-across-trap",
      afterBeatId: "beat-7-straight-across-trap",
      offsetFromBeatEndSec: 0.4,
      question:
        "A classmate writes 2/3 + 1/4 = 3/7 by adding straight across. Without finding a grid, how does our half-way benchmark prove 3/7 is impossible?",
      options: [
        {
          id: "a",
          label: "2/3 is already more than 1/2, while 3/7 is less than 1/2",
          isCorrect: true,
        },
        {
          id: "b",
          label: "You can never add odd and even denominators",
          isCorrect: false,
          trapId: "odd-even-myth",
        },
        {
          id: "c",
          label: "The top number must always be larger than the bottom",
          isCorrect: false,
          trapId: "numerator-larger-myth",
        },
      ],
    },
    {
      id: "cp-compare-fifths-halves",
      afterBeatId: "beat-9-bridge-to-practice",
      offsetFromBeatEndSec: 0.4,
      question:
        "Which equivalent pair lets you compare 3/5 and 1/2 on the same grid?",
      options: [
        { id: "a", label: "6/10 and 5/10", isCorrect: true },
        { id: "b", label: "3/10 and 1/10", isCorrect: false, trapId: "forgot-numerator-scale" },
        { id: "c", label: "4/7 and 3/7", isCorrect: false, trapId: "additive-shift-trap" },
      ],
    },
  ],
};
