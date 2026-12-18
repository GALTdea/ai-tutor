"use client";

import React, { useRef, useState } from "react";
import { TutorCartridge } from "@/lib/cartridge/schema";
import {
  downloadCartridgeFile,
  installCustomCartridge,
  uninstallCustomCartridge,
} from "@/lib/cartridge/libraryStore";
import { CARTRIDGE_BUILDER_PROMPT } from "@/lib/cartridge/builderPrompt";
import {
  clearCurriculumOverride,
  CurriculumOverride,
  saveCurriculumOverride,
} from "@/lib/cartridge/curriculumStore";
import {
  ResolvedModuleSummary,
  trackCatalogRepository,
} from "@/lib/cartridge/trackRepository";
import { TrackSpec } from "@/lib/cartridge/trackSchema";
import {
  addModuleToTrackSpec,
  getTrackMembershipsForModules,
  TrackSandboxState,
  upsertSandboxTrack,
} from "@/lib/cartridge/trackSandboxStore";
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Layers,
  Play,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";

interface AdminModulesTabProps {
  tracks: TrackSpec[];
  moduleSummaries: ResolvedModuleSummary[];
  activeCartridgeId: string;
  curriculumOverrides: Record<string, CurriculumOverride>;
  onOverridesChange: (updated: Record<string, CurriculumOverride>) => void;
  onCustomCartridgesChange: (updated: TutorCartridge[]) => void;
  onTrackSandboxChange: (nextSandbox: TrackSandboxState) => void;
  onCreateTrackWithModule: (moduleId: string) => void;
  onLaunchModule: (moduleId: string) => void;
}

export function AdminModulesTab({
  tracks,
  moduleSummaries,
  activeCartridgeId,
  curriculumOverrides,
  onOverridesChange,
  onCustomCartridgesChange,
  onTrackSandboxChange,
  onCreateTrackWithModule,
  onLaunchModule,
}: AdminModulesTabProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [filter, setFilter] = useState<
    "all" | "active" | "inactive" | "standalone" | "drafts"
  >("all");
  const [pasteMode, setPasteMode] = useState(false);
  const [rawJsonText, setRawJsonText] = useState("");
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const [selectedTrackByModule, setSelectedTrackByModule] = useState<
    Record<string, string>
  >({});

  // Metadata override editor
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editChapter, setEditChapter] = useState("");
  const [editOrder, setEditOrder] = useState("1");
  const [editSkills, setEditSkills] = useState("");

  const memberships = getTrackMembershipsForModules(tracks);
  const activeCount = moduleSummaries.filter((m) => m.status !== "inactive").length;
  const inactiveCount = moduleSummaries.filter((m) => m.status === "inactive").length;
  const standaloneCount = moduleSummaries.filter(
    (m) => (memberships[m.id]?.length ?? 0) === 0
  ).length;
  const draftCount = moduleSummaries.filter((m) => m.isLocalDraft).length;

  const filteredModules = moduleSummaries.filter((m) => {
    if (filter === "active") return m.status !== "inactive";
    if (filter === "inactive") return m.status === "inactive";
    if (filter === "standalone") return (memberships[m.id]?.length ?? 0) === 0;
    if (filter === "drafts") return m.isLocalDraft;
    return true;
  });

  const handleInstallRaw = (rawText: string) => {
    setImportErrors([]);
    setStatusMessage(null);
    const result = installCustomCartridge(rawText);
    if (!result.success) {
      setImportErrors(result.errors);
      return;
    }
    onCustomCartridgesChange(result.customCartridges);
    setRawJsonText("");
    setPasteMode(false);
    setStatusMessage(
      `Imported "${result.cartridge.manifest.title}" into Local Draft Sandbox! You can add it to any Track below or launch it standalone.`
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      handleInstallRaw(text);
    } catch {
      setImportErrors(["Could not read the selected file."]);
    } finally {
      e.target.value = "";
    }
  };

  const handleAttachToTrack = (moduleId: string, availableTracks: TrackSpec[]) => {
    const chosenId =
      selectedTrackByModule[moduleId] || availableTracks[0]?.manifest.id;
    if (!chosenId) return;
    const targetTrack = tracks.find((t) => t.manifest.id === chosenId);
    if (!targetTrack) return;

    const updatedTrack = addModuleToTrackSpec(targetTrack, moduleId);
    const res = upsertSandboxTrack(updatedTrack);
    if (res.success) {
      onTrackSandboxChange(res.sandbox);
      setStatusMessage(
        `Added "${moduleId}" to Track "${targetTrack.manifest.title}".`
      );
    }
  };

  const handleExportModule = async (mod: ResolvedModuleSummary) => {
    const cartridge =
      mod.cartridge ?? (await trackCatalogRepository.getModule(mod.id));
    if (cartridge) {
      downloadCartridgeFile(cartridge);
    } else {
      setImportErrors([`Could not load "${mod.title}" for export.`]);
    }
  };

  const handleInstallSamplePizza = async () => {
    setImportErrors([]);
    setStatusMessage(null);
    try {
      const res = await fetch("/samples/pizza-party.tutor.json");
      if (!res.ok) {
        setImportErrors(["Could not load the sample Pizza Party cartridge."]);
        return;
      }
      const text = await res.text();
      handleInstallRaw(text);
    } catch {
      setImportErrors(["Failed to fetch sample cartridge."]);
    }
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(CARTRIDGE_BUILDER_PROMPT);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2500);
    } catch {
      setCopiedPrompt(false);
    }
  };

  const handleToggleModuleStatus = (mod: ResolvedModuleSummary) => {
    const ov = curriculumOverrides[mod.id];
    const nextStatus = mod.status === "inactive" ? "active" : "inactive";
    const next = saveCurriculumOverride({
      cartridgeId: mod.id,
      chapter: ov?.chapter || mod.chapter,
      order: ov?.order ?? mod.order,
      skills: ov?.skills || mod.skills,
      status: nextStatus,
    });
    onOverridesChange(next);
    setStatusMessage(
      nextStatus === "inactive"
        ? `Marked "${mod.title}" as Inactive (Admin Only) and removed it from learner profiles. Export catalog.json on the Tracks tab to persist to repo.`
        : `Activated "${mod.title}".`
    );
  };

  return (
    <div className="space-y-5">
      {/* Import .tutor.json Draft Box */}
      <div className="rounded-2xl border-2 border-dashed border-[#D9D2C3] bg-[#FCFBF8] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-1.5 text-sm font-black text-slate-800">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              Import <code>.tutor.json</code> Module Draft
            </h3>
            <p className="text-xs font-semibold text-slate-500">
              Imported modules land in your Local Draft Sandbox as{" "}
              <strong>Standalone</strong> until you attach them to a Track below.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.tutor.json,application/json"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="tactile-btn-amber flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black text-amber-950 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              Import .tutor.json
            </button>
            <button
              type="button"
              onClick={() => setPasteMode((p) => !p)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-black text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              {pasteMode ? "Hide Paste Box" : "Paste JSON"}
            </button>
            <button
              type="button"
              onClick={handleInstallSamplePizza}
              className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-black text-amber-900 hover:bg-amber-100 cursor-pointer"
            >
              🍕 Draft Test: Pizza Party
            </button>
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="flex items-center gap-1 rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs font-black text-indigo-700 hover:bg-indigo-50 cursor-pointer"
            >
              {copiedPrompt ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Prompt Copied!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Builder Prompt
                </>
              )}
            </button>
          </div>
        </div>

        {pasteMode && (
          <div className="space-y-2 pt-1">
            <textarea
              value={rawJsonText}
              onChange={(e) => setRawJsonText(e.target.value)}
              rows={5}
              placeholder='Paste .tutor.json contents here (starting with { "schemaVersion": "2.0", ... })'
              className="w-full rounded-xl border-2 border-[#E7E2D8] bg-white p-3 text-xs font-mono text-slate-800 outline-none focus:border-indigo-400"
            />
            <div className="flex justify-end">
              <button
                type="button"
                disabled={!rawJsonText.trim()}
                onClick={() => handleInstallRaw(rawJsonText)}
                className="tactile-btn-primary rounded-xl px-4 py-2 text-xs font-black text-white disabled:opacity-40 cursor-pointer"
              >
                Validate &amp; Save Draft
              </button>
            </div>
          </div>
        )}

        {importErrors.length > 0 && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 space-y-1">
            <p className="flex items-center gap-1.5 font-black">
              <AlertCircle className="h-4 w-4 text-rose-600" />
              Validation failed:
            </p>
            <ul className="list-disc pl-5 font-mono text-[11px] max-h-24 overflow-y-auto">
              {importErrors.slice(0, 6).map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {statusMessage && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
            ✅ {statusMessage}
          </div>
        )}
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "all", label: `All Modules (${moduleSummaries.length})` },
              { id: "active", label: `Active (${activeCount})` },
              { id: "inactive", label: `Inactive (${inactiveCount})` },
              { id: "standalone", label: `Standalone (${standaloneCount})` },
              { id: "drafts", label: `Local Drafts (${draftCount})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-black transition-colors cursor-pointer ${
                filter === item.id
                  ? "bg-indigo-600 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Module List */}
      {filteredModules.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-[#E7E2D8] bg-[#FCFBF8] p-6 text-center text-xs font-bold text-slate-500">
          No modules match this filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredModules.map((mod) => {
            const ov = curriculumOverrides[mod.id];
            const chapter = ov?.chapter || mod.chapter || "General Lessons";
            const order = ov?.order ?? mod.order ?? 99;
            const skills = ov?.skills || mod.skills || [];
            const memberTracks = memberships[mod.id] || [];
            const availableTracks = tracks.filter(
              (t) => !t.moduleIds.includes(mod.id)
            );
            const isEditing = editingId === mod.id;
            const isActive = mod.id === activeCartridgeId;
            const isInactive = mod.status === "inactive";

            return (
              <div
                key={mod.id}
                className={`rounded-2xl border-2 p-4 space-y-3 ${
                  isActive
                    ? "border-indigo-400 bg-indigo-50/35"
                    : isInactive
                      ? "border-slate-200 bg-slate-50/70 opacity-85"
                      : "border-[#E7E2D8] bg-white"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3 flex-1 min-w-[230px]">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-2xl">
                      {mod.icon}
                    </div>
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-lg bg-slate-100 px-1.5 py-0.5 text-[10px] font-black text-slate-600">
                          #{order}
                        </span>
                        <h4 className="text-sm font-black text-slate-800">
                          {mod.title}
                        </h4>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-mono font-bold text-slate-500">
                          {mod.id}
                        </span>
                        {isInactive && (
                          <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-black text-slate-700">
                            Inactive (Admin Only)
                          </span>
                        )}
                        {mod.isLocalDraft ? (
                          <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-black text-amber-950">
                            {mod.hasPublishedVersion
                              ? "Local Draft (Playtest Override)"
                              : "Local Draft"}
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800">
                            Published
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-slate-500">
                        {chapter} &bull; {mod.gradeLevel} &bull; {mod.description}
                      </p>

                      {/* Track Membership Row */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                          Tracks:
                        </span>
                        {memberTracks.length === 0 ? (
                          <span className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-black text-amber-900">
                            Standalone (Not in any Track)
                          </span>
                        ) : (
                          memberTracks.map((t) => {
                            const stepNum = t.moduleIds.indexOf(mod.id) + 1;
                            return (
                              <span
                                key={t.manifest.id}
                                className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-black text-indigo-800"
                              >
                                <Layers className="h-2.5 w-2.5" />
                                {t.manifest.icon} {t.manifest.title} · Step{" "}
                                {stepNum}
                              </span>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Module Actions */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleModuleStatus(mod)}
                      className={`flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-black cursor-pointer ${
                        isInactive
                          ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                          : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                      }`}
                      title={
                        isInactive
                          ? "Make module active and visible to learners"
                          : "Retire module to Inactive (Admin Only)"
                      }
                    >
                      {isInactive ? "Activate" : "Set Inactive"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (isEditing) {
                          setEditingId(null);
                        } else {
                          setEditingId(mod.id);
                          setEditChapter(chapter);
                          setEditOrder(String(order));
                          setEditSkills(skills.join(", "));
                        }
                      }}
                      className={`flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-black cursor-pointer ${
                        isEditing
                          ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      Metadata
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExportModule(mod)}
                      className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-black text-slate-600 hover:bg-slate-50 cursor-pointer"
                      title="Download .tutor.json"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    {mod.isLocalDraft && (
                      <button
                        type="button"
                        onClick={() =>
                          onCustomCartridgesChange(
                            uninstallCustomCartridge(mod.id)
                          )
                        }
                        className="flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-black text-rose-700 hover:bg-rose-100 cursor-pointer"
                        title={
                          mod.hasPublishedVersion
                            ? "Discard local draft & revert to published"
                            : "Delete local draft"
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {mod.hasPublishedVersion && <span>Discard Draft</span>}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onLaunchModule(mod.id)}
                      className="tactile-btn-primary flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-black text-white cursor-pointer"
                    >
                      <Play className="h-3 w-3 fill-current" />
                      Launch
                    </button>
                  </div>
                </div>

                {/* Quick Attach to Track Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E7E2D8] bg-[#FCFBF8] px-3 py-2">
                  <div className="flex flex-wrap items-center gap-2 flex-1">
                    {availableTracks.length > 0 ? (
                      <>
                        <select
                          value={
                            selectedTrackByModule[mod.id] ||
                            availableTracks[0].manifest.id
                          }
                          onChange={(e) =>
                            setSelectedTrackByModule((prev) => ({
                              ...prev,
                              [mod.id]: e.target.value,
                            }))
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 outline-none focus:border-indigo-400"
                        >
                          {availableTracks.map((t) => (
                            <option key={t.manifest.id} value={t.manifest.id}>
                              {t.manifest.icon} {t.manifest.title}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            handleAttachToTrack(mod.id, availableTracks)
                          }
                          className="flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-black text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                          Add to Track
                        </button>
                      </>
                    ) : (
                      <span className="text-[11px] font-bold text-emerald-700">
                        Included in all existing Tracks
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onCreateTrackWithModule(mod.id)}
                    className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-black text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Plus className="h-3 w-3 text-indigo-600" />
                    New Track from Module
                  </button>
                </div>

                {/* Metadata Override Form */}
                {isEditing && (
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 space-y-2.5">
                    <div className="grid gap-2.5 sm:grid-cols-4">
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-[10px] font-black uppercase text-slate-500">
                          Chapter
                        </label>
                        <input
                          value={editChapter}
                          onChange={(e) => setEditChapter(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-indigo-400"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[10px] font-black uppercase text-slate-500">
                          Order #
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={editOrder}
                          onChange={(e) => setEditOrder(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-indigo-400"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[10px] font-black uppercase text-slate-500">
                          Skills (comma-sep)
                        </label>
                        <input
                          value={editSkills}
                          onChange={(e) => setEditSkills(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-indigo-400"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      {ov && (
                        <button
                          type="button"
                          onClick={() => {
                            onOverridesChange(clearCurriculumOverride(mod.id));
                            setEditingId(null);
                          }}
                          className="rounded-lg px-2.5 py-1 text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                          Reset Default
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const next = saveCurriculumOverride({
                            cartridgeId: mod.id,
                            chapter: editChapter.trim() || mod.chapter,
                            order: Math.max(1, Number(editOrder) || 1),
                            skills: editSkills
                              .split(",")
                              .map((s) => s.trim())
                              .filter(Boolean),
                            status: ov?.status ?? mod.status,
                          });
                          onOverridesChange(next);
                          setEditingId(null);
                        }}
                        className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-black text-white hover:bg-indigo-700 cursor-pointer"
                      >
                        Save Metadata
                      </button>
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
