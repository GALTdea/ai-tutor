# 06 — Open Issue & Polish Log

> Running log of UX, pedagogical grounding, and UI polish issues discovered during module testing, tracked here for scheduled follow-up without cluttering the roadmap or architecture specs.

---

## ISSUE-001: Visual-to-Playbook Grounding Mismatch on `BUCKET_CLASSIFIER`

- **Status:** ✅ Resolved in Phase 6A.5 (2026-11-18)
- **Discovered In:** `Cosmic Fraction Lab` — Stage 1 (`Sort the Lab Samples`, `primitive: "BUCKET_CLASSIFIER"`, `visualPack: "alchemist-lab"`)
- **Severity:** Medium (Pedagogical UX confusion; 0ms Referee and progression logic work correctly)
- **Resolution Notes:**
  - Appended `[Screen Visuals: Text-only category cards...]` grounding notices in [src/lib/cartridge/referee.ts](file:///Users/gustavo/dev/projects/ai_tutor/src/lib/cartridge/referee.ts) for `BUCKET_CLASSIFIER` and text-only `BOSS_ERROR_WHITEBOARD`.
  - Added the Visual Grounding Rule & `masteryCheck` modes to `CARTRIDGE_BUILDER_PROMPT` ([src/lib/cartridge/builderPrompt.ts](file:///Users/gustavo/dev/projects/ai_tutor/src/lib/cartridge/builderPrompt.ts)) and [docs/05-cartridge-authoring-guide.md](file:///Users/gustavo/dev/projects/ai_tutor/docs/05-cartridge-authoring-guide.md).
  - Updated the top-bar cartridge switcher pill in [src/app/page.tsx](file:///Users/gustavo/dev/projects/ai_tutor/src/app/page.tsx) to use `max-w-[185px] truncate` instead of `.slice(0, 14)`. (`Cosmic Fraction Lab` itself lives only in browser `localStorage` and can now be regenerated/re-imported cleanly.)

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

---

## ISSUE-002: White-on-White Contrast Bug on `BOSS_ERROR_WHITEBOARD` with Dark `visualPack`

- **Status:** ✅ Resolved (2026-11-19)
- **Discovered In:** `Cosmic Fraction Lab` — Stage 3 (`primitive: "BOSS_ERROR_WHITEBOARD"`, text-only, `visualPack: "cyber-circuit"`)
- **Severity:** High (Unreadable claim text on white whiteboard surface)
- **Root Cause:**
  1. Unlayered `.tactile-card` in `src/app/globals.css` declared `background: #ffffff`, overriding Tailwind dark/gradient background classes in `visualPack` while `MathBotScene.tsx` still applied `pack.headingTextClass` (`text-cyan-50`) and `pack.subtextClass` (`text-cyan-200/80`).
  2. When `pieceA` and `pieceB` were omitted on text-only boss stages, the equation container kept `min-h-[120px]`, leaving excess vertical whitespace.
- **Fix Applied:**
  - Moved `.tactile-card` inside `@layer components` in [src/app/globals.css](file:///Users/gustavo/dev/projects/ai_tutor/src/app/globals.css) so Tailwind `visualPack` background utilities compose properly across all primitives.
  - Locked the whiteboard surface in [src/components/scenes/MathBotScene.tsx](file:///Users/gustavo/dev/projects/ai_tutor/src/components/scenes/MathBotScene.tsx) to explicit `bg-white` with dark ink (`text-slate-900` for claims/equations and `text-slate-600` for the prompt), and reduced empty vertical height (`min-h-[76px] py-2`) when `pieceA` and `pieceB` are omitted.

---

## ISSUE-003: Stage Transition Speech Overwrite After Deterministic Key 2 Advance

- **Status:** ✅ Resolved (2026-11-19)
- **Discovered In:** `Cosmic Fraction Lab` — Transition from Stage 2 (`SHORT_INPUT`) to Stage 3
- **Severity:** Medium (New stage displayed previous stage's `masteryCelebrationSpeech` and `"Stage Mastered!"` coach note)
- **Root Cause:**
  `deliverDeterministicTurn()` set `currentSpeech` and `coachNote` to Stage 2's `masteryCelebrationSpeech` / `masteryCoachNote` and called `applyTutorOutcome()`, which switched the board to Stage 3 without ever transitioning Coach Mia's bubble to Stage 3's `playbook.initialSpeech` and `playbook.coachNote`.
- **Fix Applied:**
  - Added `options.chainNextStagePrompt` and `stageTransitionTimerRef` in [src/app/page.tsx](file:///Users/gustavo/dev/projects/ai_tutor/src/app/page.tsx) so deterministic Key 2 stage advances play the celebration beat briefly (`1100ms` muted / `2400ms` voiced) and then transition cleanly into the new stage's `playbook.initialSpeech` and `playbook.coachNote` (cancelled cleanly by `abortInFlightRequestsAndAudio()` if the student acts sooner).

---

## ISSUE-004: Stage 0 Concept Theater — Chrome Density, Concrete-First Pedagogy, Pacing & Visual Alignment

- **Status:** 🟡 Partially Resolved — Focus Mode UI Pass Complete (2026-12-02); Remaining Visuals, Pedagogy & Pacing Scheduled for Phase 11C (ADR-017)
- **Discovered In:** **Number Sense** Track playtest (2026-11-29/30)
- **Severity:** Medium-High (Primary pedagogical & UX friction observed during Number Sense testing; interactive primitives themselves were not the bottleneck)

### 1. Observed Friction
1. **Cramped Teaching Area / Stacked UI Chrome:** Too many stacked headers above the Stage 0 canvas (including duplicate mission text across banner/header layers), leaving the actual teaching area feeling squeezed instead of a clean, center-stage whiteboard.
2. **Pedagogy & Tone (Abstract Before Concrete):** Intro lessons tended to open with abstract, out-of-context copy and glossary definitions instead of hooking the learner with a concrete problem first and building intuition from there.
3. **Pacing:** Storyboard beats auto-advance too quickly before a clear idea or question has landed with the student.
4. **Visual-to-Concept Mismatch:** Some Stage 0 template graphics did not match the mental model being taught (for example, displaying a number-line hop for a two-group block transfer). Fancy graphics are not always needed—clarity and alignment between the numbers, text, and visuals on the canvas matter most.

*(Note: Specific examples such as whiteboard-style equations or concrete hooks illustrate the desired teaching tone and visual clarity, not rigid component specs.)*

### 2. Resolution Progress & Remaining Direction
- **✅ Focus Mode UI Pass (Completed 2026-12-02):**
  - Collapsed the 3-row header + Track Cockpit into a single adaptive slim header (`← Tracks/Library`, `Step (1/N) ▾` popover with Track steps + `Field Guide PDF` links, compact Stage pills, Profile, Sound, and `⚙️` Admin menu) in [src/app/page.tsx](file:///Users/gustavo/dev/projects/ai_tutor/src/app/page.tsx).
  - Hid the duplicate `YOUR MISSION` banner and `Stage 0 · Concept Lesson` sub-header during `INTRO` while preserving a slim persistent mission bar in `STAGE` and `PAPER_CHECKPOINT` modes.
  - Expanded the desktop/iPad layout to a `70/30` split (`lg:grid-cols-[minmax(0,1fr)_360px]`), collapsed the Storyboard speed selector into a single cycling pill (`0.75x / 0.95x / 1x`) in [src/components/scenes/ConceptStoryboardScene.tsx](file:///Users/gustavo/dev/projects/ai_tutor/src/components/scenes/ConceptStoryboardScene.tsx), and unified `< Prev`, `Pause/Resume`, `Next Beat >`, and `Start Practice →` into a centered transport bar directly beneath the `INTRO` viewport.
  - Streamlined [src/components/TutorDock.tsx](file:///Users/gustavo/dev/projects/ai_tutor/src/components/TutorDock.tsx) (`Lesson Guide` / live state subtext, hid redundant `INTRO` replay/coachNote clutter, and kept `TAP TO TALK` + `Ask Coach` keyboard fallback).
- **🟡 Remaining Content, Visual & Pacing Resolution (Scheduled for Phase 11C via ADR-017):**
  - **Root Upgrade (`THEATER_BUNDLE` + `MediaTheaterScene.tsx`):** Replace template-constrained Stage 0 rendering on flagship modules with an offline "layer-first, code-driven motion" Remotion pipeline (layered transparent/vector assets + crisp live math typography + pre-baked Coach Mia TTS & SFX compiled into a single continuous chaptered `.mp4` + `manifest.json` + React `Pause & Predict` checkpoints).
  - **Reusable Art-Direction & Pedagogy Skill (`.agents/skills/author-theater-lesson/SKILL.md`):** Enforce concrete-first hook structure (problem hook → visual build → pattern reveal → vocabulary last), 1–1.5s visual holds after key reveals, and mental-model-aligned manipulatives, validated first on the `nb-00-number-sense-superpower` vertical slice.
- **Schedule:** Non-blocking for **Phase 11B** (Household Security Gate & Vercel Deploy); scheduled for full resolution in **Phase 11C** ([docs/04-roadmap.md](./docs/04-roadmap.md)).
