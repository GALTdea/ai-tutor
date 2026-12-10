---
name: author-theater-lesson
description: >-
  Use this skill when designing, scripting, or rendering a Stage 0 THEATER_BUNDLE
  animated concept lesson (manifest.json + chaptered .mp4 + captions.vtt) via
  tools/theater-pipeline/. Enforces WonderMath visual art direction, Nano Banana 3
  layer slots, and ISSUE-004 concrete-first pedagogy.
---

# Author a Stage 0 `THEATER_BUNDLE` Concept Lesson

## Recommended Model Tier
- ⚡ **Argon / Hydrogen (Medium)** for scripting beats, designing visual layers, and rendering via `tools/theater-pipeline/`.

---

## 1. Pedagogical Rules (`ISSUE-004` Concrete-First Standard)
1. **Concrete Hook Before Vocabulary (Never Abstract First):**
   - **Beat 1 (Concrete Dilemma):** Open with a tangible puzzle or messy number/object problem (e.g., *"You have 38 blocks and 25 more—how can you add them in your head without counting one by one?"*).
   - **Beats 2–N-1 (Physical Manipulation -> Pattern Discovery):** Show objects physically sliding, splitting, or grouping on the grid board. Let the visual transform prove *why* the trick works before naming any math term.
   - **Final Beat (Name the Superpower + Bridge to Stage 1):** Name the strategy only after the student has seen it work, then bridge directly into Stage 1 hands-on practice.
2. **One Idea Per Beat (~12–22s, 18–35 Spoken Words):**
   - Keep `narration` TTS-safe: spell out fractions (`"one-half"`, `"three-fourths"`), avoid Markdown/LaTeX, and use `...` or `—` for natural breathing pauses.
   - Include a **`1.0s–1.5s` visual hold** (`holdAfterSec`) at the end of every beat so the final visual state lands before advancing.
3. **2–3 `Pause & Predict` Checkpoints (Placed *Before* the Reveal):**
   - Place checkpoints at the end of a setup beat *right before* the answer animates, asking a quick 2–3 choice prediction (`options[]` with `isCorrect`).
4. **Grounded `visualSummary` for Coach Mia Q&A:**
   - Every beat must include a plain-English `visualSummary` describing exact numbers, colors, and positions on screen so `buildIntroSystemPrompt()` keeps "Pause & Ask Coach" grounded.

---

## 2. WonderMath Visual Art Direction (Layer-First Puppet Show)
- **Resolution & FPS:** `1280 × 720` (16:9 HD, lightweight & razor-sharp on iPads) at `30 fps`, rendered as **one continuous chaptered H.264 `.mp4`** (`yuv420p`, `+faststart`) for seamless iPad Safari playback and `206` seeking.
- **Background Plate (`layer: background`):** Warm paper `#FBF9F5` with subtle `#E7E2D8` grid lines (`36px` spacing) and soft vignette—never noisy gradients behind math numbers.
- **Crisp Math Typography (`layer: typography`):** Always render equations, labels, and callouts as live Remotion/HTML text (`ui-rounded, 'SF Pro Rounded', system-ui`), **never** baked into raster images. High-contrast slate-900 (`#0F172A`) ink on white/cream cards, with indigo (`#4F46E5`) for primary focus, amber (`#F59E0B`) for moved/transferred pieces, and emerald (`#10B981`) for completed friendly groups (like tens!).
- **Tactile Manipulative Layers (`layer: manipulatives`):**
  - Snap-cubes (`36×36px` rounded squares with subtle stud highlight & 3D bottom lip), ten-frames (`5×2` crisp frame), and number jumps use separated SVG components or **Nano Banana 3 transparent PNG/SVG layer overrides** passed via `assetSlots`.
- **Coach Mia Guide (`layer: coach`):** Bottom-left or corner Coach Mia card with expressive poses (`"encouraging" | "thinking" | "celebrating" | "pointing"`), swappable via `assetSlots.coachPoses`.
- **Motion & Easing:** Smooth spring transfers (`damping: 18, stiffness: 140`) for sliding pieces across groups; never snap pieces instantaneously without a visible travel path.

---

## 3. Isolated Pipeline Workflow (`tools/theater-pipeline/`)
1. Define or edit a lesson script under `tools/theater-pipeline/src/lessons/<moduleId>.ts`.
2. (Optional) Drop Nano Banana 3 transparent layers into `tools/theater-pipeline/assets/<moduleId>/` and reference them in the lesson's `assetSlots`.
3. Run inside `tools/theater-pipeline/`:
   ```bash
   npm run build-bundle -- --lesson nb-00-number-sense-superpower
   ```
   This pre-bakes beat audio (using `.env.local` `GEMINI_API_KEY` / `OPENAI_API_KEY`, or macOS/silent fallback offline), measures exact durations via `ffprobe`, renders the chaptered `lesson.mp4`, and writes `manifest.json` + `captions.vtt` into `public/content/media/<moduleId>/`.
4. Reference `manifestUrl: "/content/media/<moduleId>/manifest.json"` in `public/content/modules/<moduleId>.tutor.json` and run `npm run test:cartridges` from the repo root.
