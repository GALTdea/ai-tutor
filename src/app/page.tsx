"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { getAssignedTracksForProfile } from "@/lib/profile/profileStore";
import { useAppWorkspace } from "@/providers/AppWorkspaceProvider";
import { ArrowRight, Lock, Sparkles } from "lucide-react";

export default function HouseholdLobbyPage() {
  const router = useRouter();
  const {
    isHydrated,
    isCatalogLoaded,
    profiles,
    activeTracks,
    selectActiveProfile,
    requestAdminAction,
    isAdminPinUnlocked,
  } = useAppWorkspace();

  const handleSelectLearner = (profileId: string) => {
    selectActiveProfile(profileId);
    router.push("/home");
  };

  const handleOpenParentConsole = () => {
    requestAdminAction(() => {
      router.push("/admin/learners");
    });
  };

  return (
    <main className="min-h-[100dvh] canvas-dot-grid flex flex-col justify-between p-5 md:p-8">
      {/* Subtle Top Bar */}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-600 text-xl text-white shadow-sm">
            🧭
          </div>
          <div>
            <span className="text-base font-black tracking-tight text-slate-900">
              WonderMath Studio
            </span>
            <p className="text-[11px] font-bold text-slate-400">
              Family Learning Console
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenParentConsole}
          className="flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-[#E7E2D8] bg-white/95 px-4 py-2 text-xs font-black text-slate-700 shadow-sm hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-800 transition-colors cursor-pointer touch-manipulation"
        >
          <Lock className="h-3.5 w-3.5 text-indigo-600" />
          <span>Parent Console</span>
          {!isAdminPinUnlocked && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-black text-slate-500">
              PIN
            </span>
          )}
        </button>
      </header>

      {/* Center Lobby Picker */}
      <section className="mx-auto my-auto w-full max-w-4xl py-8 space-y-8">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1 text-xs font-black text-amber-800">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Quiet Lobby · Tap Your Card to Begin</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-black tracking-tight text-slate-900">
            Who&apos;s Learning Today?
          </h1>
          <p className="text-sm font-semibold text-slate-500">
            Choose your profile so your Tracks, trophies, and practice goals
            stay just for you.
          </p>
        </div>

        {!isHydrated || !isCatalogLoaded ? (
          <div className="rounded-[32px] bg-white p-12 text-center text-sm font-bold text-slate-400 tactile-card">
            Loading family profiles...
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 md:gap-6">
            {profiles.map((profile) => {
              const assignedCount = getAssignedTracksForProfile(
                activeTracks,
                profile
              ).length;
              const completedCount = Object.values(
                profile.moduleProgress
              ).filter((m) => m.completed).length;

              return (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => handleSelectLearner(profile.id)}
                  className="group flex flex-col justify-between gap-6 rounded-[32px] border-2 border-[#E7E2D8] bg-white p-6 md:p-7 text-left shadow-sm hover:border-indigo-400 hover:shadow-md active:scale-[0.99] transition-all cursor-pointer tactile-card touch-manipulation"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-amber-100 to-indigo-100 text-5xl shadow-inner group-hover:scale-105 transition-transform">
                        {profile.avatar}
                      </div>
                      <div className="space-y-1">
                        <h2 className="text-2xl font-black text-slate-900">
                          {profile.name}
                        </h2>
                        <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                          {profile.grade} &middot; Age {profile.age}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                        {assignedCount} Track{assignedCount === 1 ? "" : "s"}
                      </span>
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-700">
                        {completedCount} Done
                      </span>
                    </div>

                    <span className="inline-flex items-center gap-1.5 rounded-2xl bg-indigo-600 px-4 py-2.5 text-xs font-black text-white shadow-sm group-hover:bg-indigo-700 transition-colors">
                      <span>Open Dashboard</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <footer className="mx-auto w-full max-w-5xl text-center text-[11px] font-semibold text-slate-400">
        Zero auto-playing audio on entry &middot; Coach Mia speaks only when
        you start a lesson
      </footer>
    </main>
  );
}
