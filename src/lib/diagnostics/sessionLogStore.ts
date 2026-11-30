import { z } from "zod";

export const SESSION_LOGS_STORAGE_KEY = "wondermath_session_logs_v1";
export const MAX_SESSION_LOGS = 40;
export const MAX_TURNS_PER_SESSION = 120;

export const SessionTurnSourceSchema = z.enum([
  "llm",
  "deterministic",
  "intro-qa",
  "intro-check",
  "check-action",
  "help-action",
]);

export type SessionTurnSource = z.infer<typeof SessionTurnSourceSchema>;

export const SessionTurnLogSchema = z.object({
  id: z.string().min(1),
  timestamp: z.string().min(1),
  role: z.enum(["student", "tutor", "system"]),
  view: z.enum(["INTRO", "STAGE"]).default("STAGE"),
  stageNumber: z.number().int().min(1),
  content: z.string().min(1),
  source: SessionTurnSourceSchema.optional(),
  circuitBreakerEvent: z.string().optional(),
  coachNote: z.string().optional(),
  providerUsed: z.string().optional(),
  trapId: z.string().optional(),
});

export type SessionTurnLog = z.infer<typeof SessionTurnLogSchema>;

export const StageDiagnosticSummarySchema = z.object({
  stageNumber: z.number().int().min(1),
  stageTitle: z.string().min(1),
  primitive: z.string().min(1),
  timeSpentSec: z.number().nonnegative().default(0),
  checkCount: z.number().int().nonnegative().default(0),
  helpCount: z.number().int().nonnegative().default(0),
  strikeCount: z.number().int().nonnegative().default(0),
  hitThreeStrikes: z.boolean().default(false),
  completed: z.boolean().default(false),
  skipped: z.boolean().default(false),
  trapIdsTriggered: z.array(z.string()).default([]),
});

export type StageDiagnosticSummary = z.infer<
  typeof StageDiagnosticSummarySchema
>;

export const SessionLogEntrySchema = z.object({
  id: z.string().min(1),
  startedAt: z.string().min(1),
  updatedAt: z.string().min(1),
  endedAt: z.string().optional(),
  profileId: z.string().min(1),
  profileName: z.string().min(1),
  trackId: z.string().optional(),
  trackTitle: z.string().optional(),
  moduleId: z.string().min(1),
  moduleTitle: z.string().min(1),
  stepKind: z.enum(["module", "paper-checkpoint"]).default("module"),
  completed: z.boolean().default(false),
  cleanCompletion: z.boolean().default(false),
  hadThreeStrikes: z.boolean().default(false),
  totalTimeSec: z.number().nonnegative().default(0),
  stages: z.array(StageDiagnosticSummarySchema).default([]),
  turns: z.array(SessionTurnLogSchema).default([]),
});

export type SessionLogEntry = z.infer<typeof SessionLogEntrySchema>;

export const SessionLogExportPayloadSchema = z.object({
  schemaVersion: z.literal("1.0"),
  exportedAt: z.string().min(1),
  sessionCount: z.number().int().nonnegative(),
  sessions: z.array(SessionLogEntrySchema),
});

export type SessionLogExportPayload = z.infer<
  typeof SessionLogExportPayloadSchema
>;

export interface StageMetaInput {
  stageNumber: number;
  stageTitle: string;
  primitive: string;
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function createSessionLogEntry(params: {
  id?: string;
  profileId: string;
  profileName: string;
  trackId?: string;
  trackTitle?: string;
  moduleId: string;
  moduleTitle: string;
  stepKind?: "module" | "paper-checkpoint";
  now?: string;
}): SessionLogEntry {
  const now = params.now ?? new Date().toISOString();
  return {
    id: params.id || makeId("sess"),
    startedAt: now,
    updatedAt: now,
    profileId: params.profileId,
    profileName: params.profileName,
    trackId: params.trackId,
    trackTitle: params.trackTitle,
    moduleId: params.moduleId,
    moduleTitle: params.moduleTitle,
    stepKind: params.stepKind ?? "module",
    completed: false,
    cleanCompletion: false,
    hadThreeStrikes: false,
    totalTimeSec: 0,
    stages: [],
    turns: [],
  };
}

function recomputeTotalTimeSec(stages: StageDiagnosticSummary[]): number {
  return Math.round(
    stages.reduce((sum, s) => sum + Math.max(0, s.timeSpentSec), 0)
  );
}

export function ensureStageDiagnostic(
  session: SessionLogEntry,
  stageMeta: StageMetaInput
): { session: SessionLogEntry; stageIndex: number } {
  const idx = session.stages.findIndex(
    (s) => s.stageNumber === stageMeta.stageNumber
  );
  if (idx !== -1) {
    return { session, stageIndex: idx };
  }
  const nextStages = [
    ...session.stages,
    {
      stageNumber: stageMeta.stageNumber,
      stageTitle: stageMeta.stageTitle,
      primitive: stageMeta.primitive,
      timeSpentSec: 0,
      checkCount: 0,
      helpCount: 0,
      strikeCount: 0,
      hitThreeStrikes: false,
      completed: false,
      skipped: false,
      trapIdsTriggered: [],
    },
  ].sort((a, b) => a.stageNumber - b.stageNumber);
  const newIdx = nextStages.findIndex(
    (s) => s.stageNumber === stageMeta.stageNumber
  );
  return {
    session: { ...session, stages: nextStages },
    stageIndex: newIdx,
  };
}

export function recordStageTimeDelta(
  session: SessionLogEntry,
  stageMeta: StageMetaInput,
  deltaSec: number,
  now: string = new Date().toISOString()
): SessionLogEntry {
  const safeDelta = Math.max(0, Math.round(deltaSec));
  const { session: ensured, stageIndex } = ensureStageDiagnostic(
    session,
    stageMeta
  );
  if (safeDelta === 0) {
    return { ...ensured, updatedAt: now };
  }
  const nextStages = ensured.stages.map((st, idx) =>
    idx === stageIndex
      ? { ...st, timeSpentSec: st.timeSpentSec + safeDelta }
      : st
  );
  return {
    ...ensured,
    updatedAt: now,
    stages: nextStages,
    totalTimeSec: recomputeTotalTimeSec(nextStages),
  };
}

export function recordSessionStageCheck(
  session: SessionLogEntry,
  stageMeta: StageMetaInput,
  event: {
    passed?: boolean;
    isHelp?: boolean;
    hitThreeStrikes?: boolean;
    trapId?: string;
    now?: string;
  }
): SessionLogEntry {
  const now = event.now ?? new Date().toISOString();
  const { session: ensured, stageIndex } = ensureStageDiagnostic(
    session,
    stageMeta
  );
  const nextStages = ensured.stages.map((st, idx) => {
    if (idx !== stageIndex) return st;
    const trapIdsTriggered =
      event.trapId && !st.trapIdsTriggered.includes(event.trapId)
        ? [...st.trapIdsTriggered, event.trapId]
        : st.trapIdsTriggered;
    if (event.isHelp) {
      return {
        ...st,
        helpCount: st.helpCount + 1,
        trapIdsTriggered,
      };
    }
    const isStrike = event.passed === false;
    return {
      ...st,
      checkCount: st.checkCount + 1,
      strikeCount: isStrike ? st.strikeCount + 1 : st.strikeCount,
      hitThreeStrikes: st.hitThreeStrikes || Boolean(event.hitThreeStrikes),
      trapIdsTriggered,
    };
  });
  return {
    ...ensured,
    updatedAt: now,
    hadThreeStrikes:
      ensured.hadThreeStrikes || Boolean(event.hitThreeStrikes),
    stages: nextStages,
  };
}

export function markSessionStageOutcome(
  session: SessionLogEntry,
  stageMeta: StageMetaInput,
  outcome: { completed?: boolean; skipped?: boolean; now?: string }
): SessionLogEntry {
  const now = outcome.now ?? new Date().toISOString();
  const { session: ensured, stageIndex } = ensureStageDiagnostic(
    session,
    stageMeta
  );
  const nextStages = ensured.stages.map((st, idx) => {
    if (idx !== stageIndex) return st;
    return {
      ...st,
      completed: st.completed || Boolean(outcome.completed),
      skipped: outcome.completed ? false : st.skipped || Boolean(outcome.skipped),
    };
  });
  return {
    ...ensured,
    updatedAt: now,
    stages: nextStages,
  };
}

export function markSessionCompleted(
  session: SessionLogEntry,
  params: { completed: boolean; cleanCompletion: boolean; now?: string }
): SessionLogEntry {
  const now = params.now ?? new Date().toISOString();
  return {
    ...session,
    updatedAt: now,
    endedAt: params.completed ? now : session.endedAt,
    completed: session.completed || params.completed,
    cleanCompletion: params.cleanCompletion && !session.hadThreeStrikes,
  };
}

export function appendSessionTurn(
  session: SessionLogEntry,
  turn: Omit<SessionTurnLog, "id" | "timestamp"> & {
    id?: string;
    timestamp?: string;
  }
): SessionLogEntry {
  const now = turn.timestamp ?? new Date().toISOString();
  const nextTurn: SessionTurnLog = {
    id: turn.id || makeId("turn"),
    timestamp: now,
    role: turn.role,
    view: turn.view,
    stageNumber: turn.stageNumber,
    content: turn.content,
    source: turn.source,
    circuitBreakerEvent: turn.circuitBreakerEvent,
    coachNote: turn.coachNote,
    providerUsed: turn.providerUsed,
    trapId: turn.trapId,
  };
  let nextTurns = [...session.turns, nextTurn];
  if (nextTurns.length > MAX_TURNS_PER_SESSION) {
    nextTurns = nextTurns.slice(nextTurns.length - MAX_TURNS_PER_SESSION);
  }
  return {
    ...session,
    updatedAt: now,
    turns: nextTurns,
  };
}

export function upsertSessionLogInList(
  existing: SessionLogEntry[],
  entry: SessionLogEntry,
  maxEntries: number = MAX_SESSION_LOGS
): SessionLogEntry[] {
  const filtered = existing.filter((s) => s.id !== entry.id);
  const combined = [entry, ...filtered].sort((a, b) =>
    b.startedAt.localeCompare(a.startedAt)
  );
  return combined.slice(0, Math.max(1, maxEntries));
}

export function buildSessionLogExportPayload(
  sessions: SessionLogEntry[],
  singleSessionId?: string,
  exportedAt: string = new Date().toISOString()
): SessionLogExportPayload {
  const selected = singleSessionId
    ? sessions.filter((s) => s.id === singleSessionId)
    : sessions;
  return {
    schemaVersion: "1.0",
    exportedAt,
    sessionCount: selected.length,
    sessions: selected,
  };
}

export function loadSessionLogs(): SessionLogEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SESSION_LOGS_STORAGE_KEY);
    if (!raw) return [];
    const parsedList = JSON.parse(raw);
    if (!Array.isArray(parsedList)) return [];
    const valid: SessionLogEntry[] = [];
    for (const item of parsedList) {
      const res = SessionLogEntrySchema.safeParse(item);
      if (res.success) valid.push(res.data);
    }
    return valid
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
      .slice(0, MAX_SESSION_LOGS);
  } catch {
    return [];
  }
}

function persistSessionLogs(logs: SessionLogEntry[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      SESSION_LOGS_STORAGE_KEY,
      JSON.stringify(logs.slice(0, MAX_SESSION_LOGS))
    );
  } catch {
    // Best-effort if localStorage quota is tight: trim older half and retry
    try {
      window.localStorage.setItem(
        SESSION_LOGS_STORAGE_KEY,
        JSON.stringify(logs.slice(0, Math.max(5, Math.floor(logs.length / 2))))
      );
    } catch {
      // ignore
    }
  }
}

export function saveSessionLog(entry: SessionLogEntry): SessionLogEntry[] {
  const existing = loadSessionLogs();
  const next = upsertSessionLogInList(existing, entry, MAX_SESSION_LOGS);
  persistSessionLogs(next);
  return next;
}

export function deleteSessionLog(sessionId: string): SessionLogEntry[] {
  const existing = loadSessionLogs();
  const next = existing.filter((s) => s.id !== sessionId);
  persistSessionLogs(next);
  return next;
}

export function clearSessionLogs(): SessionLogEntry[] {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(SESSION_LOGS_STORAGE_KEY);
  }
  return [];
}

export function downloadSessionLogsJson(
  sessions: SessionLogEntry[],
  singleSessionId?: string
): void {
  if (typeof window === "undefined") return;
  const payload = buildSessionLogExportPayload(sessions, singleSessionId);
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const fileSlug = singleSessionId
    ? `wondermath-session-${singleSessionId}`
    : `wondermath-session-logs-${dateStamp}`;
  const a = document.createElement("a");
  a.href = url;
  a.download = `${fileSlug}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function shareOrCopySessionLogsJson(
  sessions: SessionLogEntry[],
  singleSessionId?: string
): Promise<{
  status: "shared" | "copied" | "cancelled" | "error";
  message: string;
}> {
  if (typeof window === "undefined") {
    return { status: "error", message: "Export is only available in browser." };
  }
  const payload = buildSessionLogExportPayload(sessions, singleSessionId);
  const json = JSON.stringify(payload, null, 2);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const fileName = singleSessionId
    ? `wondermath-session-${singleSessionId}.json`
    : `wondermath-session-logs-${dateStamp}.json`;
  const title = singleSessionId
    ? "WonderMath Session Log"
    : `WonderMath Session Logs (${payload.sessionCount})`;

  // 1. Prefer Web Share API (frictionless AirDrop / Notes / Files on iPad Safari)
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      const file =
        typeof File === "function"
          ? new File([json], fileName, { type: "application/json" })
          : null;
      const canShareFile =
        file &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] });

      if (canShareFile && file) {
        await navigator.share({ title, files: [file] });
        return { status: "shared", message: "Shared session log file!" };
      }

      await navigator.share({ title, text: json });
      return { status: "shared", message: "Shared session log JSON!" };
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        return { status: "cancelled", message: "Share cancelled." };
      }
      // Fall through to clipboard fallback if Web Share rejects or is blocked
    }
  }

  // 2. Clipboard API fallback
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(json);
      return {
        status: "copied",
        message: "Copied session log JSON to clipboard!",
      };
    } catch {
      // fall through to textarea fallback
    }
  }

  // 3. Legacy execCommand fallback
  try {
    const textarea = document.createElement("textarea");
    textarea.value = json;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    if (ok) {
      return {
        status: "copied",
        message: "Copied session log JSON to clipboard!",
      };
    }
  } catch {
    // ignore
  }

  return {
    status: "error",
    message: "Could not share or copy automatically — try Download .json.",
  };
}

export function formatDurationCompact(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return rem === 0 ? `${m}m` : `${m}m ${rem}s`;
}
