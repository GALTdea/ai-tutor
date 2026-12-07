"use client";

import React from "react";
import Link from "next/link";
import { Check, Copy, ShieldCheck } from "lucide-react";

interface CreatorCheatSheetProps {
  copiedPrompt: boolean;
  onCopyPrompt: () => void;
  onGoToImport?: () => void;
}

export function CreatorCheatSheet({
  copiedPrompt,
  onCopyPrompt,
  onGoToImport,
}: CreatorCheatSheetProps) {
  return (
    <div className="space-y-5">
      {/* Step-by-Step Banner */}
      <div className="rounded-2xl border-2 border-indigo-200 bg-indigo-50/70 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1 max-w-lg">
          <h3 className="text-sm font-black text-indigo-950">
            3-Step Module Authoring Workflow
          </h3>
          <p className="text-xs font-semibold text-indigo-800/85 leading-relaxed">
            Copy our Builder Prompt, tell Gemini/Claude/ChatGPT the grade, theme,
            and skill goal you want, then paste or upload the JSON in the Modules
            &amp; Draft Sandbox tab.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCopyPrompt}
            className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-black text-white shadow-sm hover:bg-indigo-700 cursor-pointer"
          >
            {copiedPrompt ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy AI Builder Prompt
              </>
            )}
          </button>
          {onGoToImport ? (
            <button
              type="button"
              onClick={onGoToImport}
              className="rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs font-black text-indigo-700 hover:bg-indigo-50 cursor-pointer"
            >
              Go to Draft Sandbox &rarr;
            </button>
          ) : (
            <Link
              href="/admin/modules"
              className="rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs font-black text-indigo-700 hover:bg-indigo-50"
            >
              Go to Draft Sandbox &rarr;
            </Link>
          )}
        </div>
      </div>

      {/* 3 Core Visual Game Boards Summary */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
          1. Example Visual Game Boards (7 Universal Primitives Supported)
        </h3>
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-2xl border-2 border-[#E7E2D8] bg-[#FCFBF8] p-3.5 space-y-1.5">
            <div className="text-xs font-black text-amber-800">
              🍊 RADIAL_SORTING_TABLE
            </div>
            <p className="text-[11px] font-semibold text-slate-600 leading-relaxed">
              Circular slices (1/2, 1/3, 1/4, 1/6, 1/8) dragged onto 1–4 plates.
              Reskins to citrus, pizza, or pie.
            </p>
            <div className="text-[10px] font-mono text-slate-400 pt-1">
              Goals: EXACT_CONTAINER_COUNTS, EQUAL_CONTAINER_SUMS,
              TARGET_CONTAINER_SUM
            </div>
          </div>

          <div className="rounded-2xl border-2 border-[#E7E2D8] bg-[#FCFBF8] p-3.5 space-y-1.5">
            <div className="text-xs font-black text-indigo-800">
              🥋 FRACTION_BAR_SLICER
            </div>
            <p className="text-[11px] font-semibold text-slate-600 leading-relaxed">
              Two horizontal bars or liquid bowls with alignment lasers that
              students slice to match denominators.
            </p>
            <div className="text-[10px] font-mono text-slate-400 pt-1">
              Goals: CONCEPTUAL_CHECK_ONLY, BARS_ALIGNED
            </div>
          </div>

          <div className="rounded-2xl border-2 border-[#E7E2D8] bg-[#FCFBF8] p-3.5 space-y-1.5">
            <div className="text-xs font-black text-violet-800">
              🤖 BOSS_ERROR_WHITEBOARD
            </div>
            <p className="text-[11px] font-semibold text-slate-600 leading-relaxed">
              A character whiteboard showing a classic fraction or concept
              glitch for the student to debug and teach back.
            </p>
            <div className="text-[10px] font-mono text-slate-400 pt-1">
              Goal: ERROR_WHITEBOARD_FIXED
            </div>
          </div>
        </div>
      </div>

      {/* Director's Playbook Buckets + Built-in Safety Checks */}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl border-2 border-[#E7E2D8] bg-white p-4 space-y-2">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">
            2. Director&apos;s Playbook (Per Stage)
          </h4>
          <ul className="space-y-1.5 text-xs font-semibold text-slate-600">
            <li>
              • <strong>Hook &amp; Analogy:</strong> Physical metaphor for the
              puzzle.
            </li>
            <li>
              • <strong>Tone &amp; Pacing:</strong> How Coach Mia paces this
              stage.
            </li>
            <li>
              • <strong>Never Do List:</strong> Banned jargon or spoilers.
            </li>
            <li>
              • <strong>Mastery Vibe:</strong> What true understanding sounds
              like when she explains why.
            </li>
            <li>
              • <strong>Trap Cards:</strong> Plain-English mistakes + Socratic
              moves.
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/50 p-4 space-y-2">
          <h4 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-900">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            3. Automatic Import Safety Checks
          </h4>
          <ul className="space-y-1.5 text-xs font-semibold text-emerald-900/80">
            <li>
              • <strong>Equal Split Check:</strong> Verifies{" "}
              <code>initialPieces</code> can actually divide evenly across
              plates.
            </li>
            <li>
              • <strong>Target Reachability:</strong> Ensures recipe sums are
              mathematically possible.
            </li>
            <li>
              • <strong>Bar Subdivision Check:</strong> Confirms both bars can
              slice into <code>targetCommonDenominator</code>.
            </li>
            <li>
              • <strong>Scaffold Safety:</strong> Blocks mismatched denominator
              animations on import.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
