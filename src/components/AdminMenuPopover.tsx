"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAppWorkspace } from "@/providers/AppWorkspaceProvider";
import {
  Activity,
  BookOpen,
  Compass,
  KeyRound,
  Lock,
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
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const {
    isAdminMode,
    toggleAdminMode,
    isAdminPinUnlocked,
    lockAdminPin,
    requestAdminAction,
    sessionLogs,
    openKeyModal,
  } = useAppWorkspace();

  const handlePinProtectedNavigate = (href: string) => {
    setIsOpen(false);
    requestAdminAction(() => {
      onBeforeNavigate?.();
      router.push(href);
    });
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        title="Parent & Admin Tools"
        aria-label="Parent and Admin Menu"
        className={`flex h-11 w-11 items-center justify-center rounded-xl border cursor-pointer transition-colors touch-manipulation ${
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
            <div className="flex items-center justify-between px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-slate-400">
              <span>Parent / Admin Tools</span>
              {!isAdminPinUnlocked && <Lock className="h-3 w-3 text-slate-400" />}
            </div>

            <button
              type="button"
              onClick={() => handlePinProtectedNavigate("/admin/learners")}
              className="flex w-full items-center justify-between gap-2 rounded-xl bg-indigo-50 px-2.5 py-2 text-left text-xs font-black text-indigo-700 hover:bg-indigo-100 cursor-pointer touch-manipulation"
            >
              <span className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-indigo-600" />
                <span>Admin &amp; Family Console</span>
              </span>
              {!isAdminPinUnlocked && (
                <Lock className="h-3.5 w-3.5 text-indigo-400" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handlePinProtectedNavigate("/admin/sessions")}
              className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer touch-manipulation"
            >
              <span className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-indigo-500" />
                <span>Session Logs Inspector</span>
              </span>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-black text-slate-600">
                {sessionLogs.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                requestAdminAction(() => openKeyModal());
              }}
              className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer touch-manipulation"
            >
              <span className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-amber-500" />
                <span>API Keys</span>
              </span>
              {!isAdminPinUnlocked && (
                <Lock className="h-3.5 w-3.5 text-slate-400" />
              )}
            </button>

            {onRestartModule && (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onRestartModule();
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer touch-manipulation"
              >
                <RotateCcw className="h-4 w-4 text-slate-500" />
                <span>Restart Current Module</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                requestAdminAction(() => toggleAdminMode());
              }}
              className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer touch-manipulation"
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

            {isAdminMode && isAdminPinUnlocked && (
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

            {isAdminPinUnlocked && (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  lockAdminPin({ disableAdminMode: true });
                }}
                className="flex w-full items-center gap-2 rounded-xl border-t border-slate-100 px-2.5 py-2 text-left text-xs font-bold text-slate-500 hover:bg-slate-50 cursor-pointer touch-manipulation"
              >
                <Lock className="h-3.5 w-3.5 text-slate-400" />
                <span>Lock Parent Tools</span>
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
