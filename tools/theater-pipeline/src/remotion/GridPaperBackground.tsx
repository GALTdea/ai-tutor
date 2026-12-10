import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";

export function GridPaperBackground({
  backgroundPlateUrl,
}: {
  backgroundPlateUrl?: string;
}) {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#FBF9F5",
        fontFamily:
          "ui-rounded, 'SF Pro Rounded', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      {backgroundPlateUrl ? (
        <Img
          src={
            backgroundPlateUrl.startsWith("http")
              ? backgroundPlateUrl
              : staticFile(backgroundPlateUrl)
          }
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      ) : (
        <svg
          width="1280"
          height="720"
          viewBox="0 0 1280 720"
          style={{ position: "absolute", inset: 0 }}
        >
          <defs>
            <pattern
              id="wondermath-grid"
              width="36"
              height="36"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 36 0 L 0 0 0 36"
                fill="none"
                stroke="#EAE4D8"
                strokeWidth="1.25"
              />
            </pattern>
            <radialGradient id="paper-glow" cx="50%" cy="42%" r="65%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#F5EFE4" stopOpacity="0.45" />
            </radialGradient>
          </defs>
          <rect width="1280" height="720" fill="#FBF9F5" />
          <rect width="1280" height="720" fill="url(#wondermath-grid)" />
          <rect width="1280" height="720" fill="url(#paper-glow)" />
        </svg>
      )}
    </AbsoluteFill>
  );
}
