import { z } from "zod";

/**
 * Validates PDF attachment URLs for Tracks.
 * Strict allowlist:
 *  1) Repo-relative static paths under `/content/.../*.pdf` (no `..` traversal)
 *  2) External `https://...` URLs (rejecting `http://`, `javascript:`, `data:`, etc.)
 */
export function isSafePdfUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (/\.\./.test(trimmed) || /[\r\n\0]/.test(trimmed)) return false;

  if (trimmed.startsWith("/content/")) {
    if (trimmed.startsWith("/content//")) return false;
    try {
      const parsed = new URL(trimmed, "https://local.wondermath.invalid");
      if (parsed.origin !== "https://local.wondermath.invalid") return false;
      if (!parsed.pathname.startsWith("/content/")) return false;
      return parsed.pathname.toLowerCase().endsWith(".pdf");
    } catch {
      return false;
    }
  }

  if (trimmed.startsWith("https://")) {
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === "https:" && Boolean(parsed.hostname);
    } catch {
      return false;
    }
  }

  return false;
}

export function isLocalContentPdfUrl(url: string): boolean {
  return url.trim().startsWith("/content/");
}

export const TrackFormatSchema = z.enum(["skill-sprint"]);
export type TrackFormat = z.infer<typeof TrackFormatSchema>;

export const TrackPdfCategorySchema = z.enum([
  "field-guide",
  "worksheet",
  "answer-key",
  "reference",
]);
export type TrackPdfCategory = z.infer<typeof TrackPdfCategorySchema>;

export const TrackPdfAttachmentSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
  url: z.string().min(1).refine(isSafePdfUrl, {
    message:
      "PDF url must be a repo-relative /content/.../*.pdf path or a valid https:// URL.",
  }),
  category: TrackPdfCategorySchema.default("worksheet"),
});

export type TrackPdfAttachment = z.infer<typeof TrackPdfAttachmentSchema>;

export const TrackManifestSchema = z.object({
  id: z
    .string()
    .min(1)
    .regex(/^[a-z0-9-]+$/, "Track id must use lowercase letters, numbers, and hyphens"),
  title: z.string().min(1),
  subtitle: z.string().optional(),
  description: z.string().min(1),
  icon: z.string().min(1).default("🧭"),
  gradeLevel: z.string().min(1),
  subject: z.string().min(1),
  estimatedMinutes: z.number().int().min(5).max(600).optional(),
  tags: z.array(z.string().min(1)).default([]),
});

export type TrackManifest = z.infer<typeof TrackManifestSchema>;

export const TrackSpecSchema = z
  .object({
    schemaVersion: z.literal("1.0").default("1.0"),
    format: TrackFormatSchema.default("skill-sprint"),
    manifest: TrackManifestSchema,
    moduleIds: z
      .array(z.string().min(1))
      .min(1, "Track must reference at least one moduleId"),
    pdfs: z.array(TrackPdfAttachmentSchema).default([]),
  })
  .superRefine((track, ctx) => {
    const seenModules = new Set<string>();
    track.moduleIds.forEach((id, idx) => {
      if (seenModules.has(id)) {
        ctx.addIssue({
          code: "custom",
          path: ["moduleIds", idx],
          message: `Duplicate moduleId "${id}" inside track "${track.manifest.id}".`,
        });
      }
      seenModules.add(id);
    });

    const seenPdfs = new Set<string>();
    track.pdfs.forEach((pdf, idx) => {
      if (seenPdfs.has(pdf.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["pdfs", idx, "id"],
          message: `Duplicate PDF attachment id "${pdf.id}" inside track "${track.manifest.id}".`,
        });
      }
      seenPdfs.add(pdf.id);
    });
  });

export type TrackSpec = z.infer<typeof TrackSpecSchema>;

export const CatalogModuleSummarySchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().default(""),
  description: z.string().default(""),
  icon: z.string().min(1).default("🧩"),
  gradeLevel: z.string().min(1),
  subject: z.string().min(1),
  chapter: z.string().default("General Lessons"),
  order: z.number().int().min(1).default(1),
  skills: z.array(z.string().min(1)).default([]),
  path: z
    .string()
    .min(1)
    .refine(
      (p) =>
        p.startsWith("/content/modules/") &&
        p.endsWith(".tutor.json") &&
        !p.includes(".."),
      {
        message: "Module summary path must be /content/modules/<id>.tutor.json",
      }
    ),
});

export type CatalogModuleSummary = z.infer<typeof CatalogModuleSummarySchema>;

export const TrackCatalogIndexSchema = z
  .object({
    schemaVersion: z.literal("1.0").default("1.0"),
    updatedAt: z.string().min(1),
    tracks: z.array(TrackSpecSchema).default([]),
    moduleSummaries: z.array(CatalogModuleSummarySchema).default([]),
  })
  .superRefine((catalog, ctx) => {
    const moduleIds = new Set<string>();
    catalog.moduleSummaries.forEach((mod, idx) => {
      if (moduleIds.has(mod.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["moduleSummaries", idx, "id"],
          message: `Duplicate module summary id "${mod.id}" in catalog.`,
        });
      }
      moduleIds.add(mod.id);
    });

    const trackIds = new Set<string>();
    catalog.tracks.forEach((track, tIdx) => {
      if (trackIds.has(track.manifest.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["tracks", tIdx, "manifest", "id"],
          message: `Duplicate track id "${track.manifest.id}" in catalog.`,
        });
      }
      trackIds.add(track.manifest.id);

      track.moduleIds.forEach((modId, mIdx) => {
        if (!moduleIds.has(modId)) {
          ctx.addIssue({
            code: "custom",
            path: ["tracks", tIdx, "moduleIds", mIdx],
            message: `Track "${track.manifest.id}" references unknown moduleId "${modId}" missing from moduleSummaries.`,
          });
        }
      });
    });
  });

export type TrackCatalogIndex = z.infer<typeof TrackCatalogIndexSchema>;

function formatZodIssues(issues: z.ZodIssue[]): string[] {
  return issues.map((issue) => {
    const loc = issue.path.length > 0 ? issue.path.join(".") : "root";
    return `${loc}: ${issue.message}`;
  });
}

export function parseTrackSpec(
  raw: unknown
): { success: true; data: TrackSpec } | { success: false; errors: string[] } {
  const res = TrackSpecSchema.safeParse(raw);
  if (!res.success) {
    return { success: false, errors: formatZodIssues(res.error.issues) };
  }
  return { success: true, data: res.data };
}

export function parseTrackCatalogIndex(
  raw: unknown
):
  | { success: true; data: TrackCatalogIndex }
  | { success: false; errors: string[] } {
  const res = TrackCatalogIndexSchema.safeParse(raw);
  if (!res.success) {
    return { success: false, errors: formatZodIssues(res.error.issues) };
  }
  return { success: true, data: res.data };
}
