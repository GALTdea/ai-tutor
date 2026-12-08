"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { AdminModulesTab } from "@/components/admin/AdminModulesTab";
import { useAppWorkspace } from "@/providers/AppWorkspaceProvider";

export default function AdminModulesPage() {
  const router = useRouter();
  const {
    tracks,
    moduleSummaries,
    curriculumOverrides,
    setCurriculumOverrides,
    setCustomCartridges,
    updateTrackSandbox,
  } = useAppWorkspace();

  return (
    <AdminModulesTab
      tracks={tracks}
      moduleSummaries={moduleSummaries}
      activeCartridgeId=""
      curriculumOverrides={curriculumOverrides}
      onOverridesChange={setCurriculumOverrides}
      onCustomCartridgesChange={setCustomCartridges}
      onTrackSandboxChange={(nextSandbox) => {
        updateTrackSandbox(nextSandbox);
      }}
      onCreateTrackWithModule={(moduleId) => {
        router.push(`/admin/tracks?seedModule=${encodeURIComponent(moduleId)}`);
      }}
      onLaunchModule={(moduleId) => {
        router.push(
          `/studio?module=${encodeURIComponent(moduleId)}&playtest=1`
        );
      }}
    />
  );
}
