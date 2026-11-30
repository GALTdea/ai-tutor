"use client";

import React, { useEffect, useState } from "react";
import { TutorCartridge } from "@/lib/cartridge/schema";
import { CurriculumOverride } from "@/lib/cartridge/curriculumStore";
import { ResolvedModuleSummary } from "@/lib/cartridge/trackRepository";
import { TrackSpec } from "@/lib/cartridge/trackSchema";
import {
  getTrackMembershipsForModules,
  ResolvedTrackEntry,
  TrackSandboxState,
} from "@/lib/cartridge/trackSandboxStore";
import { ChildProfile } from "@/lib/profile/profileStore";
import { SessionLogEntry } from "@/lib/diagnostics/sessionLogStore";
import { AdminLearnersTab } from "./admin/AdminLearnersTab";
import { AdminTracksTab } from "./admin/AdminTracksTab";
import { AdminModulesTab } from "./admin/AdminModulesTab";
import { AdminSessionsTab } from "./admin/AdminSessionsTab";
import {
  Activity,
  BookOpen,
  KeyRound,
  Layers,
  Shield,
  Users,
} from "lucide-react";

export type AdminConsoleTab = "learners" | "tracks" | "modules" | "sessions";

interface AdminConsoleModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: AdminConsoleTab;
  profiles: ChildProfile[];
  activeProfileId: string;
  publishedTracks: TrackSpec[];
  resolvedTracks: ResolvedTrackEntry[];
  trackSandbox: TrackSandboxState;
  moduleSummaries: ResolvedModuleSummary[];
  activeCartridgeId: string;
  curriculumOverrides: Record<string, CurriculumOverride>;
  sessionLogs: SessionLogEntry[];
  suggestedChapter?: string;
  suggestedOrder?: number;
  onProfilesChange: (updated: ChildProfile[], nextActiveId?: string) => void;
  onOpenAsChild: (profileId: string) => void;
  onTrackSandboxChange: (
    nextSandbox: TrackSandboxState,
    deletedTrackId?: string
  ) => void;
  onCustomCartridgesChange: (updated: TutorCartridge[]) => void;
  onOverridesChange: (updated: Record<string, CurriculumOverride>) => void;
  onDeleteSessionLog: (sessionId: string) => void;
  onClearSessionLogs: () => void;
  onPlayTrack: (track: TrackSpec) => void;
  onLaunchModule: (moduleId: string) => void;
  onOpenApiKeys: () => void;
}

export function AdminConsoleModal({
  isOpen,
  onClose,
  initialTab = "learners",
  profiles,
  activeProfileId,
  publishedTracks,
  resolvedTracks,
  trackSandbox,
  moduleSummaries,
  activeCartridgeId,
  curriculumOverrides,
  sessionLogs,
  suggestedChapter,
  suggestedOrder,
  onProfilesChange,
  onOpenAsChild,
  onTrackSandboxChange,
  onCustomCartridgesChange,
  onOverridesChange,
  onDeleteSessionLog,
  onClearSessionLogs,
  onPlayTrack,
  onLaunchModule,
  onOpenApiKeys,
}: AdminConsoleModalProps) {
  const [activeTab, setActiveTab] = useState<AdminConsoleTab>(initialTab);
  const [seedModuleForNewTrack, setSeedModuleForNewTrack] = useState<
    string | null
  >(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setSeedModuleForNewTrack(null);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const tracks = resolvedTracks.map((r) => r.track);
  const memberships = getTrackMembershipsForModules(tracks);
  const standaloneCount = moduleSummaries.filter(
    (m) => (memberships[m.id]?.length ?? 0) === 0
  ).length;
  const localDraftCount = moduleSummaries.filter((m) => m.isLocalDraft).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-[28px] bg-white tactile-card">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#E7E2D8] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-800">
                Admin &amp; Family Console
              </h2>
              <p className="text-xs font-semibold text-slate-400">
                Manage learners, create/edit/delete Tracks, and organize modules (browser sandbox pre-deploy)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenApiKeys();
              }}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-black text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <KeyRound className="h-3.5 w-3.5 text-amber-500" />
              API Keys
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-2.5 py-1 text-lg font-bold text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              aria-label="Close Admin Console"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Summary Strip & Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E2D8] bg-[#FCFBF8] px-6 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("learners")}
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-black transition-colors cursor-pointer ${
                activeTab === "learners"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Overview &amp; Learners ({profiles.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("tracks")}
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-black transition-colors cursor-pointer ${
                activeTab === "tracks"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Tracks ({resolvedTracks.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("modules")}
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-black transition-colors cursor-pointer ${
                activeTab === "modules"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Modules ({moduleSummaries.length})
              {standaloneCount > 0 && (
                <span className="rounded-full bg-amber-300/90 px-1.5 py-0.5 text-[10px] font-black text-amber-950">
                  {standaloneCount} standalone
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("sessions")}
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-black transition-colors cursor-pointer ${
                activeTab === "sessions"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              Sessions ({sessionLogs.length})
            </button>
          </div>

          {localDraftCount > 0 && (
            <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-black text-amber-900">
              {localDraftCount} local module draft
              {localDraftCount === 1 ? "" : "s"}
            </span>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === "learners" ? (
            <AdminLearnersTab
              profiles={profiles}
              activeProfileId={activeProfileId}
              resolvedTracks={resolvedTracks}
              moduleSummaries={moduleSummaries}
              suggestedChapter={suggestedChapter}
              suggestedOrder={suggestedOrder}
              onProfilesChange={onProfilesChange}
              onOpenAsChild={onOpenAsChild}
            />
          ) : activeTab === "tracks" ? (
            <AdminTracksTab
              publishedTracks={publishedTracks}
              resolvedTracks={resolvedTracks}
              trackSandbox={trackSandbox}
              moduleSummaries={moduleSummaries}
              profiles={profiles}
              pendingSeedModuleId={seedModuleForNewTrack}
              onConsumeSeedModule={() => setSeedModuleForNewTrack(null)}
              onTrackSandboxChange={onTrackSandboxChange}
              onPlayTrack={(track) => {
                onClose();
                onPlayTrack(track);
              }}
            />
          ) : activeTab === "modules" ? (
            <AdminModulesTab
              tracks={tracks}
              moduleSummaries={moduleSummaries}
              activeCartridgeId={activeCartridgeId}
              curriculumOverrides={curriculumOverrides}
              onOverridesChange={onOverridesChange}
              onCustomCartridgesChange={onCustomCartridgesChange}
              onTrackSandboxChange={(nextSandbox) =>
                onTrackSandboxChange(nextSandbox)
              }
              onCreateTrackWithModule={(moduleId) => {
                setSeedModuleForNewTrack(moduleId);
                setActiveTab("tracks");
              }}
              onLaunchModule={(moduleId) => {
                onClose();
                onLaunchModule(moduleId);
              }}
            />
          ) : (
            <AdminSessionsTab
              sessionLogs={sessionLogs}
              profiles={profiles}
              onDeleteSessionLog={onDeleteSessionLog}
              onClearSessionLogs={onClearSessionLogs}
            />
          )}
        </div>
      </div>
    </div>
  );
}
