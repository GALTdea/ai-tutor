"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { computeTrackProgress } from "@/lib/cartridge/trackRepository";
import { isLocalContentPdfUrl, TrackStepSpec } from "@/lib/cartridge/trackSchema";
import { resolveProfileActiveTrack } from "@/lib/profile/profileStore";
import { useAppWorkspace } from "@/providers/AppWorkspaceProvider";
import { AdminMenuPopover } from "@/components/AdminMenuPopover";
import { ProfileModal } from "@/components/ProfileModal";
import {
  ArrowLeft,
  BookOpen,
  Download,
  ExternalLink,
  FileText,
  Layers,
  Play,
} from "lucide-react";

const PDF_CATEGORY_LABELS: Record<string, string> = {
  "field-guide": "Field Guide",
  worksheet: "Worksheet",
  "answer-key": "Answer Key",
  reference: "Reference",
};

export default function TracksLibraryPage() {
  const router = useRouter();
  const {
    isHydrated,
    visibleLibraryTracks,
    tracks,
    moduleSummaries,
    activeProfile,
    profiles,
    selectActiveProfile,
    isAdminMode,
    isProfileModalOpen,
    openProfileModal,
    closeProfileModal,
  } = useAppWorkspace();

  const [navigatingKey, setNavigatingKey] = useState<string | null>(null);

  const activeTrackForProfile = resolveProfileActiveTrack(
    visibleLibraryTracks,
    activeProfile
  );
  const currentActiveTrackId = activeTrackForProfile?.manifest.id ?? null;

  const navigateToStep = (
    step: TrackStepSpec,
    trackId: string,
    options?: { smartResume?: boolean }
  ) => {
    const key = step.type === "paper_checkpoint" ? step.id : step.moduleId;
    setNavigatingKey(key);
    const encodedTrack = encodeURIComponent(trackId);
    if (step.type === "paper_checkpoint") {
      router.push(
        `/?track=${encodedTrack}&checkpoint=${encodeURIComponent(step.id)}`
      );
      return;
    }
    const resumeFlag = options?.smartResume === false ? "0" : "1";
    router.push(
      `/?track=${encodedTrack}&module=${encodeURIComponent(step.moduleId)}&resume=${resumeFlag}`
    );
  };

  return (
    <div className="min-h-screen canvas-dot-grid flex flex-col">
      {/* Slim Kid-Friendly Tracks Header */}
      <header className="sticky top-0 z-30 border-b-2 border-[#E7E2D8] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 md:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-black text-slate-700 hover:bg-slate-100 hover:text-indigo-700 transition-colors shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Lesson</span>
            </Link>

            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
                <BookOpen className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-black text-slate-800">
                  Learning Tracks
                </h1>
                <p className="truncate text-xs font-semibold text-slate-400">
                  Pick a Learning Track or jump into any step to practice or
                  redo
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAdminMode && (
              <Link
                href="/admin/tracks"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-black text-indigo-700 hover:bg-indigo-100"
              >
                <Layers className="h-3.5 w-3.5" />
                Manage Tracks &rarr;
              </Link>
            )}

            <button
              type="button"
              onClick={openProfileModal}
              title="Switch learner profile or view progress"
              className="flex h-9 items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50/90 px-3 text-xs font-black text-amber-950 hover:bg-amber-100 cursor-pointer transition-colors"
            >
              <span>{activeProfile.avatar}</span>
              <span>{activeProfile.name}</span>
            </button>

            <AdminMenuPopover />
          </div>
        </div>
      </header>

      {/* Main Tracks Feed */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 md:px-6">
        {!isHydrated ? (
          <div className="rounded-[28px] bg-white p-12 text-center text-sm font-bold text-slate-400 tactile-card">
            Loading Learning Tracks...
          </div>
        ) : visibleLibraryTracks.length === 0 ? (
          <div className="rounded-[28px] border-2 border-dashed border-[#E7E2D8] bg-white p-8 text-center space-y-3 tactile-card">
            <p className="text-sm font-bold text-slate-500">
              {isAdminMode
                ? "No published Tracks found yet."
                : `No Learning Tracks assigned to ${activeProfile.name} yet.`}
            </p>
            <Link
              href={isAdminMode ? "/admin/tracks" : "/admin/learners"}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-black text-indigo-700 hover:bg-indigo-100"
            >
              {isAdminMode
                ? "Create a Track in Admin Console →"
                : "Assign Tracks in Admin Console →"}
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {visibleLibraryTracks.map((track) => {
              const progress = computeTrackProgress(
                track,
                moduleSummaries,
                activeProfile
              );
              const pct =
                progress.totalCount > 0
                  ? Math.round(
                      (progress.completedCount / progress.totalCount) * 100
                    )
                  : 0;
              const isCurrentTrack = currentActiveTrackId === track.manifest.id;
              const hasStartedAny = progress.steps.some(
                (s) => s.completed || s.badge === "in_progress"
              );
              const primaryCtaLabel = progress.isTrackCompleted
                ? "Redo Track"
                : hasStartedAny || isCurrentTrack
                  ? `Continue Step ${progress.nextStepIndex + 1} →`
                  : "Start Track";

              return (
                <section
                  key={`${activeProfile.id}:${track.manifest.id}`}
                  className={`rounded-[28px] border-2 bg-white p-5 md:p-6 space-y-4 transition-colors tactile-card ${
                    isCurrentTrack
                      ? "border-indigo-400 bg-indigo-50/20"
                      : "border-[#E7E2D8]"
                  }`}
                >
                  {/* Track Header */}
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-4 flex-1 min-w-[240px]">
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-100 to-amber-200 text-4xl shadow-sm">
                        {track.manifest.icon}
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-lg font-black text-slate-800">
                            {track.manifest.title}
                          </h2>
                          <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-black uppercase text-indigo-800">
                            Skill Sprint
                          </span>
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800">
                            {track.manifest.gradeLevel}
                          </span>
                          {track.manifest.estimatedMinutes && (
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                              ~{track.manifest.estimatedMinutes} min
                            </span>
                          )}
                        </div>
                        {track.manifest.subtitle && (
                          <p className="text-xs font-bold text-indigo-700/80">
                            {track.manifest.subtitle}
                          </p>
                        )}
                        <p className="text-xs font-semibold text-slate-500 leading-relaxed">
                          {track.manifest.description}
                        </p>
                      </div>
                    </div>

                    {progress.nextStep && (
                      <button
                        type="button"
                        disabled={navigatingKey !== null}
                        onClick={() =>
                          navigateToStep(
                            progress.nextStep!,
                            track.manifest.id,
                            { smartResume: !progress.isTrackCompleted }
                          )
                        }
                        className="tactile-btn-primary flex items-center gap-1.5 rounded-2xl px-5 py-3 text-xs font-black text-white disabled:opacity-50 cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        {navigatingKey === progress.nextModuleId
                          ? "Loading..."
                          : primaryCtaLabel}
                      </button>
                    )}
                  </div>

                  {/* Track Progress Bar */}
                  <div className="flex items-center gap-3">
                    <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs font-black text-slate-700 whitespace-nowrap">
                      {progress.completedCount} / {progress.totalCount}{" "}
                      Completed
                    </span>
                  </div>

                  {/* Ordered Track Steps */}
                  <div className="space-y-2">
                    <div className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                      Steps in This Track
                    </div>
                    <div className="grid gap-2">
                      {progress.steps.map((step, idx) => {
                        const trackStepSpec: TrackStepSpec =
                          step.stepType === "paper_checkpoint" &&
                          step.checkpoint
                            ? step.checkpoint
                            : { type: "module", moduleId: step.moduleId };
                        return (
                          <button
                            key={`${step.stepType}:${step.stepId}`}
                            type="button"
                            disabled={navigatingKey !== null}
                            onClick={() =>
                              navigateToStep(trackStepSpec, track.manifest.id, {
                                smartResume: !step.completed,
                              })
                            }
                            className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                              step.completed
                                ? "border-emerald-200 bg-emerald-50/40 hover:border-emerald-300"
                                : "border-[#E7E2D8] bg-[#FCFBF8] hover:border-indigo-300 hover:bg-white"
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <span
                                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-black ${
                                  step.completed
                                    ? "bg-emerald-500 text-white"
                                    : "bg-slate-200 text-slate-700"
                                }`}
                              >
                                {step.completed ? "✓" : idx + 1}
                              </span>
                              <span className="text-xl shrink-0">
                                {step.icon}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="text-[10px] font-black uppercase text-slate-400">
                                  Step {idx + 1}
                                  {step.stepType === "paper_checkpoint"
                                    ? " · Paper Checkpoint"
                                    : ""}
                                  {isAdminMode && step.isLocalDraft
                                    ? " · Local Draft"
                                    : ""}
                                </div>
                                <div className="text-sm font-black text-slate-800 leading-snug">
                                  {step.title}
                                </div>
                              </div>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black ${
                                step.completed
                                  ? "bg-emerald-100 text-emerald-800"
                                  : step.badge === "review"
                                    ? "bg-rose-100 text-rose-700"
                                    : step.badge === "in_progress"
                                      ? "bg-sky-100 text-sky-800"
                                      : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {step.completed
                                ? "✓ Completed · Redo"
                                : step.badge === "review"
                                  ? "🎯 Practice Needed"
                                  : step.badge === "in_progress"
                                    ? "⏳ Resume"
                                    : "Start →"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Printable Track PDFs */}
                  {track.pdfs.length > 0 && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 space-y-2.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-amber-900">
                        <FileText className="h-3.5 w-3.5 text-amber-700" />
                        Printable Track PDFs ({track.pdfs.length})
                      </div>
                      <div className="grid gap-2">
                        {track.pdfs.map((pdf) => {
                          const isLocal = isLocalContentPdfUrl(pdf.url);
                          return (
                            <div
                              key={pdf.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-white px-3 py-2"
                            >
                              <div className="min-w-[200px] flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-black text-slate-800">
                                    {pdf.title}
                                  </span>
                                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800">
                                    {PDF_CATEGORY_LABELS[pdf.category] || "PDF"}
                                  </span>
                                </div>
                                {pdf.description && (
                                  <p className="text-[11px] font-semibold text-slate-500">
                                    {pdf.description}
                                  </p>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5">
                                <a
                                  href={pdf.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-[11px] font-black text-indigo-700 hover:bg-indigo-100"
                                >
                                  <ExternalLink className="h-3 w-3" />
                                  View PDF
                                </a>
                                <a
                                  href={pdf.url}
                                  download={isLocal ? "" : undefined}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-black text-slate-700 hover:bg-slate-50"
                                >
                                  <Download className="h-3 w-3" />
                                  Download
                                </a>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </main>

      {/* Kid-Friendly Learner Switcher Modal (updates /tracks dynamically in-place) */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={closeProfileModal}
        profiles={profiles}
        activeProfileId={activeProfile.id}
        tracks={tracks}
        onSelectProfile={(id) => selectActiveProfile(id)}
      />
    </div>
  );
}
