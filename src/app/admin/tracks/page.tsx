"use client";

import React, { Suspense, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AdminTracksTab } from "@/components/admin/AdminTracksTab";
import { useAppWorkspace } from "@/providers/AppWorkspaceProvider";

function AdminTracksContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const seedModule = searchParams.get("seedModule");

  const {
    publishedTracks,
    resolvedTracks,
    trackSandbox,
    moduleSummaries,
    profiles,
    updateTrackSandbox,
  } = useAppWorkspace();

  const handleConsumeSeedModule = useCallback(() => {
    if (seedModule) {
      router.replace("/admin/tracks");
    }
  }, [seedModule, router]);

  return (
    <AdminTracksTab
      publishedTracks={publishedTracks}
      resolvedTracks={resolvedTracks}
      trackSandbox={trackSandbox}
      moduleSummaries={moduleSummaries}
      profiles={profiles}
      pendingSeedModuleId={seedModule}
      onConsumeSeedModule={handleConsumeSeedModule}
      onTrackSandboxChange={(nextSandbox, deletedTrackId) => {
        updateTrackSandbox(nextSandbox, deletedTrackId);
      }}
      onPlayTrack={(track) => {
        router.push(
          `/studio?track=${encodeURIComponent(track.manifest.id)}&resume=1`
        );
      }}
    />
  );
}

export default function AdminTracksPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm font-bold text-slate-400">
          Loading Tracks Builder...
        </div>
      }
    >
      <AdminTracksContent />
    </Suspense>
  );
}
