"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getTrackMembershipsForModules } from "@/lib/cartridge/trackSandboxStore";
import { useAppWorkspace } from "@/providers/AppWorkspaceProvider";
import { AdminPinDialog } from "@/components/AdminPinDialog";
import {
  Activity,
  ArrowLeft,
  BookOpen,
  Compass,
  Home,
  KeyRound,
  Layers,
  Lock,
  Shield,
  Users,
} from "lucide-react";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const {
    isHydrated,
    profiles,
    resolvedTracks,
    tracks,
    moduleSummaries,
    sessionLogs,
    openKeyModal,
    isAdminPinUnlocked,
    verifyAndUnlockAdminPin,
    lockAdminPin,
  } = useAppWorkspace();

  const memberships = getTrackMembershipsForModules(tracks);
  const standaloneCount = moduleSummaries.filter(
    (m) => (memberships[m.id]?.length ?? 0) === 0
  ).length;
  const localDraftCount = moduleSummaries.filter((m) => m.isLocalDraft).length;

  const navItems = [
    {
      href: "/admin/learners",
      label: `Overview & Learners (${profiles.length})`,
      icon: Users,
    },
    {
      href: "/admin/tracks",
      label: `Tracks (${resolvedTracks.length})`,
      icon: Layers,
    },
    {
      href: "/admin/modules",
      label: `Modules (${moduleSummaries.length})`,
      icon: BookOpen,
      badge: standaloneCount > 0 ? `${standaloneCount} standalone` : null,
    },
    {
      href: "/admin/sessions",
      label: `Sessions (${sessionLogs.length})`,
      icon: Activity,
    },
    {
      href: "/admin/guide",
      label: "Creator Guide",
      icon: Compass,
    },
  ];

  return (
    <div className="min-h-[100dvh] canvas-dot-grid flex flex-col">
      {/* Persistent Admin Header */}
      <header className="sticky top-0 z-30 border-b-2 border-[#E7E2D8] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto max-w-6xl px-4 py-3.5 md:px-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-lg font-black text-slate-800">
                  Admin &amp; Family Console
                </h1>
                <p className="text-xs font-semibold text-slate-400">
                  Manage learners, create/edit/delete Tracks, and organize
                  modules (browser sandbox pre-deploy)
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/studio"
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-black text-slate-700 hover:bg-slate-100 hover:text-indigo-700 transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Studio
              </Link>
              <Link
                href="/home"
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-black text-slate-700 hover:bg-slate-50 hover:text-indigo-700 transition-colors"
              >
                <Home className="h-3.5 w-3.5 text-indigo-500" />
                Kid Home
              </Link>
              <button
                type="button"
                onClick={openKeyModal}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-600 hover:bg-slate-50 cursor-pointer touch-manipulation"
              >
                <KeyRound className="h-3.5 w-3.5 text-amber-500" />
                API Keys
              </button>
              {isAdminPinUnlocked && (
                <button
                  type="button"
                  onClick={() => lockAdminPin({ disableAdminMode: true })}
                  title="Lock Parent Console"
                  className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 cursor-pointer touch-manipulation"
                >
                  <Lock className="h-3.5 w-3.5" />
                  Lock
                </button>
              )}
            </div>
          </div>

          {/* URL-Driven Admin Tab Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <nav
              aria-label="Admin Console sections"
              className="flex flex-wrap items-center gap-2"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-black transition-colors ${
                      isActive
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{item.label}</span>
                    {item.badge && (
                      <span className="rounded-full bg-amber-300/90 px-1.5 py-0.5 text-[10px] font-black text-amber-950">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            {localDraftCount > 0 && (
              <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-black text-amber-900">
                {localDraftCount} local module draft
                {localDraftCount === 1 ? "" : "s"}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-6">
        <div className="rounded-[28px] bg-white p-5 md:p-6 tactile-card">
          {!isHydrated ? (
            <div className="py-12 text-center text-sm font-bold text-slate-400">
              Loading Admin Console...
            </div>
          ) : !isAdminPinUnlocked ? (
            <div className="py-12 text-center space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700">
                <Lock className="h-7 w-7" />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-black text-slate-800">
                  Parent Console Locked
                </h2>
                <p className="text-xs font-semibold text-slate-500">
                  Enter the 4-digit parent PIN to manage learners, tracks, and
                  module drafts.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <Link
                  href="/"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-black text-slate-700 hover:bg-slate-100"
                >
                  ← Back to Lobby
                </Link>
                <Link
                  href="/home"
                  className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-black text-indigo-700 hover:bg-indigo-100"
                >
                  Go to Kid Home
                </Link>
              </div>
              <AdminPinDialog
                isOpen={true}
                allowCancel={false}
                onVerify={verifyAndUnlockAdminPin}
                title="Parent Console Locked"
                subtitle="Enter the 4-digit PIN to access /admin"
              />
            </div>
          ) : (
            children
          )}
        </div>
      </main>
    </div>
  );
}
