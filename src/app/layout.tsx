import type { Metadata } from "next";
import "./globals.css";
import { AppWorkspaceProvider } from "@/providers/AppWorkspaceProvider";

export const metadata: Metadata = {
  title: "WonderMath — Interactive AI Tutor",
  description: "Tactile, voice-driven 5th grade fraction mastery studio",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className="bg-[#FBF9F5] text-slate-800 antialiased selection:bg-amber-400 selection:text-slate-900"
        style={{
          fontFamily:
            "ui-rounded, 'SF Pro Rounded', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        }}
      >
        <AppWorkspaceProvider>{children}</AppWorkspaceProvider>
      </body>
    </html>
  );
}
