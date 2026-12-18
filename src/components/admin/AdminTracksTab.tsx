"use client";

import React, { useEffect, useState } from "react";
import { ChildProfile, getAssignedTracksForProfile } from "@/lib/profile/profileStore";
import { ResolvedModuleSummary } from "@/lib/cartridge/trackRepository";
import {
  ContentStatus,
  getResolvedTrackSteps,
  getTrackActiveModuleCount,
  isSafePdfUrl,
  PaperCheckpointStep,
  syncTrackModuleIdsFromSteps,
  TrackPdfAttachment,
  TrackPdfCategory,
  TrackSpec,
  TrackStepSpec,
} from "@/lib/cartridge/trackSchema";
import type { CurriculumOverride } from "@/lib/cartridge/curriculumStore";
import { MasteryCheck } from "@/lib/cartridge/schema";
import {
  buildExportableCatalogIndex,
  deleteSandboxTrack,
  downloadCatalogJsonFile,
  downloadTrackJsonFile,
  ResolvedTrackEntry,
  restorePublishedTrack,
  revertSandboxTrackOverride,
  slugifyTrackId,
  TrackSandboxState,
  upsertSandboxTrack,
} from "@/lib/cartridge/trackSandboxStore";
import { downloadCartridgeFile } from "@/lib/cartridge/libraryStore";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Download,
  Edit3,
  FileText,
  Layers,
  PenTool,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";

const TRACK_ICONS = ["🧭", "🍊", "🚀", "🧪", "🍕", "📐", "🏛️", "🌿", "🤖", "🎯"];

interface AdminTracksTabProps {
  publishedTracks: TrackSpec[];
  resolvedTracks: ResolvedTrackEntry[];
  trackSandbox: TrackSandboxState;
  moduleSummaries: ResolvedModuleSummary[];
  curriculumOverrides?: Record<string, CurriculumOverride>;
  inactiveModuleIds?: Set<string>;
  profiles: ChildProfile[];
  pendingSeedModuleId?: string | null;
  onConsumeSeedModule?: () => void;
  onTrackSandboxChange: (
    nextSandbox: TrackSandboxState,
    deletedTrackId?: string
  ) => void;
  onPlayTrack: (track: TrackSpec) => void;
}

interface TrackFormState {
  mode: "create" | "edit";
  id: string;
  idTouched: boolean;
  title: string;
  subtitle: string;
  description: string;
  icon: string;
  gradeLevel: string;
  subject: string;
  estimatedMinutes: string;
  tagsText: string;
  status: ContentStatus;
  steps: TrackStepSpec[];
  pdfs: TrackPdfAttachment[];
}

interface PaperDraftForm {
  editingIndex: number | null;
  id: string;
  title: string;
  subtitle: string;
  pdfId: string;
  pageHint: string;
  estimatedMinutes: string;
  instructionsText: string;
  exampleTip: string;
  debriefPrompt: string;
  masteryVibe: string;
  reflectionMode: "OPEN_SOCRATIC" | "SHORT_INPUT";
  acceptedValuesText: string;
  celebrationSpeech: string;
}

function buildEmptyPaperDraft(): PaperDraftForm {
  return {
    editingIndex: null,
    id: "",
    title: "",
    subtitle: "",
    pdfId: "",
    pageHint: "",
    estimatedMinutes: "5",
    instructionsText:
      "Draw two tens-frames on your paper.\nShow one way to break the number apart and write the matching equation.",
    exampleTip: "",
    debriefPrompt:
      "Nice pencil work! Tell me what you drew on paper and how you split the number.",
    masteryVibe:
      "The student explains in her own words how she composed or decomposed the quantity on paper.",
    reflectionMode: "OPEN_SOCRATIC",
    acceptedValuesText: "",
    celebrationSpeech: "Awesome paper work! Let's keep going.",
  };
}

function checkpointToPaperDraft(
  cp: PaperCheckpointStep,
  editingIndex: number
): PaperDraftForm {
  return {
    editingIndex,
    id: cp.id,
    title: cp.title,
    subtitle: cp.subtitle || "",
    pdfId: cp.pdfId || "",
    pageHint: cp.pageHint || "",
    estimatedMinutes: String(cp.estimatedMinutes ?? 5),
    instructionsText: cp.instructions.join("\n"),
    exampleTip: cp.exampleTip || "",
    debriefPrompt: cp.debriefPrompt,
    masteryVibe: cp.masteryVibe,
    reflectionMode:
      cp.masteryCheck.type === "SHORT_INPUT" ? "SHORT_INPUT" : "OPEN_SOCRATIC",
    acceptedValuesText:
      cp.masteryCheck.type === "SHORT_INPUT"
        ? cp.masteryCheck.acceptedValues.join(", ")
        : "",
    celebrationSpeech: cp.masteryCelebrationSpeech,
  };
}

function buildEmptyForm(seedModuleId?: string | null): TrackFormState {
  return {
    mode: "create",
    id: "",
    idTouched: false,
    title: "",
    subtitle: "",
    description: "",
    icon: "🧭",
    gradeLevel: "4th-5th Grade",
    subject: "Math",
    estimatedMinutes: "45",
    tagsText: "skill-sprint",
    status: "active",
    steps: seedModuleId ? [{ type: "module", moduleId: seedModuleId }] : [],
    pdfs: [],
  };
}

function trackToForm(track: TrackSpec): TrackFormState {
  return {
    mode: "edit",
    id: track.manifest.id,
    idTouched: true,
    title: track.manifest.title,
    subtitle: track.manifest.subtitle || "",
    description: track.manifest.description,
    icon: track.manifest.icon,
    gradeLevel: track.manifest.gradeLevel,
    subject: track.manifest.subject,
    estimatedMinutes: track.manifest.estimatedMinutes
      ? String(track.manifest.estimatedMinutes)
      : "45",
    tagsText: track.manifest.tags.join(", "),
    status: track.manifest.status ?? "active",
    steps: getResolvedTrackSteps(track),
    pdfs: track.pdfs.map((p) => ({ ...p })),
  };
}

export function AdminTracksTab({
  publishedTracks,
  resolvedTracks,
  trackSandbox,
  moduleSummaries,
  curriculumOverrides,
  inactiveModuleIds,
  profiles,
  pendingSeedModuleId,
  onConsumeSeedModule,
  onTrackSandboxChange,
  onPlayTrack,
}: AdminTracksTabProps) {
  const [form, setForm] = useState<TrackFormState | null>(null);
  const [moduleToAdd, setModuleToAdd] = useState<string>("");
  const [paperDraft, setPaperDraft] = useState<PaperDraftForm | null>(null);
  const [paperError, setPaperError] = useState<string | null>(null);
  const [pdfTitle, setPdfTitle] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");
  const [pdfCategory, setPdfCategory] =
    useState<TrackPdfCategory>("worksheet");
  const [pdfDescription, setPdfDescription] = useState("");
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<{
    message: string;
    localDrafts: typeof moduleSummaries;
  } | null>(null);

  useEffect(() => {
    if (pendingSeedModuleId) {
      setForm(buildEmptyForm(pendingSeedModuleId));
      setFormErrors([]);
      setPdfError(null);
      onConsumeSeedModule?.();
    }
  }, [pendingSeedModuleId, onConsumeSeedModule]);

  const moduleMap = new Map(moduleSummaries.map((m) => [m.id, m] as const));
  const publishedTrackIds = publishedTracks.map((t) => t.manifest.id);
  const tracks = resolvedTracks.map((r) => r.track);

  const openCreateForm = () => {
    setForm(buildEmptyForm());
    setModuleToAdd("");
    setPaperDraft(null);
    setPaperError(null);
    setFormErrors([]);
    setPdfError(null);
    setConfirmDeleteId(null);
  };

  const openEditForm = (track: TrackSpec) => {
    setForm(trackToForm(track));
    setModuleToAdd("");
    setPaperDraft(null);
    setPaperError(null);
    setFormErrors([]);
    setPdfError(null);
    setConfirmDeleteId(null);
  };

  const handleAddModuleStep = () => {
    if (!form || !moduleToAdd) return;
    if (
      form.steps.some(
        (s) => s.type === "module" && s.moduleId === moduleToAdd
      )
    ) {
      return;
    }
    setForm({
      ...form,
      steps: [...form.steps, { type: "module", moduleId: moduleToAdd }],
    });
    setModuleToAdd("");
  };

  const handleSavePaperDraft = () => {
    if (!form || !paperDraft) return;
    setPaperError(null);
    const title = paperDraft.title.trim();
    if (!title) {
      setPaperError("Please enter a Paper Checkpoint title.");
      return;
    }
    const instructions = paperDraft.instructionsText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 6);
    if (instructions.length === 0) {
      setPaperError("Add at least one paper instruction line.");
      return;
    }
    const debriefPrompt = paperDraft.debriefPrompt.trim();
    if (!debriefPrompt) {
      setPaperError("Please enter a Coach Mia debrief question.");
      return;
    }

    const baseId =
      slugifyTrackId(paperDraft.id || title) ||
      `paper-checkpoint-${form.steps.length + 1}`;
    const duplicate = form.steps.some(
      (s, idx) =>
        idx !== paperDraft.editingIndex &&
        s.type === "paper_checkpoint" &&
        s.id === baseId
    );
    const resolvedCpId = duplicate
      ? `${baseId}-${form.steps.length + 1}`
      : baseId;

    let masteryCheck: MasteryCheck = { type: "OPEN_SOCRATIC" };
    if (paperDraft.reflectionMode === "SHORT_INPUT") {
      const acceptedValues = paperDraft.acceptedValuesText
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean);
      if (acceptedValues.length === 0) {
        setPaperError(
          "Enter at least one accepted short answer (comma-separated) or choose Socratic Debrief."
        );
        return;
      }
      const firstNum = Number(acceptedValues[0]);
      masteryCheck = {
        type: "SHORT_INPUT",
        question: debriefPrompt,
        acceptedValues,
        numericEquivalent: Number.isFinite(firstNum) ? firstNum : undefined,
        escalateToLLMOnMiss: true,
      };
    }

    const mins = Number(paperDraft.estimatedMinutes);
    const checkpointStep: PaperCheckpointStep = {
      type: "paper_checkpoint",
      id: resolvedCpId,
      title,
      subtitle: paperDraft.subtitle.trim() || undefined,
      icon: "✏️",
      pdfId: paperDraft.pdfId || undefined,
      pageHint: paperDraft.pageHint.trim() || undefined,
      estimatedMinutes:
        Number.isFinite(mins) && mins >= 1 ? Math.round(mins) : 5,
      instructions,
      exampleTip: paperDraft.exampleTip.trim() || undefined,
      debriefPrompt,
      masteryVibe:
        paperDraft.masteryVibe.trim() ||
        "The student explains her paper strategy clearly.",
      masteryCheck,
      masteryCelebrationSpeech:
        paperDraft.celebrationSpeech.trim() ||
        "Awesome pencil-and-paper work! Let's keep going.",
      trapCards: [],
      coachNote: "Paper Checkpoint",
    };

    const nextSteps =
      paperDraft.editingIndex !== null
        ? form.steps.map((s, idx) =>
            idx === paperDraft.editingIndex ? checkpointStep : s
          )
        : [...form.steps, checkpointStep];

    setForm({ ...form, steps: nextSteps });
    setPaperDraft(null);
  };

  const handleMoveStep = (idx: number, dir: -1 | 1) => {
    if (!form) return;
    const target = idx + dir;
    if (target < 0 || target >= form.steps.length) return;
    const next = [...form.steps];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    setForm({ ...form, steps: next });
  };

  const handleRemoveStep = (idxToRemove: number) => {
    if (!form) return;
    setForm({
      ...form,
      steps: form.steps.filter((_, idx) => idx !== idxToRemove),
    });
  };

  const handleAddPdf = () => {
    if (!form) return;
    setPdfError(null);
    const trimmedTitle = pdfTitle.trim();
    const trimmedUrl = pdfUrl.trim();
    if (!trimmedTitle) {
      setPdfError("Please enter a PDF title.");
      return;
    }
    if (!isSafePdfUrl(trimmedUrl)) {
      setPdfError(
        "PDF URL must start with /content/ and end in .pdf, or be an https:// link."
      );
      return;
    }
    const baseId = slugifyTrackId(trimmedTitle) || `pdf-${Date.now()}`;
    const uniqueId = form.pdfs.some((p) => p.id === baseId)
      ? `${baseId}-${form.pdfs.length + 1}`
      : baseId;

    setForm({
      ...form,
      pdfs: [
        ...form.pdfs,
        {
          id: uniqueId,
          title: trimmedTitle,
          description: pdfDescription.trim() || undefined,
          url: trimmedUrl,
          category: pdfCategory,
        },
      ],
    });
    setPdfTitle("");
    setPdfUrl("");
    setPdfDescription("");
  };

  const handleSaveTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setFormErrors([]);

    const resolvedId =
      form.id.trim() || slugifyTrackId(form.title) || `track-${Date.now()}`;

    if (
      form.mode === "create" &&
      tracks.some((t) => t.manifest.id === resolvedId)
    ) {
      setFormErrors([
        `A Track with id "${resolvedId}" already exists. Choose a unique Track ID.`,
      ]);
      return;
    }

    const minutesNum = Number(form.estimatedMinutes);
    const candidate = {
      schemaVersion: "1.0" as const,
      format: "skill-sprint" as const,
      manifest: {
        id: resolvedId,
        title: form.title.trim(),
        subtitle: form.subtitle.trim() || undefined,
        description: form.description.trim(),
        icon: form.icon.trim() || "🧭",
        gradeLevel: form.gradeLevel.trim(),
        subject: form.subject.trim(),
        estimatedMinutes:
          Number.isFinite(minutesNum) && minutesNum >= 5
            ? Math.round(minutesNum)
            : undefined,
        tags: form.tagsText
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        status: form.status,
      },
      moduleIds: syncTrackModuleIdsFromSteps(form.steps),
      steps: form.steps.some((s) => s.type === "paper_checkpoint")
        ? form.steps
        : undefined,
      pdfs: form.pdfs,
    };

    const res = upsertSandboxTrack(candidate);
    if (!res.success) {
      setFormErrors(res.errors);
      return;
    }

    onTrackSandboxChange(res.sandbox);
    setForm(null);
  };

  const handleDeleteTrack = (trackId: string) => {
    if (confirmDeleteId !== trackId) {
      setConfirmDeleteId(trackId);
      return;
    }
    const nextSandbox = deleteSandboxTrack(trackId, publishedTrackIds);
    onTrackSandboxChange(nextSandbox, trackId);
    setConfirmDeleteId(null);
    if (form?.id === trackId) {
      setForm(null);
    }
  };

  const handleToggleTrackStatus = (track: TrackSpec) => {
    const nextStatus: ContentStatus =
      (track.manifest.status ?? "active") === "inactive" ? "active" : "inactive";
    const res = upsertSandboxTrack({
      ...track,
      manifest: {
        ...track.manifest,
        status: nextStatus,
      },
    });
    if (res.success) {
      onTrackSandboxChange(res.sandbox);
    }
  };

  const handleExportCatalog = () => {
    const exported = buildExportableCatalogIndex(
      tracks,
      moduleSummaries,
      curriculumOverrides
    );
    if (exported.validationErrors.length > 0) {
      setFormErrors(exported.validationErrors);
      return;
    }
    downloadCatalogJsonFile(exported.catalog);
    const localModEntries = exported.localOnlyModuleIds
      .map((id) => moduleMap.get(id))
      .filter((m): m is ResolvedModuleSummary => Boolean(m));

    setExportNotice({
      message:
        localModEntries.length > 0
          ? `Downloaded catalog.json! ${localModEntries.length} Track step(s) are local-only drafts—export them below into public/content/modules/ before committing.`
          : "Downloaded schema-valid catalog.json ready for public/content/catalog.json!",
      localDrafts: localModEntries,
    });
  };

  const availableModulesForForm = form
    ? moduleSummaries.filter(
        (m) => !form.steps.some((s) => s.type === "module" && s.moduleId === m.id)
      )
    : [];

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
            Learning Tracks ({resolvedTracks.length})
          </h3>
          <p className="text-xs font-semibold text-slate-500">
            Compose multi-module Tracks from published or local draft modules. Changes save to browser storage until Phase 12 connects the shared database.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCatalog}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-indigo-600" />
            Export catalog.json
          </button>
          <button
            type="button"
            onClick={openCreateForm}
            className="tactile-btn-primary flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Create New Track
          </button>
        </div>
      </div>

      {/* Export Notice */}
      {exportNotice && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-xs text-emerald-950 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <span className="font-bold">✅ {exportNotice.message}</span>
            <button
              type="button"
              onClick={() => setExportNotice(null)}
              className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {exportNotice.localDrafts.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {exportNotice.localDrafts.map((mod) => (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() =>
                    mod.cartridge && downloadCartridgeFile(mod.cartridge)
                  }
                  className="flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-black text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  {mod.id}.tutor.json
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Restore Deleted Published Tracks */}
      {trackSandbox.deletedTrackIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-xs">
          <span className="font-bold text-amber-950">
            Hidden published Track(s):{" "}
            {trackSandbox.deletedTrackIds.join(", ")}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {trackSandbox.deletedTrackIds.map((deletedId) => (
              <button
                key={deletedId}
                type="button"
                onClick={() =>
                  onTrackSandboxChange(restorePublishedTrack(deletedId))
                }
                className="flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-black text-amber-900 hover:bg-amber-100 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Restore {deletedId}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Create / Edit Track Builder Form */}
      {form && (
        <form
          onSubmit={handleSaveTrack}
          className="rounded-3xl border-2 border-indigo-300 bg-indigo-50/40 p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-indigo-200/80 pb-3">
            <h4 className="flex items-center gap-2 text-sm font-black text-indigo-950">
              <Layers className="h-4 w-4 text-indigo-600" />
              {form.mode === "create"
                ? "Create New Learning Track"
                : `Edit Track: ${form.title || form.id}`}
            </h4>
            <button
              type="button"
              onClick={() => setForm(null)}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Cancel
            </button>
          </div>

          {/* Icon picker + Title + ID */}
          <div className="space-y-2">
            <label className="block text-[11px] font-black uppercase text-slate-500">
              Icon
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              {TRACK_ICONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setForm({ ...form, icon: emoji })}
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border-2 text-lg cursor-pointer ${
                    form.icon === emoji
                      ? "border-indigo-500 bg-white"
                      : "border-transparent bg-white/70 hover:bg-white"
                  }`}
                >
                  {emoji}
                </button>
              ))}
              <input
                value={form.icon}
                onChange={(e) => setForm({ ...form, icon: e.target.value })}
                className="h-9 w-16 rounded-xl border-2 border-[#E7E2D8] bg-white px-2 text-center text-sm font-bold"
                aria-label="Custom Track Icon"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-black uppercase text-slate-500">
                Track Title *
              </label>
              <input
                required
                value={form.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setForm({
                    ...form,
                    title,
                    id:
                      form.mode === "create" && !form.idTouched
                        ? slugifyTrackId(title)
                        : form.id,
                  });
                }}
                placeholder="e.g. Decimals & Fractions Mastery"
                className="w-full rounded-xl border-2 border-[#E7E2D8] bg-white px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-indigo-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-black uppercase text-slate-500">
                Track ID (slug) *
              </label>
              <input
                required
                disabled={form.mode === "edit"}
                value={form.id}
                onChange={(e) =>
                  setForm({
                    ...form,
                    id: slugifyTrackId(e.target.value),
                    idTouched: true,
                  })
                }
                placeholder="decimals-fractions-mastery"
                className="w-full rounded-xl border-2 border-[#E7E2D8] bg-white px-3 py-2 text-xs font-mono font-bold text-slate-800 outline-none focus:border-indigo-400 disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-black uppercase text-slate-500">
                Subtitle
              </label>
              <input
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                placeholder="Optional short tagline"
                className="w-full rounded-xl border-2 border-[#E7E2D8] bg-white px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-indigo-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-black uppercase text-slate-500">
                Grade Level *
              </label>
              <input
                required
                value={form.gradeLevel}
                onChange={(e) =>
                  setForm({ ...form, gradeLevel: e.target.value })
                }
                placeholder="4th-5th Grade"
                className="w-full rounded-xl border-2 border-[#E7E2D8] bg-white px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-indigo-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-black uppercase text-slate-500">
                Subject *
              </label>
              <input
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="Math > Fractions"
                className="w-full rounded-xl border-2 border-[#E7E2D8] bg-white px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-indigo-400"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-black uppercase text-slate-500">
                Description *
              </label>
              <textarea
                required
                rows={2}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="What learners practice and master in this Track..."
                className="w-full rounded-xl border-2 border-[#E7E2D8] bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-400"
              />
            </div>
            <div className="space-y-2">
              <div>
                <label className="mb-1 block text-[11px] font-black uppercase text-slate-500">
                  Visibility Status
                </label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      status: e.target.value as ContentStatus,
                    })
                  }
                  className="w-full rounded-xl border-2 border-[#E7E2D8] bg-white px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-indigo-400"
                >
                  <option value="active">Active (Visible to Assigned Learners)</option>
                  <option value="inactive">Inactive (Admin Only)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-black uppercase text-slate-500">
                  Est. Minutes
                </label>
                <input
                  type="number"
                  min={5}
                  max={600}
                  value={form.estimatedMinutes}
                  onChange={(e) =>
                    setForm({ ...form, estimatedMinutes: e.target.value })
                  }
                  className="w-full rounded-xl border-2 border-[#E7E2D8] bg-white px-3 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-indigo-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-black uppercase text-slate-500">
                  Tags (comma-sep)
                </label>
                <input
                  value={form.tagsText}
                  onChange={(e) =>
                    setForm({ ...form, tagsText: e.target.value })
                  }
                  className="w-full rounded-xl border-2 border-[#E7E2D8] bg-white px-3 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-indigo-400"
                />
              </div>
            </div>
          </div>

          {/* Track Step Composer (Modules & Paper Checkpoints) */}
          <div className="rounded-2xl border border-indigo-200 bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-black text-slate-800">
                  Ordered Track Steps ({form.steps.length}) *
                </div>
                <div className="text-[11px] font-semibold text-slate-400">
                  Mix digital modules (published or local drafts) with pencil-and-paper checkpoints.
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPaperError(null);
                  setPaperDraft(buildEmptyPaperDraft());
                }}
                className="flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-black text-amber-900 hover:bg-amber-100 cursor-pointer"
              >
                <PenTool className="h-3.5 w-3.5" />
                + Add Paper Checkpoint
              </button>
            </div>

            {form.steps.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-center text-xs font-bold text-slate-500">
                No steps added yet — append a module or paper checkpoint below.
              </div>
            ) : (
              <div className="space-y-1.5">
                {form.steps.map((step, idx) => {
                  const mod =
                    step.type === "module"
                      ? moduleMap.get(step.moduleId)
                      : undefined;
                  return (
                    <div
                      key={
                        step.type === "module"
                          ? `mod:${step.moduleId}`
                          : `cp:${step.id}`
                      }
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#E7E2D8] bg-[#FCFBF8] px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-black text-white">
                          {idx + 1}
                        </span>
                        <span>
                          {step.type === "paper_checkpoint"
                            ? step.icon || "✏️"
                            : mod?.icon || "🧩"}
                        </span>
                        <span className="truncate font-black text-slate-800">
                          {step.type === "paper_checkpoint"
                            ? step.title
                            : mod?.title || step.moduleId}
                        </span>
                        {step.type === "paper_checkpoint" && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-900">
                            Paper Checkpoint
                          </span>
                        )}
                        {mod?.isLocalDraft && (
                          <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-black text-amber-950">
                            Local Draft
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {step.type === "paper_checkpoint" && (
                          <button
                            type="button"
                            onClick={() => {
                              setPaperError(null);
                              setPaperDraft(checkpointToPaperDraft(step, idx));
                            }}
                            className="rounded-lg border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-50 cursor-pointer"
                            title="Edit paper checkpoint"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveStep(idx, -1)}
                          className="rounded-lg border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-30 cursor-pointer"
                          title="Move step up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === form.steps.length - 1}
                          onClick={() => handleMoveStep(idx, 1)}
                          className="rounded-lg border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-30 cursor-pointer"
                          title="Move step down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveStep(idx)}
                          className="rounded-lg border border-rose-200 bg-rose-50 p-1 text-rose-600 hover:bg-rose-100 cursor-pointer"
                          title="Remove from Track"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Inline Paper Checkpoint Sub-Editor */}
            {paperDraft && (
              <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/50 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-amber-950">
                    ✏️{" "}
                    {paperDraft.editingIndex !== null
                      ? "Edit Paper Checkpoint"
                      : "New Paper Checkpoint"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPaperDraft(null)}
                    className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Close
                  </button>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    value={paperDraft.title}
                    onChange={(e) =>
                      setPaperDraft({ ...paperDraft, title: e.target.value })
                    }
                    placeholder="Title (e.g., Draw Tens-Frames on Paper)"
                    className="rounded-xl border border-amber-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800"
                  />
                  <input
                    value={paperDraft.subtitle}
                    onChange={(e) =>
                      setPaperDraft({ ...paperDraft, subtitle: e.target.value })
                    }
                    placeholder="Subtitle (optional)"
                    className="rounded-xl border border-amber-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                  />
                  <select
                    value={paperDraft.pdfId}
                    onChange={(e) =>
                      setPaperDraft({ ...paperDraft, pdfId: e.target.value })
                    }
                    className="rounded-xl border border-amber-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700"
                  >
                    <option value="">No linked PDF (blank notebook)</option>
                    {form.pdfs.map((pdf) => (
                      <option key={pdf.id} value={pdf.id}>
                        PDF: {pdf.title}
                      </option>
                    ))}
                  </select>
                  <input
                    value={paperDraft.pageHint}
                    onChange={(e) =>
                      setPaperDraft({ ...paperDraft, pageHint: e.target.value })
                    }
                    placeholder="Page hint (e.g., Field Guide p. 2)"
                    className="rounded-xl border border-amber-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[10px] font-black uppercase text-amber-900">
                    Pencil &amp; Paper Instructions (one step per line, up to 6)
                  </label>
                  <textarea
                    rows={3}
                    value={paperDraft.instructionsText}
                    onChange={(e) =>
                      setPaperDraft({
                        ...paperDraft,
                        instructionsText: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                  />
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    value={paperDraft.debriefPrompt}
                    onChange={(e) =>
                      setPaperDraft({
                        ...paperDraft,
                        debriefPrompt: e.target.value,
                      })
                    }
                    placeholder="Coach Mia debrief question"
                    className="rounded-xl border border-amber-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800"
                  />
                  <select
                    value={paperDraft.reflectionMode}
                    onChange={(e) =>
                      setPaperDraft({
                        ...paperDraft,
                        reflectionMode: e.target.value as
                          | "OPEN_SOCRATIC"
                          | "SHORT_INPUT",
                      })
                    }
                    className="rounded-xl border border-amber-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700"
                  >
                    <option value="OPEN_SOCRATIC">
                      Socratic Verbal Debrief (AI / Fallback)
                    </option>
                    <option value="SHORT_INPUT">
                      Deterministic Short Answer Check
                    </option>
                  </select>
                </div>

                {paperDraft.reflectionMode === "SHORT_INPUT" && (
                  <input
                    value={paperDraft.acceptedValuesText}
                    onChange={(e) =>
                      setPaperDraft({
                        ...paperDraft,
                        acceptedValuesText: e.target.value,
                      })
                    }
                    placeholder="Accepted answers (comma-separated, e.g., 47, forty-seven)"
                    className="w-full rounded-xl border border-amber-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800"
                  />
                )}

                {paperError && (
                  <p className="text-xs font-bold text-rose-600">{paperError}</p>
                )}

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPaperDraft(null)}
                    className="rounded-xl px-3 py-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSavePaperDraft}
                    className="rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-black text-white hover:bg-amber-700 cursor-pointer"
                  >
                    {paperDraft.editingIndex !== null
                      ? "Update Checkpoint"
                      : "Add Checkpoint to Track"}
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={moduleToAdd}
                onChange={(e) => setModuleToAdd(e.target.value)}
                className="flex-1 min-w-[200px] rounded-xl border-2 border-[#E7E2D8] bg-white px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-indigo-400"
              >
                <option value="">Select a module to append...</option>
                {availableModulesForForm.map((mod) => (
                  <option key={mod.id} value={mod.id}>
                    {mod.icon} {mod.title} ({mod.isLocalDraft ? "Local Draft" : "Published"})
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!moduleToAdd}
                onClick={handleAddModuleStep}
                className="flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-black text-indigo-700 hover:bg-indigo-100 disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Module
              </button>
            </div>
          </div>

          {/* PDF Attachments */}
          <div className="rounded-2xl border border-amber-200 bg-white p-4 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-black text-amber-900">
              <FileText className="h-3.5 w-3.5 text-amber-700" />
              Printable PDFs ({form.pdfs.length})
            </div>

            {form.pdfs.map((pdf) => (
              <div
                key={pdf.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-amber-100 bg-amber-50/40 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-black text-slate-800">
                    {pdf.title}{" "}
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800">
                      {pdf.category}
                    </span>
                  </div>
                  <div className="truncate font-mono text-[11px] text-slate-500">
                    {pdf.url}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      pdfs: form.pdfs.filter((p) => p.id !== pdf.id),
                    })
                  }
                  className="rounded-lg border border-rose-200 bg-rose-50 p-1 text-rose-600 hover:bg-rose-100 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}

            <div className="grid gap-2 sm:grid-cols-4">
              <input
                value={pdfTitle}
                onChange={(e) => setPdfTitle(e.target.value)}
                placeholder="PDF Title"
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-indigo-400"
              />
              <select
                value={pdfCategory}
                onChange={(e) =>
                  setPdfCategory(e.target.value as TrackPdfCategory)
                }
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-indigo-400"
              >
                <option value="field-guide">Field Guide</option>
                <option value="worksheet">Worksheet</option>
                <option value="answer-key">Answer Key</option>
                <option value="reference">Reference</option>
              </select>
              <input
                value={pdfUrl}
                onChange={(e) => setPdfUrl(e.target.value)}
                placeholder="/content/tracks/.../*.pdf or https://..."
                className="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono text-slate-800 outline-none focus:border-indigo-400"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={pdfDescription}
                onChange={(e) => setPdfDescription(e.target.value)}
                placeholder="Optional description (e.g., 1-page printable worksheet)"
                className="flex-1 min-w-[200px] rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-400"
              />
              <button
                type="button"
                onClick={handleAddPdf}
                className="flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-black text-amber-900 hover:bg-amber-100 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Attach PDF
              </button>
            </div>
            {pdfError && (
              <p className="text-xs font-bold text-rose-600">{pdfError}</p>
            )}
          </div>

          {formErrors.length > 0 && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 space-y-1">
              <p className="flex items-center gap-1.5 font-black">
                <AlertCircle className="h-4 w-4 text-rose-600" />
                Please fix before saving:
              </p>
              <ul className="list-disc pl-5 font-mono text-[11px]">
                {formErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setForm(null)}
              className="rounded-xl px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="tactile-btn-primary rounded-xl px-5 py-2 text-xs font-black text-white cursor-pointer"
            >
              {form.mode === "create" ? "Save New Track" : "Save Track Changes"}
            </button>
          </div>
        </form>
      )}

      {/* Existing Tracks List */}
      <div className="space-y-3">
        {resolvedTracks.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-[#E7E2D8] bg-[#FCFBF8] p-6 text-center text-xs font-bold text-slate-500">
            No Tracks currently active. Click &ldquo;Create New Track&rdquo; to bundle modules!
          </div>
        ) : (
          resolvedTracks.map((entry) => {
            const track = entry.track;
            const trackId = track.manifest.id;
            const isTrackInactive =
              (track.manifest.status ?? "active") === "inactive";
            const inactiveSet =
              inactiveModuleIds ??
              new Set(
                moduleSummaries
                  .filter((m) => m.status === "inactive")
                  .map((m) => m.id)
              );
            const activeModuleCount = getTrackActiveModuleCount(
              track,
              inactiveSet
            );
            const isHiddenBecauseEmpty =
              !isTrackInactive && activeModuleCount === 0;
            const assignedLearnerCount =
              isTrackInactive || isHiddenBecauseEmpty
                ? 0
                : profiles.filter((p) =>
                    getAssignedTracksForProfile(tracks, p).some(
                      (t) => t.manifest.id === trackId
                    )
                  ).length;

            return (
              <div
                key={trackId}
                className={`rounded-3xl border-2 p-4 space-y-3 ${
                  isTrackInactive
                    ? "border-slate-200 bg-slate-50/70 opacity-85"
                    : "border-[#E7E2D8] bg-white"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3 flex-1 min-w-[230px]">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-2xl">
                      {track.manifest.icon}
                    </div>
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h4 className="text-sm font-black text-slate-800">
                          {track.manifest.title}
                        </h4>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-mono font-bold text-slate-600">
                          {trackId}
                        </span>
                        {isTrackInactive && (
                          <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-black text-slate-700">
                            Inactive (Admin Only)
                          </span>
                        )}
                        {isHiddenBecauseEmpty && (
                          <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-black text-amber-950">
                            0 active modules — hidden from kids
                          </span>
                        )}
                        {entry.isLocalDraft ? (
                          <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-black text-amber-950">
                            Local Track
                          </span>
                        ) : entry.isLocalOverride ? (
                          <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-black text-sky-800">
                            Edited Locally
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800">
                            Published
                          </span>
                        )}
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800">
                          {track.manifest.gradeLevel}
                        </span>
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-black text-indigo-700">
                          {assignedLearnerCount}/{profiles.length} learners
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-500">
                        {track.manifest.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleTrackStatus(track)}
                      className={`flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-black cursor-pointer ${
                        isTrackInactive
                          ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                          : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                      }`}
                      title={
                        isTrackInactive
                          ? "Make Track active and visible to learners"
                          : "Retire Track to Inactive (Admin Only)"
                      }
                    >
                      {isTrackInactive ? "Activate" : "Set Inactive"}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditForm(track)}
                      className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-black text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadTrackJsonFile(track)}
                      className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-black text-slate-700 hover:bg-slate-50 cursor-pointer"
                      title="Export Track JSON"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    {entry.isLocalOverride && (
                      <button
                        type="button"
                        onClick={() =>
                          onTrackSandboxChange(revertSandboxTrackOverride(trackId))
                        }
                        className="flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-black text-amber-900 hover:bg-amber-100 cursor-pointer"
                        title="Discard local edits and revert to published Track"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Revert
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteTrack(trackId)}
                      className={`flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-black cursor-pointer ${
                        confirmDeleteId === trackId
                          ? "border-rose-500 bg-rose-600 text-white"
                          : "border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
                      }`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {confirmDeleteId === trackId
                        ? "Confirm?"
                        : entry.hasPublishedVersion
                          ? "Hide"
                          : "Delete"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onPlayTrack(track)}
                      className="tactile-btn-primary flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-black text-white cursor-pointer"
                    >
                      <Play className="h-3 w-3 fill-current" />
                      Play
                    </button>
                  </div>
                </div>

                {/* Ordered Step Chips (Modules & Paper Checkpoints) */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {getResolvedTrackSteps(track).map((step, idx) => {
                    const mod =
                      step.type === "module"
                        ? moduleMap.get(step.moduleId)
                        : undefined;
                    return (
                      <span
                        key={
                          step.type === "module"
                            ? `mod:${step.moduleId}`
                            : `cp:${step.id}`
                        }
                        className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-bold ${
                          step.type === "paper_checkpoint"
                            ? "border-amber-200 bg-amber-50/70 text-amber-950"
                            : "border-[#E7E2D8] bg-[#FCFBF8] text-slate-700"
                        }`}
                      >
                        <span className="font-black text-indigo-600">
                          {idx + 1}.
                        </span>
                        <span>
                          {step.type === "paper_checkpoint"
                            ? step.icon || "✏️"
                            : mod?.icon || "🧩"}
                        </span>
                        <span>
                          {step.type === "paper_checkpoint"
                            ? step.title
                            : mod?.title || step.moduleId}
                        </span>
                        {step.type === "paper_checkpoint" && (
                          <span className="rounded bg-amber-200/80 px-1 text-[9px] font-black text-amber-950">
                            Paper
                          </span>
                        )}
                        {mod?.isLocalDraft && (
                          <span className="rounded bg-amber-200 px-1 text-[9px] font-black text-amber-950">
                            Draft
                          </span>
                        )}
                        {mod?.status === "inactive" && (
                          <span className="rounded bg-slate-200 px-1 text-[9px] font-black text-slate-700">
                            Inactive
                          </span>
                        )}
                      </span>
                    );
                  })}
                  {track.pdfs.length > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-black text-amber-900">
                      <FileText className="h-3 w-3" />
                      {track.pdfs.length} PDF{track.pdfs.length === 1 ? "" : "s"}
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
