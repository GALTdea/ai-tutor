"use client";

import React, { useState } from "react";
import { CARTRIDGE_BUILDER_PROMPT } from "@/lib/cartridge/builderPrompt";
import { CreatorCheatSheet } from "@/components/admin/CreatorCheatSheet";

export default function AdminGuidePage() {
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(CARTRIDGE_BUILDER_PROMPT);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2500);
    } catch {
      setCopiedPrompt(false);
    }
  };

  return (
    <CreatorCheatSheet
      copiedPrompt={copiedPrompt}
      onCopyPrompt={handleCopyPrompt}
    />
  );
}
