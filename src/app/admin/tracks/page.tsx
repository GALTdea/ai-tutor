"use client";

import React, { Suspense, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AdminTracksTab } from "@/components/admin/AdminTracksTab";
import { getTrackActiveModuleCount } from "@/lib/cartridge/trackSchema";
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
    curriculumOverrides,
    inactiveModuleIds,
    profiles,
    updateTrackSandbox,
    setAdminModeEnabled,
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
      curriculumOverrides={curriculumOverrides}
      inactiveModuleIds={inactiveModuleIds}
      profiles={profiles}
      pendingSeedModuleId={seedModule}
      onConsumeSeedModule={handleConsumeSeedModule}
      onTrackSandboxChange={(nextSandbox, deletedTrackId) => {
        updateTrackSandbox(nextSandbox, deletedTrackId);
      }}
      onPlayTrack={(track) => {
        const isTrackInactive =
          (track.manifest.status ?? "active") === "inactive" ||
          getTrackActiveModuleCount(track, inactiveModuleIds) === 0;
        if (isTrackInactive) {
          setAdminModeEnabled(true);
        }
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
