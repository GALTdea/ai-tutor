"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useAppWorkspace } from "@/providers/AppWorkspaceProvider";
import {
  Activity,
  BookOpen,
  Compass,
  KeyRound,
  RotateCcw,
  Settings,
  Shield,
  Sparkles,
} from "lucide-react";

interface AdminMenuPopoverProps {
  onBeforeNavigate?: () => void;
  onRestartModule?: () => void;
}

export function AdminMenuPopover({
  onBeforeNavigate,
  onRestartModule,
}: AdminMenuPopoverProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { isAdminMode, toggleAdminMode, sessionLogs, openKeyModal } =
    useAppWorkspace();

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        title="Parent & Admin Tools"
        aria-label="Parent and Admin Menu"
        className={`flex h-9 w-9 items-center justify-center rounded-xl border cursor-pointer transition-colors ${
          isAdminMode || isOpen
            ? "bg-indigo-50 text-indigo-700 border-indigo-300"
            : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800"
        }`}
      >
        <Settings className="h-4 w-4" />
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-30"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 top-11 z-40 w-64 rounded-2xl border-2 border-[#E7E2D8] bg-white p-2 shadow-xl space-y-1">
            <div className="px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-slate-400">
              Parent / Admin Tools
            </div>
            <Link
              href="/admin/learners"
              onClick={() => {
                onBeforeNavigate?.();
                setIsOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-xl bg-indigo-50 px-2.5 py-2 text-left text-xs font-black text-indigo-700 hover:bg-indigo-100"
            >
              <Shield className="h-4 w-4 text-indigo-600" />
              <span>Admin &amp; Family Console</span>
            </Link>
            <Link
              href="/admin/sessions"
              onClick={() => {
                onBeforeNavigate?.();
                setIsOpen(false);
              }}
              className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <span className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-indigo-500" />
                <span>Session Logs Inspector</span>
              </span>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-black text-slate-600">
                {sessionLogs.length}
              </span>
            </Link>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                openKeyModal();
              }}
              className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <KeyRound className="h-4 w-4 text-amber-500" />
              <span>API Keys</span>
            </button>
            {onRestartModule && (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onRestartModule();
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4 text-slate-500" />
                <span>Restart Current Module</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => toggleAdminMode()}
              className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-indigo-500" />
                <span>Creator / Admin Mode</span>
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                  isAdminMode
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-200 text-slate-600"
                }`}
              >
                {isAdminMode ? "ON" : "OFF"}
              </span>
            </button>
            {isAdminMode && (
              <>
                <Link
                  href="/admin/modules"
                  onClick={() => {
                    onBeforeNavigate?.();
                    setIsOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-xl bg-indigo-50 px-2.5 py-2 text-left text-xs font-black text-indigo-700 hover:bg-indigo-100"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>Open Draft Sandbox / Import</span>
                </Link>
                <Link
                  href="/admin/guide"
                  onClick={() => {
                    onBeforeNavigate?.();
                    setIsOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <Compass className="h-4 w-4 text-indigo-500" />
                  <span>How to Create a Module</span>
                </Link>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
