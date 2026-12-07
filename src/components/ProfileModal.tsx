"use client";

import React from "react";
import Link from "next/link";
import {
  ChildProfile,
  getAssignedTracksForProfile,
} from "@/lib/profile/profileStore";
import { TrackSpec } from "@/lib/cartridge/trackSchema";
import {
  CheckCircle2,
  GraduationCap,
  Layers,
  Shield,
  Sparkles,
  UserCheck,
} from "lucide-react";

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profiles: ChildProfile[];
  activeProfileId: string;
  tracks: TrackSpec[];
  onSelectProfile: (id: string) => void;
  onOpenParentHub?: () => void;
}

export function ProfileModal({
  isOpen,
  onClose,
  profiles,
  activeProfileId,
  tracks,
  onSelectProfile,
  onOpenParentHub,
}: ProfileModalProps) {
  const activeProfile =
    profiles.find((p) => p.id === activeProfileId) || profiles[0];

  if (!isOpen || !activeProfile) return null;

  const completedCount = Object.values(activeProfile.moduleProgress).filter(
    (m) => m.completed
  ).length;
  const activeAssignedTracks = getAssignedTracksForProfile(
    tracks,
    activeProfile
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-[28px] bg-white tactile-card">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[#E7E2D8] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-800">
                Who&apos;s Learning?
              </h2>
              <p className="text-xs font-semibold text-slate-400">
                Pick your profile to load your Learning Tracks &amp; progress
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-2.5 py-1 text-lg font-bold text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            aria-label="Close learner switcher"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {/* Kid Switcher Cards */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            {profiles.map((profile) => {
              const isSelected = profile.id === activeProfile.id;
              const assignedCount = getAssignedTracksForProfile(
                tracks,
                profile
              ).length;
              return (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => {
                    onSelectProfile(profile.id);
                    onClose();
                  }}
                  className={`flex items-center justify-between rounded-2xl border-2 p-3.5 text-left transition-all cursor-pointer ${
                    isSelected
                      ? "border-indigo-500 bg-indigo-50/50 shadow-sm"
                      : "border-[#E7E2D8] bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-2xl">
                      {profile.avatar}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-black text-slate-800">
                          {profile.name}
                        </span>
                        {isSelected && (
                          <UserCheck className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                        )}
                      </div>
                      <div className="text-xs font-bold text-slate-400">
                        Age {profile.age} &bull; {profile.grade}
                      </div>
                      <div className="mt-1 flex items-center gap-1 text-[10px] font-black text-indigo-700">
                        <Layers className="h-3 w-3" />
                        <span>
                          {assignedCount} Track{assignedCount === 1 ? "" : "s"}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Kid-Safe Progress & Earned Badges */}
          <div className="rounded-2xl border-2 border-[#E7E2D8] bg-[#FCFBF8] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-sm font-black text-slate-800">
                <Sparkles className="h-4 w-4 text-amber-500" />
                {activeProfile.name}&apos;s Progress
              </h3>
              <span className="text-xs font-bold text-slate-500">
                {activeAssignedTracks.length} assigned &bull; {completedCount}{" "}
                modules done &bull; {activeProfile.stats.stagesCompleted} stages
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Earned Skill Badges
              </div>
              {activeProfile.masteredSkills.length === 0 ? (
                <p className="text-xs font-semibold text-slate-400">
                  Complete a module cleanly to earn your first skill badge!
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
          </div>

          {/* Subtle Admin Console Link */}
          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3">
            <span className="text-xs font-semibold text-slate-500">
              Need to add a child, create Tracks, or manage modules?
            </span>
            <Link
              href="/admin/learners"
              onClick={() => {
                onClose();
                onOpenParentHub?.();
              }}
              className="flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs font-black text-indigo-700 hover:bg-indigo-50 cursor-pointer"
            >
              <Shield className="h-3.5 w-3.5" />
              Open Admin Console &rarr;
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
