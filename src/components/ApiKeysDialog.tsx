"use client";

import React, { useEffect, useState } from "react";
import { KeyRound } from "lucide-react";

interface ApiKeysDialogProps {
  isOpen: boolean;
  onClose: () => void;
  openaiKey: string;
  geminiKey: string;
  onSave: (nextOpenaiKey: string, nextGeminiKey: string) => void;
}

export function ApiKeysDialog({
  isOpen,
  onClose,
  openaiKey,
  geminiKey,
  onSave,
}: ApiKeysDialogProps) {
  const [draftOpenaiKey, setDraftOpenaiKey] = useState(openaiKey);
  const [draftGeminiKey, setDraftGeminiKey] = useState(geminiKey);

  useEffect(() => {
    if (isOpen) {
      setDraftOpenaiKey(openaiKey);
      setDraftGeminiKey(geminiKey);
    }
  }, [isOpen, openaiKey, geminiKey]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSave(draftOpenaiKey.trim(), draftGeminiKey.trim());
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-[28px] bg-white p-6 tactile-card space-y-4">
        <div className="flex items-center justify-between border-b-2 border-[#E7E2D8] pb-3">
          <h3 className="flex items-center gap-2 text-lg font-black text-slate-800">
            <KeyRound className="h-5 w-5 text-amber-500" />
            API Keys
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 text-lg font-bold cursor-pointer"
            aria-label="Close API Keys dialog"
          >
            ✕
          </button>
        </div>

        <p className="text-xs font-semibold text-slate-500 leading-relaxed">
          Add your OpenAI or Gemini key to hear{" "}
          <strong>real human-like voices</strong> and unlock full{" "}
          <strong>Director&apos;s Playbook AI</strong> coaching! Keys are
          saved locally in your browser.
        </p>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-black uppercase tracking-wider text-slate-600">
              OpenAI Key (Expressive Voice TTS + GPT-4o-mini)
            </label>
            <input
              type="password"
              value={draftOpenaiKey}
              onChange={(e) => setDraftOpenaiKey(e.target.value)}
              placeholder="sk-..."
              className="w-full rounded-xl border-2 border-[#E7E2D8] px-3 py-2 text-sm font-mono text-slate-800 outline-none focus:border-indigo-400"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-black uppercase tracking-wider text-slate-600">
              Gemini Key (Gemini 3.8 Flash + Native Aoede Voice)
            </label>
            <input
              type="password"
              value={draftGeminiKey}
              onChange={(e) => setDraftGeminiKey(e.target.value)}
              placeholder="AQ.Ab8... or AIzaSy..."
              className="w-full rounded-xl border-2 border-[#E7E2D8] px-3 py-2 text-sm font-mono text-slate-800 outline-none focus:border-indigo-400"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="tactile-btn-primary rounded-xl px-5 py-2 text-xs font-black text-white cursor-pointer"
          >
            Save Keys
          </button>
        </div>
      </div>
    </div>
  );
}
