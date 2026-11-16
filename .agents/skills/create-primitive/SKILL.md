---
name: create-primitive
description: >-
  Use this skill when adding a new reusable Tier-1 React Manipulative Primitive
  (e.g., NUMBER_LINE, BALANCE_SCALE, CONCEPT_SORT_CARDS) to the Host Console.
---

# Create a Tier-1 Manipulative Primitive

## Recommended Model Tier
- 🧠 **Pro / High Reasoning** for schema & referee design; ⚡ **Balanced / Medium** for UI component implementation.

## Architectural Checklist for Every New Primitive
To keep cartridges 100% pure JSON and preserve the Two-Key Socratic Referee, every new Tier-1 Primitive MUST implement four parts:

1. **Zod Config & Referee Goal Schema (`src/lib/cartridge/schema.ts`):**
   - Define the primitive's `config` schema and supported `referee.boardGoal` / `misconceptionTriggers` types.
2. **Deterministic Referee & English State Serializer (`src/lib/cartridge/referee.ts`):**
   - Implement `0ms` local evaluation of `boardGoal` and `misconceptionTriggers`.
   - Implement `serializePrimitiveState(stage, boardState) -> string` so the AI tutor gets a plain-English snapshot of the board without putting code inside `.tutor.json`.
3. **Theme Token Support (`src/components/scenes/...`):**
   - Render `stage.theme` (`badgeEmoji`, `badgeLabel`, `accentColor`, `itemSingular`, `itemPlural`, `visualVariant`) so creators can skin the primitive for any story.
4. **Documentation Sync:**
   - Document the new primitive's `config` and `referee` options in [docs/02-architecture-and-spec.md](../../../docs/02-architecture-and-spec.md) and [docs/05-cartridge-authoring-guide.md](../../../docs/05-cartridge-authoring-guide.md) so external AI tools know how to use it.
