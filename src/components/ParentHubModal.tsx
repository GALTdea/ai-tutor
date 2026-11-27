"use client";

import React, { useEffect, useState } from "react";
import {
  assignTrackToChild,
  ChildProfile,
  deleteChildProfile,
  getAssignedTracksForProfile,
  resetChildLivingStats,
  resolveProfileActiveTrack,
  setChildActiveTrack,
  unassignTrackFromChild,
  upsertChildProfile,
} from "@/lib/profile/profileStore";
import {
  computeTrackProgress,
  ResolvedModuleSummary,
} from "@/lib/cartridge/trackRepository";
import { TrackSpec } from "@/lib/cartridge/trackSchema";
import { buildPersonalizedCreatorPrompt } from "@/lib/cartridge/builderPrompt";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Layers,
  Play,
  Plus,
  RotateCcw,
  Shield,
  Sparkles,
  Target,
  Trash2,
  UserPlus,
} from "lucide-react";

const AVATAR_OPTIONS = ["👧🏻", "🌟", "🦋", "🚀", "🎨", "🦊"];

interface ParentHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  profiles: ChildProfile[];
  activeProfileId: string;
  tracks: TrackSpec[];
  moduleSummaries: ResolvedModuleSummary[];
  suggestedChapter?: string;
  suggestedOrder?: number;
  onProfilesChange: (updated: ChildProfile[], nextActiveId?: string) => void;
  onOpenAsChild: (profileId: string) => void;
}

function formatShortDate(iso?: string): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export function ParentHubModal({
  isOpen,
  onClose,
  profiles,
  activeProfileId,
  tracks,
  moduleSummaries,
  suggestedChapter,
  suggestedOrder,
  onProfilesChange,
  onOpenAsChild,
}: ParentHubModalProps) {
  const [selectedChildId, setSelectedChildId] = useState<string>(activeProfileId);
  const [formMode, setFormMode] = useState<"view" | "edit" | "add">("view");
  const [nameInput, setNameInput] = useState("");
  const [ageInput, setAgeInput] = useState("8");
  const [gradeInput, setGradeInput] = useState("3rd Grade");
  const [avatarInput, setAvatarInput] = useState("👧🏻");
  const [confirmAction, setConfirmAction] = useState<"reset" | "delete" | null>(
    null
  );
  const [expandedTracks, setExpandedTracks] = useState<Record<string, boolean>>(
    {}
  );
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSelectedChildId(activeProfileId);
      setFormMode("view");
      setConfirmAction(null);
      setCopiedPrompt(false);
    }
  }, [isOpen, activeProfileId]);

  if (!isOpen) return null;

  const selectedChild =
    profiles.find((p) => p.id === selectedChildId) || profiles[0];
  if (!selectedChild) return null;

  const allPublishedTrackIds = tracks.map((t) => t.manifest.id);
  const assignedTracks = getAssignedTracksForProfile(tracks, selectedChild);
  const assignedTrackIdSet = new Set(assignedTracks.map((t) => t.manifest.id));
  const resolvedActiveTrack = resolveProfileActiveTrack(tracks, selectedChild);

  const completedModulesCount = Object.values(
    selectedChild.moduleProgress
  ).filter((m) => m.completed).length;

  const startEdit = (profile: ChildProfile) => {
    setNameInput(profile.name);
    setAgeInput(String(profile.age));
    setGradeInput(profile.grade);
    setAvatarInput(profile.avatar);
    setConfirmAction(null);
    setFormMode("edit");
  };

  const startAdd = () => {
    setNameInput("");
    setAgeInput("9");
    setGradeInput("4th Grade");
    setAvatarInput("🦋");
    setConfirmAction(null);
    setFormMode("add");
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    const { profiles: nextList, saved } = upsertChildProfile({
      id: formMode === "edit" ? selectedChild.id : undefined,
      name: nameInput,
      age: Number(ageInput) || 8,
      grade: gradeInput,
      avatar: avatarInput,
    });
    onProfilesChange(nextList);
    setSelectedChildId(saved.id);
    setFormMode("view");
  };

  const handleToggleTrack = (trackId: string, currentlyAssigned: boolean) => {
    const next = currentlyAssigned
      ? unassignTrackFromChild(selectedChild.id, trackId, allPublishedTrackIds)
      : assignTrackToChild(selectedChild.id, trackId, allPublishedTrackIds);
    onProfilesChange(next);
  };

  const handleSetActiveTrack = (trackId: string) => {
    const next = setChildActiveTrack(selectedChild.id, trackId);
    onProfilesChange(next);
  };

  const handleResetStats = () => {
    if (confirmAction !== "reset") {
      setConfirmAction("reset");
      return;
    }
    const next = resetChildLivingStats(selectedChild.id);
    onProfilesChange(next);
    setConfirmAction(null);
  };

  const handleDeleteChild = () => {
    if (profiles.length <= 1) return;
    if (confirmAction !== "delete") {
      setConfirmAction("delete");
      return;
    }
    const next = deleteChildProfile(selectedChild.id);
    const fallbackActiveId =
      selectedChild.id === activeProfileId ? next[0]?.id : undefined;
    onProfilesChange(next, fallbackActiveId);
    setSelectedChildId(next[0]?.id || "");
    setConfirmAction(null);
  };

  const toggleTrackExpand = (trackId: string) => {
    setExpandedTracks((prev) => ({
      ...prev,
      [trackId]: prev[trackId] === undefined ? false : !prev[trackId],
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[28px] bg-white tactile-card">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[#E7E2D8] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-800">
                Parent Family Hub
              </h2>
              <p className="text-xs font-semibold text-slate-400">
                Manage children profiles, assign published Learning Tracks, and review completion
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-2.5 py-1 text-lg font-bold text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            aria-label="Close Parent Family Hub"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {/* Family Overview Strip */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                Children ({profiles.length})
              </h3>
              <button
                type="button"
                onClick={startAdd}
                className="flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-black text-indigo-700 hover:bg-indigo-100 cursor-pointer"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Add Child
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {profiles.map((child) => {
                const isSelectedInHub = child.id === selectedChild.id;
                const isActiveLearner = child.id === activeProfileId;
                const childAssigned = getAssignedTracksForProfile(tracks, child);
                const childCompleted = Object.values(child.moduleProgress).filter(
                  (m) => m.completed
                ).length;

                return (
                  <button
                    key={child.id}
                    type="button"
                    onClick={() => {
                      setSelectedChildId(child.id);
                      setFormMode("view");
                      setConfirmAction(null);
                    }}
                    className={`rounded-2xl border-2 p-3.5 text-left transition-all cursor-pointer space-y-2.5 ${
                      isSelectedInHub
                        ? "border-indigo-500 bg-indigo-50/45 shadow-sm"
                        : "border-[#E7E2D8] bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-xl">
                          {child.avatar}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-black text-slate-800">
                            {child.name}
                          </div>
                          <div className="text-[11px] font-bold text-slate-400">
                            Age {child.age} &bull; {child.grade}
                          </div>
                        </div>
                      </div>
                      {isActiveLearner && (
                        <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800">
                          Playing
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-indigo-700">
                        {childAssigned.length} track
                        {childAssigned.length === 1 ? "" : "s"}
                      </span>
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">
                        {childCompleted} module{childCompleted === 1 ? "" : "s"} done
                      </span>
                      {child.activeDeficits.length > 0 && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-800">
                          {child.activeDeficits.length} target
                          {child.activeDeficits.length === 1 ? "" : "s"}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Add / Edit Child Form OR Selected Child Management */}
          {formMode !== "view" ? (
            <form
              onSubmit={handleSaveForm}
              className="rounded-2xl border-2 border-indigo-200 bg-indigo-50/40 p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-black text-indigo-950">
                  {formMode === "add"
                    ? "Add Child Profile"
                    : `Edit ${selectedChild.name}'s Profile`}
                </h4>
                <button
                  type="button"
                  onClick={() => setFormMode("view")}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {AVATAR_OPTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setAvatarInput(emoji)}
                    className={`flex h-10 w-10 items-center justify-center rounded-xl border-2 text-xl cursor-pointer ${
                      avatarInput === emoji
                        ? "border-indigo-500 bg-white"
                        : "border-transparent bg-white/60 hover:bg-white"
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] font-black uppercase text-slate-500">
                    Name
                  </label>
                  <input
                    required
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="e.g. Gianna"
                    className="w-full rounded-xl border-2 border-[#E7E2D8] bg-white px-3 py-2 text-sm font-bold text-slate-800 outline-none focus:border-indigo-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-black uppercase text-slate-500">
                    Age
                  </label>
                  <input
                    required
                    type="number"
                    min={3}
                    max={18}
                    value={ageInput}
                    onChange={(e) => setAgeInput(e.target.value)}
                    className="w-full rounded-xl border-2 border-[#E7E2D8] bg-white px-3 py-2 text-sm font-bold text-slate-800 outline-none focus:border-indigo-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-black uppercase text-slate-500">
                    Grade
                  </label>
                  <input
                    required
                    value={gradeInput}
                    onChange={(e) => setGradeInput(e.target.value)}
                    placeholder="e.g. 5th Grade"
                    className="w-full rounded-xl border-2 border-[#E7E2D8] bg-white px-3 py-2 text-sm font-bold text-slate-800 outline-none focus:border-indigo-400"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="tactile-btn-primary rounded-xl px-4 py-2 text-xs font-black text-white cursor-pointer"
                >
                  {formMode === "add" ? "Create Child Profile" : "Save Changes"}
                </button>
              </div>
            </form>
          ) : (
            <div className="rounded-3xl border-2 border-[#E7E2D8] bg-[#FCFBF8] p-5 space-y-5">
              {/* Selected Child Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E2D8] pb-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-2xl">
                    {selectedChild.avatar}
                  </span>
                  <div>
                    <h4 className="text-base font-black text-slate-800">
                      {selectedChild.name}&apos;s Learning Plan
                    </h4>
                    <p className="text-xs font-semibold text-slate-500">
                      {assignedTracks.length} of {tracks.length} tracks assigned
                      &bull; {completedModulesCount} modules completed &bull;{" "}
                      {selectedChild.stats.stagesCompleted} stages cleared
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenAsChild(selectedChild.id)}
                    className="tactile-btn-primary flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black text-white cursor-pointer"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    Open as {selectedChild.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(selectedChild)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Edit Info
                  </button>
                  <button
                    type="button"
                    onClick={handleResetStats}
                    className={`flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-black cursor-pointer ${
                      confirmAction === "reset"
                        ? "border-amber-400 bg-amber-100 text-amber-950"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {confirmAction === "reset" ? "Confirm Reset?" : "Reset Progress"}
                  </button>
                  {profiles.length > 1 && (
                    <button
                      type="button"
                      onClick={handleDeleteChild}
                      className={`flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-black cursor-pointer ${
                        confirmAction === "delete"
                          ? "border-rose-500 bg-rose-600 text-white"
                          : "border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
                      }`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {confirmAction === "delete" ? "Confirm Delete?" : "Delete"}
                    </button>
                  )}
                </div>
              </div>

              {/* Per-Child Published Track Assignment & Completion */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h5 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-indigo-800">
                      <Layers className="h-3.5 w-3.5" />
                      Available Learning Tracks ({tracks.length})
                    </h5>
                    <p className="text-[11px] font-semibold text-slate-500">
                      Toggle which published Tracks appear in {selectedChild.name}
                      &apos;s workspace and inspect her progress step by step.
                    </p>
                  </div>
                </div>

                {tracks.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-[#E7E2D8] bg-white p-5 text-center text-xs font-bold text-slate-500">
                    No published Tracks are available in the catalog yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {tracks.map((track) => {
                      const trackId = track.manifest.id;
                      const isAssigned = assignedTrackIdSet.has(trackId);
                      const isChildActiveTrack =
                        resolvedActiveTrack?.manifest.id === trackId;
                      const progress = computeTrackProgress(
                        track,
                        moduleSummaries,
                        selectedChild
                      );
                      const pct =
                        progress.totalCount > 0
                          ? Math.round(
                              (progress.completedCount / progress.totalCount) *
                                100
                            )
                          : 0;
                      const isExpanded =
                        expandedTracks[trackId] !== undefined
                          ? expandedTracks[trackId]
                          : isAssigned;

                      return (
                        <div
                          key={trackId}
                          className={`rounded-2xl border-2 p-4 transition-colors space-y-3 ${
                            isAssigned
                              ? "border-indigo-200 bg-white"
                              : "border-[#E7E2D8] bg-slate-50/70 opacity-85"
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex items-start gap-3 flex-1 min-w-[220px]">
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-2xl">
                                {track.manifest.icon}
                              </div>
                              <div className="space-y-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-sm font-black text-slate-800">
                                    {track.manifest.title}
                                  </span>
                                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800">
                                    {track.manifest.gradeLevel}
                                  </span>
                                  {isChildActiveTrack && isAssigned && (
                                    <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-black text-white">
                                      Active Track
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs font-semibold text-slate-500">
                                  {track.manifest.description}
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              {isAssigned && !isChildActiveTrack && (
                                <button
                                  type="button"
                                  onClick={() => handleSetActiveTrack(trackId)}
                                  className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-black text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                                >
                                  Set Active
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  handleToggleTrack(trackId, isAssigned)
                                }
                                className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-black transition-colors cursor-pointer ${
                                  isAssigned
                                    ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                                    : "border-indigo-300 bg-indigo-600 text-white hover:bg-indigo-700"
                                }`}
                                title={
                                  isAssigned
                                    ? `Remove "${track.manifest.title}" from ${selectedChild.name}`
                                    : `Assign "${track.manifest.title}" to ${selectedChild.name}`
                                }
                              >
                                {isAssigned ? (
                                  <>
                                    <Check className="h-3.5 w-3.5" />
                                    <span>Assigned (Remove)</span>
                                  </>
                                ) : (
                                  <>
                                    <Plus className="h-3.5 w-3.5" />
                                    <span>Assign Track</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>

                          {/* Track Progress Bar + Expand Toggle */}
                          <div className="flex flex-wrap items-center gap-3">
                            <div className="h-2.5 flex-1 min-w-[140px] overflow-hidden rounded-full bg-slate-200">
                              <div
                                className="h-full rounded-full bg-emerald-500 transition-all"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-xs font-black text-slate-600 whitespace-nowrap">
                              {progress.completedCount}/{progress.totalCount} modules
                              ({pct}%)
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleTrackExpand(trackId)}
                              className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-black text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                            >
                              <span>{isExpanded ? "Hide Steps" : "View Steps"}</span>
                              {isExpanded ? (
                                <ChevronUp className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>

                          {/* Step-by-Step Module Completion Breakdown */}
                          {isExpanded && (
                            <div className="grid gap-1.5 pt-1">
                              {progress.steps.map((step, idx) => {
                                const modProg =
                                  selectedChild.moduleProgress[step.moduleId];
                                const stagesCleared =
                                  modProg?.completedStageIds?.length || 0;
                                const lastPlayed = formatShortDate(
                                  modProg?.lastPlayedAt
                                );

                                return (
                                  <div
                                    key={step.moduleId}
                                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E7E2D8] bg-[#FCFBF8] px-3 py-2 text-xs"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                      <span
                                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black ${
                                          step.completed
                                            ? "bg-emerald-500 text-white"
                                            : "bg-slate-200 text-slate-600"
                                        }`}
                                      >
                                        {step.completed ? "✓" : idx + 1}
                                      </span>
                                      <span className="shrink-0">{step.icon}</span>
                                      <span className="truncate font-bold text-slate-800">
                                        {step.title}
                                      </span>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                      {lastPlayed && (
                                        <span className="text-[10px] font-semibold text-slate-400">
                                          {lastPlayed}
                                        </span>
                                      )}
                                      <span
                                        className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                                          step.completed
                                            ? "bg-emerald-100 text-emerald-800"
                                            : step.badge === "review"
                                              ? "bg-rose-100 text-rose-700"
                                              : step.badge === "in_progress"
                                                ? "bg-sky-100 text-sky-800"
                                                : "bg-slate-100 text-slate-500"
                                        }`}
                                      >
                                        {step.completed
                                          ? modProg?.cleanCompletion
                                            ? "✓ Mastered"
                                            : "✓ Completed"
                                          : step.badge === "review"
                                            ? "🎯 Practice Needed"
                                            : step.badge === "in_progress"
                                              ? `In Progress · ${stagesCleared} stage${stagesCleared === 1 ? "" : "s"}`
                                              : "Not Started"}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Living Profile Insights: Strengths & Active Deficits */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-[#E7E2D8] bg-white p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Mastered Skills
                  </div>
                  {selectedChild.masteredSkills.length === 0 ? (
                    <p className="text-xs font-semibold text-slate-400">
                      None recorded yet — completing a module cleanly records skill mastery.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedChild.masteredSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-black text-emerald-800"
                        >
                          ✅ {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-[#E7E2D8] bg-white p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-700">
                    <Target className="h-3.5 w-3.5" />
                    Practice Targets (3-Strikes)
                  </div>
                  {selectedChild.activeDeficits.length === 0 ? (
                    <p className="text-xs font-semibold text-slate-400">
                      No active struggle targets flagged right now.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {selectedChild.activeDeficits.map((deficit) => (
                        <div
                          key={deficit.id}
                          className="rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2 font-black text-amber-950">
                            <span>🎯 {deficit.skillTag}</span>
                            <span className="text-[10px] uppercase text-amber-700">
                              {deficit.strikeCount}x &bull; {deficit.stageTitle}
                            </span>
                          </div>
                          <p className="mt-0.5 font-semibold text-amber-900/80">
                            {deficit.trapSummary}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Parent AI Curriculum Co-Pilot */}
              <div className="rounded-2xl border-2 border-indigo-200 bg-indigo-50/60 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5 max-w-md">
                  <div className="flex items-center gap-1.5 text-xs font-black text-indigo-950">
                    <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                    Parent AI Curriculum Co-Pilot
                  </div>
                  <p className="text-[11px] font-semibold text-indigo-800/80">
                    Copy a prompt pre-loaded with {selectedChild.name}&apos;s age, strengths, and practice targets to draft a custom module externally.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const prompt = buildPersonalizedCreatorPrompt(
                        selectedChild,
                        suggestedChapter,
                        suggestedOrder
                      );
                      await navigator.clipboard.writeText(prompt);
                      setCopiedPrompt(true);
                      setTimeout(() => setCopiedPrompt(false), 2500);
                    } catch {
                      setCopiedPrompt(false);
                    }
                  }}
                  className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-black text-white shadow-sm hover:bg-indigo-700 cursor-pointer"
                >
                  {copiedPrompt ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied for {selectedChild.name}!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Prompt for {selectedChild.name}
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
