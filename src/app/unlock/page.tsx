"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { sanitizeNextPath } from "@/lib/security/householdAuth";
import { Eye, EyeOff, Lock, ShieldCheck, Sparkles } from "lucide-react";

function UnlockPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeNextPath(searchParams.get("next"));

  const [passcode, setPasscode] = useState("");
  const [showPasscode, setShowPasscode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/auth/unlock", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { enabled?: boolean; authorized?: boolean } | null) => {
        if (cancelled) return;
        if (data && (!data.enabled || data.authorized)) {
          router.replace(nextPath);
          return;
        }
        setIsCheckingStatus(false);
      })
      .catch(() => {
        if (!cancelled) setIsCheckingStatus(false);
      });
    return () => {
      cancelled = true;
    };
  }, [nextPath, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim() || isSubmitting) return;

    setIsSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: passcode.trim() }),
      });

      if (res.ok) {
        router.replace(nextPath);
        router.refresh();
        return;
      }

      const data = (await res.json().catch(() => null)) as {
        error?: string;
        retryAfterSec?: number;
      } | null;

      if (res.status === 429) {
        setError(
          data?.error ||
            "Too many passcode tries — please wait a few minutes before trying again."
        );
      } else {
        setError(
          data?.error ||
            "That passcode didn't match — double-check with a parent!"
        );
      }
    } catch {
      setError("Could not reach the server. Please check Wi-Fi and try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-[100dvh] canvas-dot-grid flex flex-col items-center justify-center p-5 md:p-8">
      <div className="w-full max-w-md rounded-[32px] border-2 border-[#E7E2D8] bg-white p-6 md:p-8 shadow-sm tactile-card space-y-6">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-indigo-600 text-white shadow-sm">
            <Lock className="h-7 w-7" />
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-black text-amber-800">
            <Sparkles className="h-3.5 w-3.5" />
            <span>WonderMath Household Access</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">
            Enter Family Passcode
          </h1>
          <p className="text-xs font-semibold text-slate-500 leading-relaxed">
            Unlock this device once to open your learning dashboard and Coach Mia.
          </p>
        </div>

        {isCheckingStatus ? (
          <div className="py-6 text-center text-xs font-bold text-slate-400">
            Checking access...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="text"
              name="username"
              autoComplete="username"
              value="wondermath-household"
              readOnly
              tabIndex={-1}
              aria-hidden="true"
              className="sr-only"
            />
            <div className="space-y-1.5">
              <label
                htmlFor="household-passcode"
                className="block text-xs font-black uppercase tracking-wider text-slate-500"
              >
                Household Passcode
              </label>
              <div className="relative">
                <input
                  id="household-passcode"
                  type={showPasscode ? "text" : "password"}
                  autoComplete="off"
                  autoFocus
                  value={passcode}
                  onChange={(e) => {
                    setPasscode(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Enter family passcode"
                  className="min-h-[48px] w-full rounded-2xl border-2 border-slate-200 bg-slate-50/70 px-4 pr-14 text-base font-bold text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode((prev) => !prev)}
                  aria-label={showPasscode ? "Hide passcode" : "Show passcode"}
                  className="absolute right-1 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 cursor-pointer touch-manipulation"
                >
                  {showPasscode ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={!passcode.trim() || isSubmitting}
              className="tactile-btn-primary flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-black text-white disabled:opacity-50 cursor-pointer touch-manipulation"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>{isSubmitting ? "Unlocking..." : "Unlock Studio"}</span>
            </button>
          </form>
        )}

        <p className="text-center text-[11px] font-semibold text-slate-400">
          Parents set <code className="font-mono">HOUSEHOLD_PASSCODE</code> in
          deployment environment variables.
        </p>
      </div>
    </main>
  );
}

export default function UnlockPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-[100dvh] canvas-dot-grid flex items-center justify-center p-6 text-sm font-bold text-slate-400">
          Loading...
        </main>
      }
    >
      <UnlockPageContent />
    </Suspense>
  );
}
