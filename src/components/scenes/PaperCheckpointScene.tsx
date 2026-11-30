"use client";

import React, { useEffect, useState } from "react";
import { PaperCheckpointStep, TrackPdfAttachment } from "@/lib/cartridge/trackSchema";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Lightbulb,
  PenTool,
  Sparkles,
} from "lucide-react";

interface PaperCheckpointSceneProps {
  step: PaperCheckpointStep;
  linkedPdf?: TrackPdfAttachment | null;
  paperReady: boolean;
  completed: boolean;
  onMarkPaperReady: () => void;
}

export function PaperCheckpointScene({
  step,
  linkedPdf,
  paperReady,
  completed,
  onMarkPaperReady,
}: PaperCheckpointSceneProps) {
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});

  useEffect(() => {
    setCheckedItems({});
  }, [step.id]);

  const toggleItem = (idx: number) => {
    setCheckedItems((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <div className="rounded-[28px] border-2 border-[#E7E2D8] bg-white p-5 md:p-7 tactile-card space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-[#F1EDE4] pb-4">
        <div className="flex items-start gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-2xl shadow-sm">
            {step.icon || "✏️"}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-amber-900">
                <PenTool className="h-3 w-3" />
                Paper Checkpoint
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                <Clock className="h-3 w-3" />
                ~{step.estimatedMinutes} min
              </span>
              {completed && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-black text-emerald-800">
                  <CheckCircle2 className="h-3 w-3" />
                  Completed
                </span>
              )}
            </div>
            <h2 className="mt-1.5 text-xl font-black text-slate-800">
              {step.title}
            </h2>
            {step.subtitle && (
              <p className="text-sm font-semibold text-slate-500">
                {step.subtitle}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Linked PDF Worksheet / Field Guide Banner */}
      {(linkedPdf || step.pageHint) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-amber-200 bg-amber-50/70 px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-amber-700 shadow-xs">
              <FileText className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-black text-amber-950">
                {linkedPdf ? linkedPdf.title : "Printed Field Guide / Notebook"}
              </div>
              <div className="text-[11px] font-semibold text-amber-800">
                {step.pageHint ||
                  linkedPdf?.description ||
                  "Grab your pencil and follow the steps below on paper."}
              </div>
            </div>
          </div>
          {linkedPdf && (
            <a
              href={linkedPdf.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-black text-amber-900 hover:bg-amber-100"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open PDF
            </a>
          )}
        </div>
      )}

      {/* Pencil-and-Paper Checklist */}
      <div className="space-y-2.5">
        <div className="text-xs font-black uppercase tracking-wider text-slate-400">
          Your Pencil &amp; Paper Mission (Tap to check off as you go)
        </div>
        <div className="space-y-2">
          {step.instructions.map((instruction, idx) => {
            const isChecked = Boolean(checkedItems[idx]);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => toggleItem(idx)}
                className={`flex w-full items-start gap-3 rounded-2xl border-2 px-4 py-3 text-left transition-colors cursor-pointer ${
                  isChecked
                    ? "border-emerald-300 bg-emerald-50/60"
                    : "border-[#E7E2D8] bg-[#FCFBF8] hover:border-indigo-300 hover:bg-white"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-black transition-colors ${
                    isChecked
                      ? "bg-emerald-500 text-white"
                      : "border-2 border-slate-300 bg-white text-slate-500"
                  }`}
                >
                  {isChecked ? "✓" : idx + 1}
                </span>
                <span
                  className={`text-sm md:text-base font-bold leading-snug ${
                    isChecked ? "text-emerald-950 line-through decoration-emerald-400/60" : "text-slate-700"
                  }`}
                >
                  {instruction}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Optional Visual Tip */}
      {step.exampleTip && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-indigo-200 bg-indigo-50/60 px-4 py-3 text-xs font-semibold text-indigo-950">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
          <span>{step.exampleTip}</span>
        </div>
      )}

      {/* Action Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#F1EDE4] pt-4">
        {!paperReady ? (
          <>
            <p className="text-xs font-semibold text-slate-500">
              Work at your own pace with pencil and paper—tap when you&apos;re ready to share with Coach Mia.
            </p>
            <button
              type="button"
              onClick={onMarkPaperReady}
              className="tactile-btn-primary flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-black text-white cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              I Finished My Paper Work
            </button>
          </>
        ) : (
          <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3">
            <span className="flex items-center gap-2 text-xs font-black text-emerald-900">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Paper work ready! Answer Coach Mia&apos;s quick check-in on the right to complete this checkpoint.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
