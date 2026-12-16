"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function LegacyTracksRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/home");
  }, [router]);

  return (
    <main className="min-h-[100dvh] canvas-dot-grid flex items-center justify-center p-6">
      <div className="rounded-[28px] bg-white px-8 py-6 text-center tactile-card space-y-2">
        <div className="text-3xl">🧭</div>
        <p className="text-sm font-black text-slate-700">
          Opening Kid Home...
        </p>
      </div>
    </main>
  );
}
