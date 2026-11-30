"use client";

import React, { useMemo, useState } from "react";
import { ChildProfile } from "@/lib/profile/profileStore";
import {
  downloadSessionLogsJson,
  formatDurationCompact,
  MAX_SESSION_LOGS,
  SessionLogEntry,
  shareOrCopySessionLogsJson,
} from "@/lib/diagnostics/sessionLogStore";
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  MessageSquare,
  Share2,
  Trash2,
} from "lucide-react";

interface AdminSessionsTabProps {
  sessionLogs: SessionLogEntry[];
  profiles: ChildProfile[];
  onDeleteSessionLog: (sessionId: string) => void;
  onClearSessionLogs: () => void;
}

function formatShortTimestamp(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function AdminSessionsTab({
  sessionLogs,
  profiles,
  onDeleteSessionLog,
  onClearSessionLogs,
}: AdminSessionsTabProps) {
  const [selectedProfileId, setSelectedProfileId] = useState<string>("all");
  const [selectedModuleId, setSelectedModuleId] = useState<string>("all");
  const [hotspotsOnly, setHotspotsOnly] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<{
    kind: "success" | "info" | "error";
    text: string;
  } | null>(null);

  const profileAvatarMap = useMemo(
    () => new Map(profiles.map((p) => [p.id, p.avatar])),
    [profiles]
  );

  const uniqueModules = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of sessionLogs) {
      if (!map.has(s.moduleId)) map.set(s.moduleId, s.moduleTitle);
    }
    return Array.from(map.entries()).map(([id, title]) => ({ id, title }));
  }, [sessionLogs]);

  const filteredLogs = useMemo(() => {
    return sessionLogs.filter((s) => {
      if (selectedProfileId !== "all" && s.profileId !== selectedProfileId) {
        return false;
      }
      if (selectedModuleId !== "all" && s.moduleId !== selectedModuleId) {
        return false;
      }
      if (hotspotsOnly) {
        const hasHotspot =
          s.hadThreeStrikes ||
          !s.completed ||
          s.stages.some((st) => st.strikeCount > 0 || st.skipped);
        if (!hasHotspot) return false;
      }
      return true;
    });
  }, [sessionLogs, selectedProfileId, selectedModuleId, hotspotsOnly]);

  const summaryStats = useMemo(() => {
    let completed = 0;
    let hotspots = 0;
    let turns = 0;
    for (const s of filteredLogs) {
      if (s.completed) completed += 1;
      if (s.hadThreeStrikes || s.stages.some((st) => st.strikeCount >= 3)) {
        hotspots += 1;
      }
      turns += s.turns.length;
    }
    return {
      total: filteredLogs.length,
      completed,
      hotspots,
      turns,
    };
  }, [filteredLogs]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleShareOrCopy = async (singleSessionId?: string) => {
    const targetList = singleSessionId ? sessionLogs : filteredLogs;
    const res = await shareOrCopySessionLogsJson(targetList, singleSessionId);
    if (res.status === "cancelled") {
      setExportFeedback({ kind: "info", text: res.message });
    } else if (res.status === "error") {
      setExportFeedback({ kind: "error", text: res.message });
    } else {
      setExportFeedback({ kind: "success", text: res.message });
    }
    setTimeout(() => {
      setExportFeedback((curr) => (curr?.text === res.message ? null : curr));
    }, 3500);
  };

  const handleDownload = (singleSessionId?: string) => {
    const targetList = singleSessionId ? sessionLogs : filteredLogs;
    downloadSessionLogsJson(targetList, singleSessionId);
    const msg = singleSessionId
      ? "Downloaded session log JSON."
      : `Downloaded ${targetList.length} session log${targetList.length === 1 ? "" : "s"}.`;
    setExportFeedback({ kind: "success", text: msg });
    setTimeout(() => {
      setExportFeedback((curr) => (curr?.text === msg ? null : curr));
    }, 3000);
  };

  return (
    <div className="space-y-5">
      {/* Toolbar: Filters & Export Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#E7E2D8] bg-[#FCFBF8] p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedProfileId}
            onChange={(e) => setSelectedProfileId(e.target.value)}
            aria-label="Filter sessions by learner"
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700"
          >
            <option value="all">All Learners</option>
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.avatar} {p.name}
              </option>
            ))}
          </select>

          <select
            value={selectedModuleId}
            onChange={(e) => setSelectedModuleId(e.target.value)}
            aria-label="Filter sessions by module"
            className="max-w-[220px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700"
          >
            <option value="all">All Modules</option>
            {uniqueModules.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setHotspotsOnly((v) => !v)}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-black transition-colors cursor-pointer ${
              hotspotsOnly
                ? "border-rose-300 bg-rose-50 text-rose-700"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            Hotspots Only
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={filteredLogs.length === 0}
            onClick={() => void handleShareOrCopy()}
            className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-black text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5" />
            Share / Copy JSON
          </button>

          <button
            type="button"
            disabled={filteredLogs.length === 0}
            onClick={() => handleDownload()}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-black text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Download .json
          </button>

          {sessionLogs.length > 0 &&
            (!confirmClearAll ? (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-black text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear All
              </button>
            ) : (
              <div className="flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-2.5 py-1">
                <span className="text-[11px] font-black text-rose-700">
                  Clear all {sessionLogs.length}?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClearSessionLogs();
                    setConfirmClearAll(false);
                  }}
                  className="rounded-lg bg-rose-600 px-2 py-0.5 text-[11px] font-black text-white hover:bg-rose-700 cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="rounded-lg px-2 py-0.5 text-[11px] font-bold text-slate-600 hover:bg-white cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ))}
        </div>
      </div>

      {exportFeedback && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold ${
            exportFeedback.kind === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : exportFeedback.kind === "error"
                ? "border-rose-200 bg-rose-50 text-rose-800"
                : "border-slate-200 bg-slate-50 text-slate-700"
          }`}
        >
          <Check className="h-3.5 w-3.5 shrink-0" />
          <span>{exportFeedback.text}</span>
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#E7E2D8] bg-white px-4 py-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Sessions Shown
          </div>
          <div className="mt-0.5 text-xl font-black text-slate-800">
            {summaryStats.total}
            <span className="ml-1 text-xs font-semibold text-slate-400">
              / {MAX_SESSION_LOGS} max
            </span>
          </div>
        </div>
        <div className="rounded-2xl border border-[#E7E2D8] bg-white px-4 py-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Completed
          </div>
          <div className="mt-0.5 text-xl font-black text-emerald-600">
            {summaryStats.completed}
          </div>
        </div>
        <div className="rounded-2xl border border-[#E7E2D8] bg-white px-4 py-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            3-Strike Hotspots
          </div>
          <div className="mt-0.5 text-xl font-black text-rose-600">
            {summaryStats.hotspots}
          </div>
        </div>
        <div className="rounded-2xl border border-[#E7E2D8] bg-white px-4 py-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Logged Turns
          </div>
          <div className="mt-0.5 text-xl font-black text-indigo-600">
            {summaryStats.turns}
          </div>
        </div>
      </div>

      {/* Session List */}
      {filteredLogs.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-[#E7E2D8] bg-[#FCFBF8] px-6 py-10 text-center">
          <Activity className="mx-auto h-8 w-8 text-slate-300" />
          <h3 className="mt-2 text-sm font-black text-slate-700">
            {sessionLogs.length === 0
              ? "No diagnostic sessions recorded yet"
              : "No sessions match the current filters"}
          </h3>
          <p className="mt-1 text-xs font-medium text-slate-500">
            {sessionLogs.length === 0
              ? "Play through a module or Stage 0 Q&A—checks, 3-strike triggers, time-on-stage, and Coach Mia turns will appear here automatically."
              : "Try switching back to All Learners, All Modules, or turning off Hotspots Only."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredLogs.map((session) => {
            const isExpanded = Boolean(expandedIds[session.id]);
            const avatar = profileAvatarMap.get(session.profileId) || "🧒";
            const totalChecks = session.stages.reduce(
              (acc, s) => acc + s.checkCount,
              0
            );
            const totalStrikes = session.stages.reduce(
              (acc, s) => acc + s.strikeCount,
              0
            );

            return (
              <div
                key={session.id}
                className="overflow-hidden rounded-2xl border-2 border-[#E7E2D8] bg-white"
              >
                {/* Card Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleExpand(session.id)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-lg">
                      {avatar}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-black text-slate-800">
                          {session.moduleTitle}
                        </span>
                        {session.stepKind === "paper-checkpoint" && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-900">
                            ✏️ Paper
                          </span>
                        )}
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-black text-slate-600">
                          {session.profileName}
                        </span>
                        {session.completed ? (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black ${
                              session.cleanCompletion
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            {session.cleanCompletion
                              ? "Completed Clean"
                              : "Completed (With Strikes)"}
                          </span>
                        ) : (
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-black text-indigo-700">
                            In Progress
                          </span>
                        )}
                        {session.hadThreeStrikes && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-black text-rose-700">
                            <AlertTriangle className="h-3 w-3" />
                            3-Strike Tripped
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-400">
                        <span>{formatShortTimestamp(session.startedAt)}</span>
                        {session.trackTitle && (
                          <span className="truncate text-indigo-500">
                            Track: {session.trackTitle}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDurationCompact(session.totalTimeSec)}
                        </span>
                        <span>
                          {totalChecks} check{totalChecks === 1 ? "" : "s"} /{" "}
                          {totalStrikes} strike{totalStrikes === 1 ? "" : "s"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="h-3 w-3" />
                          {session.turns.length} turn
                          {session.turns.length === 1 ? "" : "s"}
                        </span>
                      </div>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                    )}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      title="Share or copy this session JSON"
                      onClick={() => void handleShareOrCopy(session.id)}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Download this session JSON"
                      onClick={() => handleDownload(session.id)}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Delete session log"
                      onClick={() => onDeleteSessionLog(session.id)}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Expanded Inspector Body */}
                {isExpanded && (
                  <div className="space-y-4 border-t border-[#E7E2D8] bg-[#FCFBF8] p-4">
                    {/* Stage Breakdown */}
                    <div>
                      <div className="mb-2 text-[11px] font-black uppercase tracking-wider text-slate-500">
                        Stage Breakdown
                      </div>
                      {session.stages.length === 0 ? (
                        <p className="text-xs font-medium text-slate-400">
                          Only Stage 0 intro turns recorded so far.
                        </p>
                      ) : (
                        <div className="grid gap-2 md:grid-cols-2">
                          {session.stages.map((st) => (
                            <div
                              key={st.stageNumber}
                              className="rounded-xl border border-[#E7E2D8] bg-white p-3"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-black text-slate-800">
                                  Stage {st.stageNumber}: {st.stageTitle}
                                </span>
                                {st.completed ? (
                                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800">
                                    ✓ Mastered
                                  </span>
                                ) : st.skipped ? (
                                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-black text-slate-600">
                                    Skipped
                                  </span>
                                ) : (
                                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-black text-amber-700">
                                    Active
                                  </span>
                                )}
                              </div>
                              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-500">
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                                  {st.primitive}
                                </span>
                                <span>
                                  {formatDurationCompact(st.timeSpentSec)}
                                </span>
                                <span>{st.checkCount} checks</span>
                                <span>{st.helpCount} hints</span>
                                <span
                                  className={
                                    st.strikeCount > 0
                                      ? "font-black text-rose-600"
                                      : ""
                                  }
                                >
                                  {st.strikeCount} strikes
                                </span>
                              </div>
                              {st.trapIdsTriggered.length > 0 && (
                                <div className="mt-1.5 flex flex-wrap gap-1">
                                  {st.trapIdsTriggered.map((trap) => (
                                    <span
                                      key={trap}
                                      className="rounded-md bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-700"
                                    >
                                      Trap: {trap}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Transcript Timeline */}
                    <div>
                      <div className="mb-2 text-[11px] font-black uppercase tracking-wider text-slate-500">
                        Transcript Timeline ({session.turns.length})
                      </div>
                      {session.turns.length === 0 ? (
                        <p className="text-xs font-medium text-slate-400">
                          No conversation turns recorded in this session yet.
                        </p>
                      ) : (
                        <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                          {session.turns.map((turn) => (
                            <div
                              key={turn.id}
                              className={`rounded-xl border px-3 py-2 text-xs ${
                                turn.role === "tutor"
                                  ? "border-indigo-100 bg-white"
                                  : "border-amber-200/70 bg-amber-50/50"
                              }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`font-black ${
                                      turn.role === "tutor"
                                        ? "text-indigo-700"
                                        : "text-amber-800"
                                    }`}
                                  >
                                    {turn.role === "tutor"
                                      ? "Coach Mia"
                                      : session.profileName}
                                  </span>
                                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">
                                    {turn.view === "INTRO"
                                      ? "Stage 0 Intro"
                                      : `Stage ${turn.stageNumber}`}
                                  </span>
                                  {turn.circuitBreakerEvent &&
                                    turn.circuitBreakerEvent !== "NONE" && (
                                      <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-black text-rose-700">
                                        {turn.circuitBreakerEvent}
                                      </span>
                                    )}
                                  {turn.coachNote && (
                                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                                      {turn.coachNote}
                                    </span>
                                  )}
                                  {turn.trapId && (
                                    <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                                      Trap: {turn.trapId}
                                    </span>
                                  )}
                                </div>
                                <span className="text-[10px] font-medium text-slate-400">
                                  {formatShortTimestamp(turn.timestamp)}
                                  {turn.providerUsed
                                    ? ` · ${turn.providerUsed}`
                                    : ""}
                                </span>
                              </div>
                              <p className="mt-1 whitespace-pre-wrap font-medium text-slate-700">
                                {turn.content}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
