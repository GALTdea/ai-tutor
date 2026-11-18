"use client";

import React, { useRef, useState } from "react";
import { TutorCartridge } from "@/lib/cartridge/schema";
import {
  downloadCartridgeFile,
  installCustomCartridge,
  uninstallCustomCartridge,
} from "@/lib/cartridge/libraryStore";
import {
  buildPersonalizedCreatorPrompt,
  CARTRIDGE_BUILDER_PROMPT,
} from "@/lib/cartridge/builderPrompt";
import {
  clearCurriculumOverride,
  CurriculumOverride,
  getNextRecommendedCartridge,
  getSuggestedNextPlacement,
  groupCartridgesByChapter,
  saveCurriculumOverride,
} from "@/lib/cartridge/curriculumStore";
import { ChildProfile } from "@/lib/profile/profileStore";
import {
  BookOpen,
  Check,
  Copy,
  Download,
  Play,
  Sparkles,
  Trash2,
  Upload,
  AlertCircle,
  Compass,
  ShieldCheck,
  FolderKanban,
  ArrowRight,
  SlidersHorizontal,
} from "lucide-react";

interface ModuleLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  builtInCartridges: TutorCartridge[];
  customCartridges: TutorCartridge[];
  activeCartridgeId: string;
  activeProfile?: ChildProfile;
  curriculumOverrides: Record<string, CurriculumOverride>;
  onOverridesChange: (
    updated: Record<string, CurriculumOverride>
  ) => void;
  onSelectCartridge: (cartridge: TutorCartridge) => void;
  onCustomCartridgesChange: (updated: TutorCartridge[]) => void;
}

export function ModuleLibraryModal({
  isOpen,
  onClose,
  builtInCartridges,
  customCartridges,
  activeCartridgeId,
  activeProfile,
  curriculumOverrides,
  onOverridesChange,
  onSelectCartridge,
  onCustomCartridgesChange,
}: ModuleLibraryModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [activeTab, setActiveTab] = useState<"library" | "guide">("library");
  const [pasteMode, setPasteMode] = useState(false);
  const [rawJsonText, setRawJsonText] = useState("");
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importSuccessMsg, setImportSuccessMsg] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedPersonalPrompt, setCopiedPersonalPrompt] = useState(false);

  // Inline Chapter/Order/Skills organizer state
  const [editingCartridgeId, setEditingCartridgeId] = useState<string | null>(
    null
  );
  const [editChapter, setEditChapter] = useState("");
  const [editOrder, setEditOrder] = useState("1");
  const [editSkills, setEditSkills] = useState("");

  if (!isOpen) return null;

  const chapterGroups = groupCartridgesByChapter(
    builtInCartridges,
    customCartridges,
    curriculumOverrides,
    activeProfile
  );
  const nextRecommendation = getNextRecommendedCartridge(
    builtInCartridges,
    customCartridges,
    curriculumOverrides,
    activeProfile
  );
  const suggestedPlacement = getSuggestedNextPlacement(
    builtInCartridges,
    customCartridges,
    curriculumOverrides
  );

  const handleInstallRaw = (rawText: string) => {
    setImportErrors([]);
    setImportSuccessMsg(null);
    const result = installCustomCartridge(rawText);
    if (!result.success) {
      setImportErrors(result.errors);
      return;
    }

    onCustomCartridgesChange(result.customCartridges);
    setRawJsonText("");
    setPasteMode(false);
    setImportSuccessMsg(
      result.renamedFromId
        ? `Installed "${result.cartridge.manifest.title}" (saved as "${result.cartridge.manifest.id}" to protect built-in "${result.renamedFromId}").`
        : `Installed "${result.cartridge.manifest.title}"!`
    );
    onSelectCartridge(result.cartridge);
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

  const handleInstallSamplePizza = async () => {
    setImportErrors([]);
    setImportSuccessMsg(null);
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

  const handleCopyPersonalizedPrompt = async () => {
    if (!activeProfile) return;
    try {
      const prompt = buildPersonalizedCreatorPrompt(
        activeProfile,
        suggestedPlacement.chapter,
        suggestedPlacement.order
      );
      await navigator.clipboard.writeText(prompt);
      setCopiedPersonalPrompt(true);
      setTimeout(() => setCopiedPersonalPrompt(false), 2500);
    } catch {
      setCopiedPersonalPrompt(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-[28px] bg-white tactile-card">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b-2 border-[#E7E2D8] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-800">
                Module Library &amp; Creator Kit
              </h2>
              <p className="text-xs font-semibold text-slate-400">
                Install, export, or design pure-JSON <code>.tutor.json</code> teaching modules
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl px-2.5 py-1 text-lg font-bold text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            aria-label="Close library"
          >
            ✕
          </button>
        </div>

        {/* Tab Bar */}
        <div className="flex items-center gap-2 border-b border-[#E7E2D8] bg-[#FCFBF8] px-6 py-2.5">
          <button
            type="button"
            onClick={() => setActiveTab("library")}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-black transition-colors cursor-pointer ${
              activeTab === "library"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Installed Modules ({builtInCartridges.length + customCartridges.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("guide")}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-black transition-colors cursor-pointer ${
              activeTab === "guide"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            How to Create a Module
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {activeTab === "guide" ? (
            <CreatorCheatSheet
              copiedPrompt={copiedPrompt}
              onCopyPrompt={handleCopyPrompt}
              onGoToImport={() => setActiveTab("library")}
            />
          ) : (
            <>
              {/* Creator Kit Banner */}
              <div className="rounded-2xl border-2 border-indigo-200 bg-indigo-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1 max-w-lg">
                    <h3 className="flex items-center gap-1.5 text-sm font-black text-indigo-950">
                      <Sparkles className="h-4 w-4 text-indigo-600" />
                      Create or Customize a Module with External AI
                    </h3>
                    <p className="text-xs font-semibold text-indigo-800/80 leading-relaxed">
                      1. Copy our Builder Prompt (with built-in math guardrails) &rarr;
                      2. Paste into Gemini, Claude, or ChatGPT &rarr;
                      3. Import the <code>.tutor.json</code> file below!
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {activeProfile && (
                      <button
                        type="button"
                        onClick={handleCopyPersonalizedPrompt}
                        className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-black text-white shadow-sm hover:bg-indigo-700 cursor-pointer"
                      >
                        {copiedPersonalPrompt ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Copied for {activeProfile.name}!
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-3.5 w-3.5" />
                            Copy Prompt for {activeProfile.name}
                          </>
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleCopyPrompt}
                      className="flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs font-black text-indigo-700 hover:bg-indigo-50 cursor-pointer"
                    >
                      {copiedPrompt ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Generic Prompt Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Generic Builder Prompt
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Import Cartridge Box */}
              <div className="rounded-2xl border-2 border-dashed border-[#D9D2C3] bg-[#FCFBF8] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-black text-slate-800">
                      Install a <code>.tutor.json</code> Cartridge
                    </h3>
                    <p className="text-xs font-semibold text-slate-400">
                      Automatically validates schema &amp; puzzle math before saving locally.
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
                      className="tactile-btn-amber flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black text-amber-950 cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Import .tutor.json
                    </button>
                    <button
                      type="button"
                      onClick={() => setPasteMode((p) => !p)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      {pasteMode ? "Hide Paste Box" : "Paste JSON"}
                    </button>
                    <button
                      type="button"
                      onClick={handleInstallSamplePizza}
                      className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-black text-amber-900 hover:bg-amber-100 cursor-pointer"
                    >
                      🍕 Try Sample: Pizza Party
                    </button>
                  </div>
                </div>

                {pasteMode && (
                  <div className="space-y-2 pt-1">
                    <textarea
                      value={rawJsonText}
                      onChange={(e) => setRawJsonText(e.target.value)}
                      rows={6}
                      placeholder='Paste your .tutor.json contents here (starting with { "schemaVersion": "2.0", ... })'
                      className="w-full rounded-xl border-2 border-[#E7E2D8] bg-white p-3 text-xs font-mono text-slate-800 outline-none focus:border-indigo-400"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={!rawJsonText.trim()}
                        onClick={() => handleInstallRaw(rawJsonText)}
                        className="tactile-btn-primary rounded-xl px-4 py-2 text-xs font-black text-white disabled:opacity-40 cursor-pointer"
                      >
                        Validate &amp; Install
                      </button>
                    </div>
                  </div>
                )}

                {importErrors.length > 0 && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 space-y-1">
                    <p className="flex items-center gap-1.5 font-black">
                      <AlertCircle className="h-4 w-4 text-rose-600" />
                      Could not install cartridge — validation check failed:
                    </p>
                    <ul className="list-disc pl-5 font-mono text-[11px] space-y-0.5 max-h-28 overflow-y-auto">
                      {importErrors.slice(0, 8).map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                      {importErrors.length > 8 && (
                        <li>...and {importErrors.length - 8} more issue(s).</li>
                      )}
                    </ul>
                  </div>
                )}

                {importSuccessMsg && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
                    ✅ {importSuccessMsg}
                  </div>
                )}
              </div>

              {/* Up Next Recommendation Banner */}
              {nextRecommendation && activeProfile && (
                <div
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 p-4 ${
                    nextRecommendation.reason === "review"
                      ? "border-rose-200 bg-rose-50/70"
                      : "border-emerald-200 bg-emerald-50/70"
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                      {nextRecommendation.reason === "review"
                        ? `🎯 Recommended Review for ${activeProfile.name}`
                        : `▶ Up Next in ${activeProfile.name}'s Curriculum`}
                    </div>
                    <div className="text-sm font-black text-slate-800">
                      {nextRecommendation.item.cartridge.manifest.icon}{" "}
                      {nextRecommendation.item.cartridge.manifest.title}
                      <span className="ml-2 text-xs font-bold text-slate-500">
                        ({nextRecommendation.item.chapter} &bull; #
                        {nextRecommendation.item.order})
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCartridge(nextRecommendation.item.cartridge);
                      onClose();
                    }}
                    className="tactile-btn-primary flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black text-white cursor-pointer"
                  >
                    Start Lesson
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {/* Chapter-Grouped Curriculum Map */}
              <div className="space-y-5">
                <h3 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-400">
                  <FolderKanban className="h-3.5 w-3.5" />
                  Curriculum Chapters ({builtInCartridges.length + customCartridges.length} modules)
                </h3>

                {chapterGroups.map((group) => {
                  const pct =
                    group.totalCount > 0
                      ? Math.round((group.masteredCount / group.totalCount) * 100)
                      : 0;
                  return (
                    <div key={group.chapter} className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                        <h4 className="text-sm font-black text-slate-800">
                          {group.chapter}
                        </h4>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-500">
                            {group.masteredCount} / {group.totalCount} mastered
                          </span>
                          <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-200">
                            <div
                              className="h-full rounded-full bg-emerald-500 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="grid gap-3">
                        {group.items.map(
                          ({
                            cartridge,
                            isCustom,
                            chapter,
                            order,
                            skills,
                            badge,
                          }) => {
                            const isActive =
                              cartridge.manifest.id === activeCartridgeId;
                            const isEditing =
                              editingCartridgeId === cartridge.manifest.id;
                            const hasOverride = Boolean(
                              curriculumOverrides[cartridge.manifest.id]
                            );

                            return (
                              <div
                                key={cartridge.manifest.id}
                                className={`rounded-2xl border-2 p-4 transition-colors space-y-3 ${
                                  isActive
                                    ? "border-indigo-400 bg-indigo-50/40"
                                    : "border-[#E7E2D8] bg-white"
                                }`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                  <div className="flex items-start gap-3 min-w-[220px] flex-1">
                                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-2xl">
                                      {cartridge.manifest.icon}
                                    </div>
                                    <div className="space-y-1">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="rounded-lg bg-slate-100 px-1.5 py-0.5 text-[10px] font-black text-slate-600">
                                          #{order}
                                        </span>
                                        <h4 className="text-sm font-black text-slate-800">
                                          {cartridge.manifest.title}
                                        </h4>
                                        <span
                                          className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                                            isCustom
                                              ? "bg-emerald-100 text-emerald-800"
                                              : "bg-slate-100 text-slate-600"
                                          }`}
                                        >
                                          {isCustom ? "Installed" : "Built-in"}
                                        </span>
                                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800">
                                          {cartridge.manifest.gradeLevel}
                                        </span>
                                        {badge === "mastered" && (
                                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800">
                                            ✅ Mastered
                                          </span>
                                        )}
                                        {badge === "review" && (
                                          <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-black text-rose-700">
                                            🎯 Practice Needed
                                          </span>
                                        )}
                                        {badge === "in_progress" && (
                                          <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-black text-sky-800">
                                            ⏳ In Progress
                                          </span>
                                        )}
                                      </div>
                                      <p className="text-xs font-semibold text-slate-500">
                                        {cartridge.manifest.description}
                                      </p>
                                      {skills.length > 0 && (
                                        <div className="flex flex-wrap gap-1 pt-0.5">
                                          {skills.map((skill) => (
                                            <span
                                              key={skill}
                                              className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500"
                                            >
                                              {skill}
                                            </span>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (isEditing) {
                                          setEditingCartridgeId(null);
                                        } else {
                                          setEditingCartridgeId(
                                            cartridge.manifest.id
                                          );
                                          setEditChapter(chapter);
                                          setEditOrder(String(order));
                                          setEditSkills(skills.join(", "));
                                        }
                                      }}
                                      title="Edit chapter, lesson order, or skill tags"
                                      className={`flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-black cursor-pointer ${
                                        isEditing
                                          ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                      }`}
                                    >
                                      <SlidersHorizontal className="h-3.5 w-3.5" />
                                      Organize
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        downloadCartridgeFile(cartridge)
                                      }
                                      title="Export .tutor.json to remix externally"
                                      className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-black text-slate-600 hover:bg-slate-50 cursor-pointer"
                                    >
                                      <Download className="h-3.5 w-3.5" />
                                      Export
                                    </button>

                                    {isCustom && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const updated =
                                            uninstallCustomCartridge(
                                              cartridge.manifest.id
                                            );
                                          onCustomCartridgesChange(updated);
                                        }}
                                        title="Remove installed module"
                                        className="flex items-center justify-center rounded-xl border border-rose-200 bg-rose-50 p-2 text-rose-600 hover:bg-rose-100 cursor-pointer"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    )}

                                    <button
                                      type="button"
                                      onClick={() => {
                                        onSelectCartridge(cartridge);
                                        onClose();
                                      }}
                                      className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black cursor-pointer ${
                                        isActive
                                          ? "bg-indigo-600 text-white"
                                          : "tactile-btn-primary text-white"
                                      }`}
                                    >
                                      <Play className="h-3.5 w-3.5" />
                                      {isActive ? "Playing" : "Launch"}
                                    </button>
                                  </div>
                                </div>

                                {isEditing && (
                                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 space-y-2.5">
                                    <div className="grid gap-2.5 sm:grid-cols-4">
                                      <div className="sm:col-span-2">
                                        <label className="mb-1 block text-[10px] font-black uppercase text-slate-500">
                                          Chapter
                                        </label>
                                        <input
                                          value={editChapter}
                                          onChange={(e) =>
                                            setEditChapter(e.target.value)
                                          }
                                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-indigo-400"
                                        />
                                      </div>
                                      <div>
                                        <label className="mb-1 block text-[10px] font-black uppercase text-slate-500">
                                          Lesson Order #
                                        </label>
                                        <input
                                          type="number"
                                          min={1}
                                          value={editOrder}
                                          onChange={(e) =>
                                            setEditOrder(e.target.value)
                                          }
                                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-indigo-400"
                                        />
                                      </div>
                                      <div>
                                        <label className="mb-1 block text-[10px] font-black uppercase text-slate-500">
                                          Skills (comma-sep)
                                        </label>
                                        <input
                                          value={editSkills}
                                          onChange={(e) =>
                                            setEditSkills(e.target.value)
                                          }
                                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-indigo-400"
                                        />
                                      </div>
                                    </div>
                                    <div className="flex items-center justify-end gap-2">
                                      {hasOverride && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            onOverridesChange(
                                              clearCurriculumOverride(
                                                cartridge.manifest.id
                                              )
                                            );
                                            setEditingCartridgeId(null);
                                          }}
                                          className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                                        >
                                          Reset Default
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => {
                                          onOverridesChange(
                                            saveCurriculumOverride({
                                              cartridgeId:
                                                cartridge.manifest.id,
                                              chapter: editChapter,
                                              order: Number(editOrder) || 1,
                                              skills: editSkills
                                                .split(",")
                                                .map((s) => s.trim())
                                                .filter(Boolean),
                                            })
                                          );
                                          setEditingCartridgeId(null);
                                        }}
                                        className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-black text-white hover:bg-indigo-700 cursor-pointer"
                                      >
                                        Save Order
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          }
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function CreatorCheatSheet({
  copiedPrompt,
  onCopyPrompt,
  onGoToImport,
}: {
  copiedPrompt: boolean;
  onCopyPrompt: () => void;
  onGoToImport: () => void;
}) {
  return (
    <div className="space-y-5">
      {/* Step-by-Step Banner */}
      <div className="rounded-2xl border-2 border-indigo-200 bg-indigo-50/70 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1 max-w-lg">
          <h3 className="text-sm font-black text-indigo-950">
            3-Step Module Authoring Workflow
          </h3>
          <p className="text-xs font-semibold text-indigo-800/85 leading-relaxed">
            Copy our Builder Prompt, tell Gemini/Claude/ChatGPT the grade, theme, and fraction goal you want, then paste or upload the JSON in the Installed Modules tab.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCopyPrompt}
            className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-black text-white shadow-sm hover:bg-indigo-700 cursor-pointer"
          >
            {copiedPrompt ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy AI Builder Prompt
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onGoToImport}
            className="rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs font-black text-indigo-700 hover:bg-indigo-50 cursor-pointer"
          >
            Go to Import &rarr;
          </button>
        </div>
      </div>

      {/* 3 Visual Game Boards */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
          1. The 3 Visual Game Boards (Primitives)
        </h3>
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-2xl border-2 border-[#E7E2D8] bg-[#FCFBF8] p-3.5 space-y-1.5">
            <div className="text-xs font-black text-amber-800">
              🍊 RADIAL_SORTING_TABLE
            </div>
            <p className="text-[11px] font-semibold text-slate-600 leading-relaxed">
              Circular slices (1/2, 1/3, 1/4, 1/6, 1/8) dragged onto 1–4 plates. Reskins to citrus, pizza, or pie.
            </p>
            <div className="text-[10px] font-mono text-slate-400 pt-1">
              Goals: EXACT_CONTAINER_COUNTS, EQUAL_CONTAINER_SUMS, TARGET_CONTAINER_SUM
            </div>
          </div>

          <div className="rounded-2xl border-2 border-[#E7E2D8] bg-[#FCFBF8] p-3.5 space-y-1.5">
            <div className="text-xs font-black text-indigo-800">
              🥋 FRACTION_BAR_SLICER
            </div>
            <p className="text-[11px] font-semibold text-slate-600 leading-relaxed">
              Two horizontal bars or liquid bowls with alignment lasers that students slice to match denominators.
            </p>
            <div className="text-[10px] font-mono text-slate-400 pt-1">
              Goals: CONCEPTUAL_CHECK_ONLY, BARS_ALIGNED
            </div>
          </div>

          <div className="rounded-2xl border-2 border-[#E7E2D8] bg-[#FCFBF8] p-3.5 space-y-1.5">
            <div className="text-xs font-black text-violet-800">
              🤖 BOSS_ERROR_WHITEBOARD
            </div>
            <p className="text-[11px] font-semibold text-slate-600 leading-relaxed">
              A character whiteboard showing a classic fraction glitch (like 1/3 + 1/6 = 2/9) for the student to debug and teach back.
            </p>
            <div className="text-[10px] font-mono text-slate-400 pt-1">
              Goal: ERROR_WHITEBOARD_FIXED
            </div>
          </div>
        </div>
      </div>

      {/* Director's Playbook Buckets + Built-in Safety Checks */}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl border-2 border-[#E7E2D8] bg-white p-4 space-y-2">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">
            2. Director&apos;s Playbook (Per Stage)
          </h4>
          <ul className="space-y-1.5 text-xs font-semibold text-slate-600">
            <li>• <strong>Hook &amp; Analogy:</strong> Physical metaphor for the puzzle.</li>
            <li>• <strong>Tone &amp; Pacing:</strong> How Coach Mia paces this stage.</li>
            <li>• <strong>Never Do List:</strong> Banned jargon or spoilers.</li>
            <li>• <strong>Mastery Vibe:</strong> What true understanding sounds like when she explains why.</li>
            <li>• <strong>Trap Cards:</strong> Plain-English mistakes + Socratic moves.</li>
          </ul>
        </div>

        <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/50 p-4 space-y-2">
          <h4 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-900">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            3. Automatic Import Safety Checks
          </h4>
          <ul className="space-y-1.5 text-xs font-semibold text-emerald-900/80">
            <li>• <strong>Equal Split Check:</strong> Verifies <code>initialPieces</code> can actually divide evenly across plates.</li>
            <li>• <strong>Target Reachability:</strong> Ensures recipe sums are mathematically possible.</li>
            <li>• <strong>Bar Subdivision Check:</strong> Confirms both bars can slice into <code>targetCommonDenominator</code>.</li>
            <li>• <strong>Scaffold Safety:</strong> Blocks mismatched denominator animations on import.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
