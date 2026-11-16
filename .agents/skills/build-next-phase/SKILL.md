---
name: build-next-phase
description: >-
  Use this skill whenever the user wants to plan, review, or execute the next phase or milestone
  from the product roadmap (docs/04-roadmap.md). Enforces the Model Selection Advisor,
  Phase Approval Gate, build verification, and roadmap tracking.
---

# Build Next Phase Workflow

Follow this exact step-by-step runbook whenever advancing product development along the roadmap.

## Step 1: Load Current Roadmap & Architecture State
1. Read [docs/04-roadmap.md](../../../docs/04-roadmap.md) to identify the active or requested phase.
2. Read [docs/02-architecture-and-spec.md](../../../docs/02-architecture-and-spec.md) and [docs/03-decisions-adr.md](../../../docs/03-decisions-adr.md) to ensure full compliance with all architectural laws.

## Step 2: Present the Phase Plan & Model Recommendation (STOP Gate)
**CRITICAL:** Do **not** edit application source files (`src/**`) before completing this gate!
Present a concise brief to the user containing:
1. **Recommended Model Tier:** State the model tier recommended in `docs/04-roadmap.md` for this phase (e.g., 🧠 *Pro / High Reasoning*, ⚡ *Balanced / Medium*, or 🚀 *Fast / Flash*) so the user can confirm or switch models before execution.
2. **Deliverables & File Changes:** List the exact files in `src/` to be created or modified and how they fit together.
3. **Design Check / Brainstorming Prompt:** Highlight any subtle UX or technical choices in this phase and ask: *"Would you like to brainstorm or adjust any part of this phase plan, or shall we execute it?"*

Wait for the user's explicit approval before proceeding to Step 3.

## Step 3: Execute & Verify
Once the user approves:
1. Implement the planned files cleanly following the specifications in `docs/02-architecture-and-spec.md`.
2. Run verification commands in the terminal:
   - `bun run build` (must exit with code `0` and zero TypeScript/lint errors).
3. If any verification fails, fix the issue and re-verify before reporting completion.

## Step 4: Synchronize Roadmap & Docs
1. Mark the completed deliverables with `[x]` in [docs/04-roadmap.md](../../../docs/04-roadmap.md) and update the phase status badge.
2. If any new architectural nuance was discovered and agreed upon during the phase, append or update the entry in [docs/03-decisions-adr.md](../../../docs/03-decisions-adr.md).
