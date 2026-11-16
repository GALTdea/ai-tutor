---
name: evolve-product
description: >-
  Use this skill whenever the user wants to rethink the product vision, change roadmap priorities,
  add or remove features, or revise an architectural decision. Ensures ripple-effect analysis
  and synchronized updates across AGENTS.md and all docs/*.md files.
---

# Evolve Product & Priorities Workflow

Use this runbook whenever the user says they want to rethink part of the product, reprioritize phases, or add/remove features.

## Step 1: Read Current Source of Truth
Read the relevant sections of:
- [AGENTS.md](../../../AGENTS.md)
- [docs/01-product-vision.md](../../../docs/01-product-vision.md)
- [docs/02-architecture-and-spec.md](../../../docs/02-architecture-and-spec.md)
- [docs/03-decisions-adr.md](../../../docs/03-decisions-adr.md)
- [docs/04-roadmap.md](../../../docs/04-roadmap.md)

## Step 2: Analyze Ripple Effects & Brainstorm First
Before editing the docs:
1. Summarize what the proposed change affects (e.g., Does it change the `.tutor.json` schema? Does it supersede an existing ADR in `03-decisions-adr.md`? Does it reorder phases in `04-roadmap.md`?).
2. Highlight any trade-offs (complexity, student UX, security, or timeline) and confirm with the user how they want to resolve them.

## Step 3: Synchronize All Documentation Files Together
Once the user confirms the new direction, update **all** affected documentation files in a single pass so no file contradicts another:
1. Update [AGENTS.md](../../../AGENTS.md) if any core law or scope boundary changed.
2. Update [docs/01-product-vision.md](../../../docs/01-product-vision.md) if user workflows or MVP vs. Post-MVP scope changed.
3. Update [docs/02-architecture-and-spec.md](../../../docs/02-architecture-and-spec.md) and [docs/05-cartridge-authoring-guide.md](../../../docs/05-cartridge-authoring-guide.md) if the cartridge or primitive spec changed.
4. Record a new ADR (or mark an old ADR as `Superseded`) in [docs/03-decisions-adr.md](../../../docs/03-decisions-adr.md).
5. Update phase order, deliverables, and model recommendations in [docs/04-roadmap.md](../../../docs/04-roadmap.md).
