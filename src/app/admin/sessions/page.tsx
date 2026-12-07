"use client";

import React, { useEffect } from "react";
import { AdminSessionsTab } from "@/components/admin/AdminSessionsTab";
import { useAppWorkspace } from "@/providers/AppWorkspaceProvider";

export default function AdminSessionsPage() {
  const {
    sessionLogs,
    profiles,
    refreshSessionLogs,
    removeSessionLog,
    clearAllSessionLogs,
  } = useAppWorkspace();

  useEffect(() => {
    refreshSessionLogs();
  }, [refreshSessionLogs]);

  return (
    <AdminSessionsTab
      sessionLogs={sessionLogs}
      profiles={profiles}
      onDeleteSessionLog={removeSessionLog}
      onClearSessionLogs={clearAllSessionLogs}
    />
  );
}
