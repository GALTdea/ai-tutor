"use client";

import React, { useState, useEffect } from "react";
import {
  ChildProfile,
  deleteChildProfile,
  resetChildLivingStats,
  upsertChildProfile,
} from "@/lib/profile/profileStore";
import { buildPersonalizedCreatorPrompt } from "@/lib/cartridge/builderPrompt";
import {
  Check,
  CheckCircle2,
  Copy,
  GraduationCap,
  Plus,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
  UserCheck,
} from "lucide-react";

const AVATAR_OPTIONS = ["👧🏻", "🌟", "🦋", "🚀", "🎨", "🦊"];

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profiles: ChildProfile[];
  activeProfileId: string;
  suggestedChapter?: string;
  suggestedOrder?: number;
  onSelectProfile: (id: string) => void;
  onProfilesChange: (updated: ChildProfile[], nextActiveId?: string) => void;
}

export function ProfileModal({
  isOpen,
  onClose,
  profiles,
  activeProfileId,
  suggestedChapter,
  suggestedOrder,
  onSelectProfile,
  onProfilesChange,
}: ProfileModalProps) {
  const activeProfile =
    profiles.find((p) => p.id === activeProfileId) || profiles[0];

  const [mode, setMode] = useState<"view" | "edit" | "add">("view");
  const [nameInput, setNameInput] = useState("");
  const [ageInput, setAgeInput] = useState("8");
  const [gradeInput, setGradeInput] = useState("3rd Grade");
  const [avatarInput, setAvatarInput] = useState("👧🏻");
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMode("view");
    }
  }, [isOpen]);

  if (!isOpen || !activeProfile) return null;

  const startEdit = (profile: ChildProfile) => {
    setNameInput(profile.name);
    setAgeInput(String(profile.age));
    setGradeInput(profile.grade);
    setAvatarInput(profile.avatar);
    setMode("edit");
  };

  const startAdd = () => {
    setNameInput("");
    setAgeInput("9");
    setGradeInput("4th Grade");
    setAvatarInput("🦋");
    setMode("add");
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    const { profiles: nextList, saved } = upsertChildProfile({
      id: mode === "edit" ? activeProfile.id : undefined,
      name: nameInput,
      age: Number(ageInput) || 8,
      grade: gradeInput,
      avatar: avatarInput,
    });
    onProfilesChange(nextList, saved.id);
    setMode("view");
  };

  const completedCount = Object.values(activeProfile.moduleProgress).filter(
    (m) => m.completed
  ).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[28px] bg-white tactile-card">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[#E7E2D8] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-800">
                Student Profiles &amp; Living Memory
              </h2>
              <p className="text-xs font-semibold text-slate-400">
                Switch learners or inspect what Coach Mia has learned so far
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl px-2.5 py-1 text-lg font-bold text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            aria-label="Close profiles"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {/* Switcher Cards */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                Active Learner
              </h3>
              <button
                type="button"
                onClick={startAdd}
                className="flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-black text-indigo-700 hover:bg-indigo-100 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Learner
              </button>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {profiles.map((profile) => {
                const isSelected = profile.id === activeProfile.id;
                return (
                  <button
                    key={profile.id}
                    type="button"
                    onClick={() => {
                      onSelectProfile(profile.id);
                      setMode("view");
                    }}
                    className={`flex items-center justify-between rounded-2xl border-2 p-3.5 text-left transition-all cursor-pointer ${
                      isSelected
                        ? "border-indigo-500 bg-indigo-50/50 shadow-sm"
                        : "border-[#E7E2D8] bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-2xl">
                        {profile.avatar}
                      </span>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-black text-slate-800">
                            {profile.name}
                          </span>
                          {isSelected && (
                            <UserCheck className="h-3.5 w-3.5 text-indigo-600" />
                          )}
                        </div>
                        <div className="text-xs font-bold text-slate-400">
                          Age {profile.age} &bull; {profile.grade}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Seed Form (Edit / Add) */}
          {mode !== "view" ? (
            <form
              onSubmit={handleSaveForm}
              className="rounded-2xl border-2 border-indigo-200 bg-indigo-50/40 p-4 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-black text-indigo-950">
                  {mode === "add"
                    ? "New Learner Seed"
                    : `Edit ${activeProfile.name}'s Info`}
                </h4>
                <button
                  type="button"
                  onClick={() => setMode("view")}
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
                  Save Profile
                </button>
              </div>
            </form>
          ) : (
            /* Living Profile Dashboard for Active Daughter */
            <div className="rounded-2xl border-2 border-[#E7E2D8] bg-[#FCFBF8] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E2D8] pb-3">
                <div>
                  <h4 className="flex items-center gap-1.5 text-sm font-black text-slate-800">
                    <Sparkles className="h-4 w-4 text-amber-500" />
                    {activeProfile.name}&apos;s Living Profile
                  </h4>
                  <p className="text-xs font-semibold text-slate-400">
                    {completedCount} modules completed &bull;{" "}
                    {activeProfile.stats.stagesCompleted} stages cleared
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(activeProfile)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-black text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Edit Info
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = resetChildLivingStats(activeProfile.id);
                      onProfilesChange(next);
                    }}
                    title="Reset learned strengths & deficits for this profile"
                    className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset Stats
                  </button>
                  {profiles.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = deleteChildProfile(activeProfile.id);
                        onProfilesChange(next, next[0]?.id);
                      }}
                      title="Delete profile"
                      className="rounded-xl border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Strengths */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Mastered Skills (Strengths)
                </div>
                {activeProfile.masteredSkills.length === 0 ? (
                  <p className="text-xs font-semibold text-slate-400">
                    None recorded yet — complete a module cleanly to earn skill mastery!
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {activeProfile.masteredSkills.map((skill) => (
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

              {/* Active Deficits */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-700">
                  <Target className="h-3.5 w-3.5" />
                  Practice Targets (Logged on 3-Strikes)
                </div>
                {activeProfile.activeDeficits.length === 0 ? (
                  <p className="text-xs font-semibold text-slate-400">
                    No active deficits flagged right now.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {activeProfile.activeDeficits.map((deficit) => (
                      <div
                        key={deficit.id}
                        className="rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2 font-black text-amber-950">
                          <span>🎯 {deficit.skillTag}</span>
                          <span className="text-[10px] uppercase text-amber-700">
                            {deficit.strikeCount}x 3-strike &bull;{" "}
                            {deficit.stageTitle}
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

              {/* Parent AI Curriculum Co-Pilot */}
              <div className="rounded-xl border-2 border-indigo-200 bg-indigo-50/60 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5 max-w-sm">
                  <div className="text-xs font-black text-indigo-950">
                    Parent AI Curriculum Co-Pilot
                  </div>
                  <p className="text-[11px] font-semibold text-indigo-800/80">
                    Copies a prompt pre-loaded with {activeProfile.name}&apos;s age, strengths, and practice targets so any AI builds her next module.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const prompt = buildPersonalizedCreatorPrompt(
                        activeProfile,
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
                      Copied for {activeProfile.name}!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Prompt for {activeProfile.name}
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
