# 01 — Product Vision: Open-Source Socratic Learning Console

## 1. Executive Summary

We are building an **Open-Source K-8 Socratic Learning Console**—anchored by a flagship math curriculum (**WonderMath**) tailored for two daughters, while empowering parents, educators, and contributors to create interactive modules across any math topic, science, history, or ELA universe.

Think of the platform like a **Game Console + Open Cartridge Ecosystem + Curated Learning Tracks**:
- **The Host Console (The Web App):** Provides the universal learning loop—an interactive manipulative tabletop powered by **7 domain-agnostic cognitive primitives** and **curated `visualPack` universes**, push-to-talk voice recognition (STT), expressive voice playback (TTS) with a one-click **Silence / Read-Along toggle**, a Socratic AI tutor dock, a local **0ms Deterministic Referee with Circuit Breakers**, **Student Profiles ("Seed + Living Profile")**, and a **Track & Module Catalog (`TrackCatalogRepository`)**.
- **The Teaching Cartridges (`.tutor.json`):** Self-contained, pure-JSON lesson files that define a multi-stage interactive lesson by pairing one of the 7 cognitive primitives (`RADIAL_SORTING_TABLE`, `FRACTION_BAR_SLICER`, `BOSS_ERROR_WHITEBOARD`, `BUCKET_CLASSIFIER`, `SEQUENCE_TRACK`, `NODE_TREE_BUILDER`, `HOTSPOT_CANVAS`) with a curated `visualPack` (`"space-station"`, `"alchemist-lab"`, `"bakery-kitchen"`, `"ancient-atlas"`, etc.), safe semantic theme tokens, deterministic board goals, and a declarative **Director's Playbook** (Core Metaphor, 4 Prompt Buckets, and Plain-English Trap Cards).
- **Learning Tracks (`Track` Bundles):** Curated multi-module learning bundles (starting with **Skill Sprint** in MVP) that string ordered `.tutor.json` modules from a shared module pool together with printable **PDF attachments** (worksheets, Field Guides, scratchpads, or answer keys stored at `/content/tracks/.../*.pdf` or external `https://` URLs) so families and public launch learners can progress through complete topics end-to-end.

---

## 2. Target Personas & Core Workflows

### Persona A: The Student (Each Daughter)
- **Profile Launch:** Selects her own profile (seeded initially with her **Name, Age, and Grade**) and sees her current chapter and next module in her curriculum.
- **Calm, Uninterrupted Tabletop ("Quiet Hands, Student-Initiated Check"):**
  1. **Manipulate in Peace:** While she drags, sorts, orders, or slices visual pieces on the board, she works without unsolicited AI interruptions or premature `Board Solved!` spoilers.
  2. **Student-Initiated Check, Help & Verbalize:** When she clicks **"Check My Work"** (or **"Help / Hint"**), the 0ms Deterministic Referee evaluates her board, reveals feedback, and triggers Coach Mia via the stage's **Director's Playbook** and her **Student Context Card**.
  3. **Voice or Quiet Read-Along:** She can listen to the expressive voice or toggle **Mute / Silence Voice** anytime to work quietly.

### Persona B: The Sole Creator & Admin (Launch Publisher) & Future Community Creators
- **MVP Sole-Creator Launch Catalog (`public/content/`):** For the public MVP launch, the platform author curates complete **Tracks** (using the **Skill Sprint** format), shared `.tutor.json` modules, and printable `.pdf` attachments committed under `public/content/` (or linked via `https://`). Every visitor immediately shares the same curated Tracks with lazy-loaded modules.
- **Unified Admin Console (`⚙️ → Admin Console` / `Parent Family Hub`):** Provides a single no-PIN pre-deployment admin workspace with three tabs:
  - **Overview & Learners:** Manage child profiles, assign or remove Tracks per child, inspect per-child Track/module/stage completion and 3-strike struggle targets, and launch into any child's view.
  - **Tracks (Create, Compose, Edit, Delete):** View published and local admin Tracks, create new Tracks, compose/reorder modules from both published modules and local drafts, attach PDFs (`/content/...` or `https://`), delete Tracks, and export `catalog.json` for publishing to `public/content/`.
  - **Modules:** Inspect all published and local draft modules, see which Track(s) each module belongs to (or whether it is currently **Standalone**), attach standalone modules to Tracks, import/export/delete drafts, and edit Chapter/Order/Skills metadata.
- **Local Draft & Track Sandboxes (`localStorage` Bridge to Shared DB):** Before committing new `.tutor.json` drafts or Tracks to `public/content/` (or migrating to the Phase 12 shared database), the admin can import drafts and create/edit/delete Tracks in `localStorage` merged seamlessly into `TrackCatalogRepository`.
- **Understanding Each Learner's Profile:**
  - Starts with a lightweight seed (**Name, Age, Grade**).
  - As a student completes modules and Tracks, the system organically updates her **Living Profile**—recording her **strengths**, **active deficits**, **trap cards triggered**, and **visual vs. verbal fluency**.
- **Post-Deployment Cloud DB, Admin Auth/Permissions & Creator Studio (Phase 12):** Moving admin-created Tracks and modules from `localStorage` + static `public/content/` into a shared database (so other users can immediately browse and assign admin-curated Tracks to their children), adding Admin authentication & role permissions, cloud parent login & multi-device sync, cloud PDF uploads, additional Track formats (*Big Idea Inquiry*, *Book Companion*, *Skill Tree*, *Full Course*), and hybrid/review dynamics (*Paper Checkpoints*, *Synthesis Boss* capstones, *1-Minute Warm-Ups*) are scheduled for post-MVP phases.

---

## 3. Explicit MVP Scope vs. Universal Primitive Expansion (Phase 6)

| Capability | Family Foundation (Phases 1–5 ✅) | Universal Console Expansion (Phase 6A–6C) |
| :--- | :--- | :--- |
| **Core Architecture** | ✅ Pure-JSON `.tutor.json` Cartridges + 3 Fraction/Debug Primitives | ✅ **7 Universal Cognitive Primitives** (`BUCKET_CLASSIFIER`, `SEQUENCE_TRACK` w/ `NUMBER_LINE`, `NODE_TREE_BUILDER`, `HOTSPOT_CANVAS`, Universal `BOSS_ERROR_WHITEBOARD`) |
| **Visual Art & Themes** | ✅ `ThemeTokens` + legacy `visualVariant` | ✅ **Decoupled `layoutMode` + 9 Curated `visualPack` Universes** + Safe Token Overrides (100% backward-compatible with `visualVariant`) |
| **Tutor Pedagogy Engine** | ✅ **Director's Playbook** (4 Prompt Buckets + Plain-English Trap Cards + Just-in-Time Stage Injection) | ✅ Multi-subject & multi-universe authoring prompt |
| **Referee & Pacing** | ✅ **0ms Referee + Circuit Breakers** (Quiet Manipulation, 3-Strike Scaffold, Two-Key Gate) | ✅ 0ms Referee + 4-Point Import Validation across all 7 primitives |
| **Voice & UX Controls** | ✅ Expressive Cloud TTS + **Silence / Mute Voice Toggle** + Engine Transparency | ✅ Pluggable Voice Adapters (Phase 6C) |
| **Student Profiles** | ✅ Simple **Seed (Name, Age, Grade)** + **Living Profile** (Strengths, Deficits, Trap Cards hit) | ✅ Cross-primitive skill & deficit tracking |
| **Curriculum & Track Packaging** | ✅ Chapter / Skill Organizer (`localStorage`) | ✅ **Phase 9–9.8:** Repo-hosted **Tracks** (`Skill Sprint`, shared module pool + `.pdf` attachments) via `TrackCatalogRepository` + `localStorage` Module & Admin Track Sandboxes (`Export catalog.json`); **Post-Deployment (Phase 12):** Shared DB Track/Module persistence for all families, Admin Auth/Permissions, cloud PDF uploads, extra formats (*Skill Tree*, *Book Companion*), and hybrid/review dynamics |
| **In-Browser Admin Console & Track Builder** | ❌ Deferred pre-Phase 9.8 | ✅ **Phase 9.8:** Unified 3-tab **Admin Console** (Overview/Learners, Tracks CRUD, Modules & Track Membership) in `localStorage` (no PIN pre-deploy); **Phase 12:** DB-backed Admin Studio + Auth/RBAC |
| **Raw Hex/SVG or Untrusted JS in JSON** | ❌ **Explicit Non-Goal** (100% pure JSON, contrast-safe curated packs) | ❌ Rejected permanently to prevent contrast bugs, broken SVGs, and XSS |
