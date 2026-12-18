"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  computeTrackProgress,
  mergeCatalogAndDraftModules,
} from "@/lib/cartridge/trackRepository";
import { isLocalContentPdfUrl, TrackStepSpec } from "@/lib/cartridge/trackSchema";
import {
  getNextUncompletedModuleId,
  resolveProfileActiveTrack,
} from "@/lib/profile/profileStore";
import { useAppWorkspace } from "@/providers/AppWorkspaceProvider";
import { AdminMenuPopover } from "@/components/AdminMenuPopover";
import { ProfileModal } from "@/components/ProfileModal";
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Layers,
  Play,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";

const PDF_CATEGORY_LABELS: Record<string, string> = {
  "field-guide": "Field Guide",
  worksheet: "Worksheet",
  "answer-key": "Answer Key",
  reference: "Reference",
};

export default function KidHomePage() {
  const router = useRouter();
  const {
    isHydrated,
    catalogIndex,
    visibleLibraryTracks,
    tracks,
    activeTracks,
    inactiveModuleIds,
    moduleSummaries,
    customCartridges,
    curriculumOverrides,
    activeProfile,
    profiles,
    selectActiveProfile,
    isAdminMode,
    isVoiceMuted,
    toggleVoiceMute,
    unlockSharedAudio,
    isProfileModalOpen,
    openProfileModal,
    closeProfileModal,
  } = useAppWorkspace();

  const [navigatingKey, setNavigatingKey] = useState<string | null>(null);

  const effectiveSummaries = useMemo(() => {
    if (isAdminMode || !catalogIndex) return moduleSummaries;
    return mergeCatalogAndDraftModules(
      catalogIndex,
      customCartridges,
      undefined,
      undefined,
      { preferPublished: true, curriculumOverrides }
    );
  }, [
    isAdminMode,
    catalogIndex,
    moduleSummaries,
    customCartridges,
    curriculumOverrides,
  ]);

  const activeTrackForProfile = useMemo(
    () => resolveProfileActiveTrack(visibleLibraryTracks, activeProfile),
    [visibleLibraryTracks, activeProfile]
  );
  const currentActiveTrackId = activeTrackForProfile?.manifest.id ?? null;

  // Compute the Hero "Up Next" target from the child's active Track
  const heroTarget = useMemo(() => {
    if (!activeTrackForProfile) return null;
    const progress = computeTrackProgress(
      activeTrackForProfile,
      effectiveSummaries,
      activeProfile
    );
    const resume = getNextUncompletedModuleId(
      activeTrackForProfile,
      activeProfile
    );
    const step = resume.step ?? progress.nextStep;
    if (!step) return null;
    const stepMeta =
      progress.steps[resume.stepIndex] ?? progress.steps[0] ?? null;
    const hasStartedTrack = progress.steps.some(
      (s) => s.completed || s.badge === "in_progress"
    );
    return {
      track: activeTrackForProfile,
      progress,
      step,
      stepMeta,
      stepNumber: (resume.stepIndex >= 0 ? resume.stepIndex : 0) + 1,
      isTrackComplete: progress.isTrackCompleted,
      hasStartedTrack,
    };
  }, [activeTrackForProfile, effectiveSummaries, activeProfile]);

  const completedTracksCount = useMemo(
    () =>
      visibleLibraryTracks.filter(
        (t) =>
          computeTrackProgress(t, effectiveSummaries, activeProfile)
            .isTrackCompleted
      ).length,
    [visibleLibraryTracks, effectiveSummaries, activeProfile]
  );

  const completedModulesCount = useMemo(
    () =>
      Object.values(activeProfile.moduleProgress).filter((m) => m.completed)
        .length,
    [activeProfile]
  );

  const navigateToStep = (
    step: TrackStepSpec,
    trackId: string,
    options?: { smartResume?: boolean }
  ) => {
    // Synchronously unlock shared HTMLAudioElement on this iPad tap
    unlockSharedAudio();

    const key = step.type === "paper_checkpoint" ? step.id : step.moduleId;
    setNavigatingKey(key);
    const encodedTrack = encodeURIComponent(trackId);
    if (step.type === "paper_checkpoint") {
      router.push(
        `/studio?track=${encodedTrack}&checkpoint=${encodeURIComponent(step.id)}`
      );
      return;
    }
    const resumeFlag = options?.smartResume === false ? "0" : "1";
    router.push(
      `/studio?track=${encodedTrack}&module=${encodeURIComponent(step.moduleId)}&resume=${resumeFlag}`
    );
  };

  return (
    <div className="min-h-[100dvh] canvas-dot-grid flex flex-col">
      {/* Calm Kid Home Header */}
      <header className="sticky top-0 z-30 border-b-2 border-[#E7E2D8] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 md:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-black text-slate-700 hover:bg-slate-100 hover:text-indigo-700 transition-colors shrink-0 touch-manipulation"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Switch Learner</span>
            </Link>

            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-2xl shadow-sm">
                {activeProfile.avatar}
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-black text-slate-800">
                  Hi, {activeProfile.name}!
                </h1>
                <p className="truncate text-xs font-semibold text-slate-400">
                  {activeProfile.grade} &middot; Pick a lesson when you&apos;re
                  ready
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAdminMode && (
              <Link
                href="/admin/tracks"
                className="hidden sm:inline-flex h-10 items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 text-xs font-black text-indigo-700 hover:bg-indigo-100 touch-manipulation"
              >
                <Layers className="h-3.5 w-3.5" />
                Manage Tracks &rarr;
              </Link>
            )}

            <button
              type="button"
              onClick={() => toggleVoiceMute()}
              title={
                isVoiceMuted
                  ? "Voice muted (Read-Along mode). Tap to enable sound."
                  : "Sound on. Tap to switch to quiet Read-Along mode."
              }
              className={`flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-black cursor-pointer transition-colors touch-manipulation ${
                isVoiceMuted
                  ? "border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {isVoiceMuted ? (
                <VolumeX className="h-4 w-4 text-rose-500" />
              ) : (
                <Volume2 className="h-4 w-4 text-emerald-600" />
              )}
              <span className="hidden sm:inline">
                {isVoiceMuted ? "Muted" : "Sound On"}
              </span>
            </button>

            <button
              type="button"
              onClick={openProfileModal}
              title="View profile summary or switch learner"
              className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50/90 px-3 text-xs font-black text-amber-950 hover:bg-amber-100 cursor-pointer transition-colors touch-manipulation"
            >
              <span>{activeProfile.avatar}</span>
              <span>{activeProfile.name}</span>
            </button>

            <AdminMenuPopover />
          </div>
        </div>
      </header>

      {/* Main Kid Home Content */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 md:px-6 space-y-6">
        {!isHydrated || !catalogIndex ? (
          <div className="rounded-[28px] bg-white p-12 text-center text-sm font-bold text-slate-400 tactile-card">
            Loading {activeProfile.name}&apos;s dashboard...
          </div>
        ) : (
          <>
            {/* 1. Hero "Up Next" Resume Card */}
            {heroTarget && (
              <section
                aria-label="Up Next Lesson"
                className="rounded-[32px] border-2 border-indigo-300 bg-gradient-to-br from-indigo-50/90 via-white to-amber-50/70 p-6 md:p-7 shadow-sm tactile-card"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white border-2 border-indigo-100 text-4xl shadow-sm">
                      {heroTarget.stepMeta?.icon ??
                        heroTarget.track.manifest.icon}
                    </div>
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-3 py-0.5 text-[11px] font-black uppercase tracking-wider text-white">
                          <Sparkles className="h-3 w-3" />
                          {heroTarget.isTrackComplete
                            ? "Track Mastered · Redo"
                            : "Up Next"}
                        </span>
                        <span className="text-xs font-black text-indigo-800/80">
                          {heroTarget.track.manifest.icon}{" "}
                          {heroTarget.track.manifest.title} &middot; Step{" "}
                          {heroTarget.stepNumber} of{" "}
                          {heroTarget.progress.totalCount}
                        </span>
                      </div>
                      <h2 className="text-xl md:text-2xl font-black text-slate-900 leading-tight">
                        {heroTarget.stepMeta?.title ??
                          heroTarget.track.manifest.title}
                      </h2>
                      <p className="text-xs md:text-sm font-semibold text-slate-600">
                        {heroTarget.isTrackComplete
                          ? "You finished every step in this Track! Jump back in anytime to practice again."
                          : heroTarget.hasStartedTrack
                            ? `Pick up right where you left off (${heroTarget.progress.completedCount}/${heroTarget.progress.totalCount} steps complete).`
                            : "Tap below when you're ready—Coach Mia will wait quietly until you press Play."}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={navigatingKey !== null}
                    onClick={() =>
                      navigateToStep(
                        heroTarget.step,
                        heroTarget.track.manifest.id,
                        { smartResume: !heroTarget.isTrackComplete }
                      )
                    }
                    className="tactile-btn-primary flex min-h-[52px] shrink-0 items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-black text-white shadow-md disabled:opacity-50 cursor-pointer touch-manipulation"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>
                      {navigatingKey !== null
                        ? "Opening Studio..."
                        : heroTarget.isTrackComplete
                          ? "Practice Again"
                          : heroTarget.hasStartedTrack
                            ? `Continue ${heroTarget.stepMeta?.title ?? "Lesson"}`
                            : "Start Lesson"}
                    </span>
                  </button>
                </div>
              </section>
            )}

            {/* 2. Mastered Skills & Trophies Strip */}
            <section
              aria-label="Mastered Skills and Trophies"
              className="rounded-[24px] border-2 border-[#E7E2D8] bg-white p-4 md:p-5 tactile-card space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                    <Trophy className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black text-slate-800">
                      {activeProfile.name}&apos;s Trophies &amp; Mastered Skills
                    </h2>
                    <p className="text-[11px] font-semibold text-slate-400">
                      Earned cleanly without 3-strike hints
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-900">
                    <span aria-hidden="true">🏆</span>
                    <span>
                      {completedTracksCount} Track
                      {completedTracksCount === 1 ? "" : "s"}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-900">
                    <span aria-hidden="true">✅</span>
                    <span>
                      {completedModulesCount} Module
                      {completedModulesCount === 1 ? "" : "s"}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-black text-indigo-900">
                    <span aria-hidden="true">⭐</span>
                    <span>{activeProfile.stats.stagesCompleted} Stages</span>
                  </span>
                </div>
              </div>

              {activeProfile.masteredSkills.length === 0 ? (
                <div className="flex items-center gap-2 rounded-2xl border border-dashed border-[#E7E2D8] bg-[#FCFBF8] px-4 py-3 text-xs font-semibold text-slate-500">
                  <Award className="h-4 w-4 text-amber-500 shrink-0" />
                  <span>
                    Complete a module cleanly to earn your first skill badge!
                  </span>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {activeProfile.masteredSkills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-800"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      {skill}
                    </span>
                  ))}
                </div>
              )}
            </section>

            {/* 3. Assigned Learning Tracks Shelf */}
            <section aria-label="Assigned Learning Tracks" className="space-y-4">
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-indigo-600" />
                  <h2 className="text-base font-black text-slate-800">
                    {isAdminMode
                      ? "All Learning Tracks (Admin View)"
                      : "My Learning Tracks"}
                  </h2>
                </div>
                <span className="text-xs font-bold text-slate-400">
                  {visibleLibraryTracks.length} Track
                  {visibleLibraryTracks.length === 1 ? "" : "s"}
                </span>
              </div>

              {visibleLibraryTracks.length === 0 ? (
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
                      : "Assign Tracks in Parent Console →"}
                  </Link>
                </div>
              ) : (
                <div className="space-y-5">
                  {visibleLibraryTracks.map((track) => {
                    const progress = computeTrackProgress(
                      track,
                      effectiveSummaries,
                      activeProfile
                    );
                    const pct =
                      progress.totalCount > 0
                        ? Math.round(
                            (progress.completedCount / progress.totalCount) * 100
                          )
                        : 0;
                    const isCurrentTrack =
                      currentActiveTrackId === track.manifest.id;
                    const hasStartedAny = progress.steps.some(
                      (s) => s.completed || s.badge === "in_progress"
                    );
                    const primaryCtaLabel = progress.isTrackCompleted
                      ? "Redo Track"
                      : hasStartedAny || isCurrentTrack
                        ? `Continue Step ${progress.nextStepIndex + 1} →`
                        : "Start Track";

                    return (
                      <article
                        key={`${activeProfile.id}:${track.manifest.id}`}
                        className={`rounded-[28px] border-2 bg-white p-5 md:p-6 space-y-4 transition-colors tactile-card ${
                          isCurrentTrack
                            ? "border-indigo-400 bg-indigo-50/15"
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
                                <h3 className="text-lg font-black text-slate-800">
                                  {track.manifest.title}
                                </h3>
                                {isAdminMode &&
                                  (track.manifest.status ?? "active") ===
                                    "inactive" && (
                                    <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[10px] font-black uppercase text-slate-700">
                                      Inactive (Admin Only)
                                    </span>
                                  )}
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
                              className="tactile-btn-primary flex min-h-[44px] items-center gap-1.5 rounded-2xl px-5 py-3 text-xs font-black text-white disabled:opacity-50 cursor-pointer touch-manipulation"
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
                          <div className="grid gap-2.5">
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
                                    navigateToStep(
                                      trackStepSpec,
                                      track.manifest.id,
                                      { smartResume: !step.completed }
                                    )
                                  }
                                  className={`flex min-h-[56px] flex-wrap items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-left transition-colors cursor-pointer touch-manipulation ${
                                    step.completed
                                      ? "border-emerald-200 bg-emerald-50/40 hover:border-emerald-300"
                                      : "border-[#E7E2D8] bg-[#FCFBF8] hover:border-indigo-300 hover:bg-white"
                                  }`}
                                >
                                  <div className="flex items-center gap-3 min-w-0 flex-1">
                                    <span
                                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-black ${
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
                                        {isAdminMode &&
                                        step.stepType === "module" &&
                                        inactiveModuleIds.has(step.moduleId)
                                          ? " · Inactive"
                                          : ""}
                                      </div>
                                      <div className="text-sm font-black text-slate-800 leading-snug">
                                        {step.title}
                                      </div>
                                    </div>
                                  </div>
                                  <span
                                    className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-black ${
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
                                          {PDF_CATEGORY_LABELS[pdf.category] ||
                                            "PDF"}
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
                                        className="flex min-h-[38px] items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-[11px] font-black text-indigo-700 hover:bg-indigo-100 touch-manipulation"
                                      >
                                        <ExternalLink className="h-3 w-3" />
                                        View PDF
                                      </a>
                                      <a
                                        href={pdf.url}
                                        download={isLocal ? "" : undefined}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-black text-slate-700 hover:bg-slate-50 touch-manipulation"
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
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {/* Kid-Friendly Learner Switcher Modal */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={closeProfileModal}
        profiles={profiles}
        activeProfileId={activeProfile.id}
        tracks={isAdminMode ? tracks : activeTracks}
        onSelectProfile={(id) => selectActiveProfile(id)}
      />
    </div>
  );
}
