---
name: author-cartridge
description: >-
  Use this skill when the user asks to create, customize, remix, or validate a .tutor.json
  learning cartridge for the platform.
---

# Author or Remix a `.tutor.json` Cartridge

## Recommended Model Tier
- 🚀 **Fast / Flash** (or ⚡ **Balanced / Medium** for multi-stage pedagogical design).

## Steps
1. Read the schema and authoring rules in [docs/05-cartridge-authoring-guide.md](../../../docs/05-cartridge-authoring-guide.md) and [docs/02-architecture-and-spec.md](../../../docs/02-architecture-and-spec.md).
2. Ensure every stage uses a valid registered primitive (`RADIAL_SORTING_TABLE`, `FRACTION_BAR_SLICER`, or `BOSS_ERROR_WHITEBOARD`) and includes:
   - Complete `theme` tokens (`badgeEmoji`, `badgeLabel`, `accentColor`, `itemSingular`, `itemPlural`, `visualVariant`).
   - Deterministic `referee.boardGoal` and `referee.misconceptionTriggers`.
   - Complete `pedagogy` fields (`initialSpeech`, `onBoardSolvedSpeech`, `boardIncompleteSpeech`, `verbalNudgeSpeech`, `masteryCelebrationSpeech`, `expectedKeywords`, `llmRubric`) so the cartridge works in **both** Live AI mode and free No-API-Key Scripted Fallback mode.
   - Natural TTS-friendly strings (write `"1/2"` or `"one-half"`, never raw LaTeX backslashes like `\frac{1}{2}`).
3. Save the cartridge to `src/cartridges/<id>.tutor.json` (or the user-specified path) and validate it against `src/lib/cartridge/schema.ts` once Phase 1A is built.
