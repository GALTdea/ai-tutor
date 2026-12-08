"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { AdminLearnersTab } from "@/components/admin/AdminLearnersTab";
import { useAppWorkspace } from "@/providers/AppWorkspaceProvider";

export default function AdminLearnersPage() {
  const router = useRouter();
  const {
    profiles,
    activeProfileId,
    resolvedTracks,
    moduleSummaries,
    suggestedPlacement,
    setProfilesState,
    selectActiveProfile,
    lockAdminPin,
  } = useAppWorkspace();

  return (
    <AdminLearnersTab
      profiles={profiles}
      activeProfileId={activeProfileId}
      resolvedTracks={resolvedTracks}
      moduleSummaries={moduleSummaries}
      suggestedChapter={suggestedPlacement.chapter}
      suggestedOrder={suggestedPlacement.order}
      onProfilesChange={setProfilesState}
      onOpenAsChild={(id) => {
        lockAdminPin({ disableAdminMode: true });
        selectActiveProfile(id);
        router.push("/home");
      }}
    />
  );
}
