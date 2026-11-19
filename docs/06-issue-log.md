# 06 — Open Issue & Polish Log

> Running log of UX, pedagogical grounding, and UI polish issues discovered during module testing, tracked here for scheduled follow-up without cluttering the roadmap or architecture specs.

---

## ISSUE-001: Visual-to-Playbook Grounding Mismatch on `BUCKET_CLASSIFIER`

- **Status:** Open (Deferred for post-Phase 6B polish)
- **Discovered In:** `Cosmic Fraction Lab` — Stage 1 (`Sort the Lab Samples`, `primitive: "BUCKET_CLASSIFIER"`, `visualPack: "alchemist-lab"`)
- **Severity:** Medium (Pedagogical UX confusion; 0ms Referee and progression logic work correctly)

### 1. Observed Behavior
After sorting the six fraction cards (`2/4`, `4/8`, `3/6` into **Equal to One-Half**; `1/3`, `2/5`, `3/4` into **Not Equal to One-Half**), the live tutor (`Gemini 3.5 Flash-Lite`) asked:
> *"That's true, they are equivalent! What happens if you double the top number in two-fourths, or look at how the filled spaces compare to the empty ones?"*

Because `BucketClassifierScene.tsx` renders **text-and-emoji pills only** (`🧪 2/4`, `🧪 4/8`, `🧪 3/6`), there are no shaded bars, grids, or pie wedges on screen. Asking the student to *"look at how the filled spaces compare to the empty ones"* references visual geometry that does not exist in the UI.

*(Secondary UI note from the same screenshot: the top navigation cartridge selector pill truncates the title mid-word to `"🧪 Cosmic Fractio"`.)*

### 2. Root Cause Analysis
This is a **visual grounding drift** caused by two layers operating without awareness of what `BUCKET_CLASSIFIER` actually draws:

1. **Cartridge Authoring Drift (`src/lib/cartridge/builderPrompt.ts` → `.tutor.json`):**
   When an external LLM generates Stage 1's `playbook` (`hookAndAnalogy`, `onBoardSolvedSpeech`, or `trapCards`), it can borrow area-model language (*"filled spaces vs. empty ones"*) appropriate for `FRACTION_BAR_SLICER` or `RADIAL_SORTING_TABLE`, rather than symbolic/card-sorting prompts suited for `BUCKET_CLASSIFIER`.
2. **Runtime State Serialization Blind Spot (`src/lib/cartridge/referee.ts`):**
   The live LLM cannot see the browser canvas; it relies entirely on `serializeStageStateForAI()`. Because the `BUCKET_CLASSIFIER` serializer outputs bucket names and card text (`2/4, 4/8, 3/6`) without declaring that the board has **no visual fraction models**, the LLM falls back on generic textbook area-model phrasing during follow-up Socratic turns.

### 3. Planned Fix (When Picking This Up Later)
- **A. Ground `serializeStageStateForAI()` (`src/lib/cartridge/referee.ts`):**
  Append an explicit UI-constraint line to the `BUCKET_CLASSIFIER` (and text-only `BOSS_ERROR_WHITEBOARD`) state summary:
  `[Screen Visuals: Text-only category cards. No shaded bars, grids, or pie slices are displayed on this board—refer only to the numbers and labels printed on the cards.]`
- **B. Add Visual Grounding Rule to `CARTRIDGE_BUILDER_PROMPT` (`src/lib/cartridge/builderPrompt.ts`):**
  Instruct external LLMs to match `hookAndAnalogy`, `onBoardSolvedSpeech`, and `trapCards` strictly to the active primitive's rendered elements—reserving *"shaded spaces / slices / bars"* language for `FRACTION_BAR_SLICER` and `RADIAL_SORTING_TABLE`, and using number-pattern prompts (*"How does the top number compare to the bottom number?"*) for `BUCKET_CLASSIFIER`.
- **C. Patch `Cosmic Fraction Lab` Stage 1 Playbook:**
  Replace *"filled spaces vs. empty ones"* in Stage 1's `playbook` with card-grounded number sense prompts.
- **D. UI Header Pill Polish (`src/app/page.tsx`):**
  Widen `max-w` on the top-bar active cartridge pill so 3-word module titles (`Cosmic Fraction Lab`) render without mid-word clipping.
- **E. Optional Future Enhancement (`src/lib/cartridge/schema.ts` + `src/components/scenes/BucketClassifierScene.tsx`):**
  If visual fraction bars are ever desired inside sorting cards, add an optional `visualFraction?: { numerator: number; denominator: number }` property to `BucketItemConfigSchema` to render a mini shaded bar inside the card pill.
