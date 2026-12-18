import { z } from "zod";
import { MasteryCheckSchema, TrapCardSchema } from "./schema";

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

export const ContentStatusSchema = z.enum(["active", "inactive"]);
export type ContentStatus = z.infer<typeof ContentStatusSchema>;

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
  status: ContentStatusSchema.default("active"),
});

export type TrackManifest = z.infer<typeof TrackManifestSchema>;

export const TrackModuleStepSchema = z.object({
  type: z.literal("module"),
  moduleId: z.string().min(1),
});

export type TrackModuleStep = z.infer<typeof TrackModuleStepSchema>;

export const PaperCheckpointStepSchema = z.object({
  type: z.literal("paper_checkpoint"),
  id: z
    .string()
    .min(1)
    .regex(
      /^[a-z0-9-]+$/,
      "Checkpoint id must use lowercase letters, numbers, and hyphens"
    ),
  title: z.string().min(1),
  subtitle: z.string().optional(),
  icon: z.string().min(1).default("✏️"),
  pdfId: z.string().min(1).optional(),
  pageHint: z.string().optional(),
  estimatedMinutes: z.number().int().min(1).max(60).default(5),
  instructions: z
    .array(z.string().min(1))
    .min(1, "Paper checkpoint must include at least one instruction step")
    .max(6),
  exampleTip: z.string().optional(),
  debriefPrompt: z.string().min(1),
  masteryVibe: z
    .string()
    .min(1)
    .default(
      "The student explains clearly what she drew or solved on paper and why her strategy works."
    ),
  masteryCheck: MasteryCheckSchema.default({ type: "OPEN_SOCRATIC" }),
  masteryCelebrationSpeech: z
    .string()
    .min(1)
    .default("Awesome pencil-and-paper work! Ready for the next step."),
  trapCards: z.array(TrapCardSchema).default([]),
  coachNote: z.string().min(1).default("Paper Checkpoint"),
});

export type PaperCheckpointStep = z.infer<typeof PaperCheckpointStepSchema>;

export const TrackStepSpecSchema = z.discriminatedUnion("type", [
  TrackModuleStepSchema,
  PaperCheckpointStepSchema,
]);

export type TrackStepSpec = z.infer<typeof TrackStepSpecSchema>;

export function syncTrackModuleIdsFromSteps(steps: TrackStepSpec[]): string[] {
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const step of steps) {
    if (step.type === "module" && !seen.has(step.moduleId)) {
      seen.add(step.moduleId);
      ids.push(step.moduleId);
    }
  }
  return ids;
}

export function getResolvedTrackSteps(track: {
  moduleIds: string[];
  steps?: TrackStepSpec[];
}): TrackStepSpec[] {
  if (track.steps && track.steps.length > 0) {
    return track.steps;
  }
  return track.moduleIds.map((moduleId) => ({
    type: "module" as const,
    moduleId,
  }));
}

export function getTrackModuleIds(track: {
  moduleIds: string[];
  steps?: TrackStepSpec[];
}): string[] {
  return syncTrackModuleIdsFromSteps(getResolvedTrackSteps(track));
}

export function getTrackStepKey(step: TrackStepSpec): string {
  return step.type === "module" ? `module:${step.moduleId}` : `cp:${step.id}`;
}

export function getTrackActiveModuleCount(
  track: { moduleIds: string[]; steps?: TrackStepSpec[] },
  inactiveModuleIds: Set<string>
): number {
  return getResolvedTrackSteps(track).filter(
    (step) => step.type === "module" && !inactiveModuleIds.has(step.moduleId)
  ).length;
}

/**
 * Kid-facing Track projection:
 * - Excludes Tracks whose manifest.status is "inactive"
 * - Strips inactive module steps and re-syncs moduleIds
 * - Empty-Track Guard: drops any Track with 0 active module steps remaining
 */
export function filterActiveTracksForLearners(
  tracks: TrackSpec[],
  inactiveModuleIds: Set<string>
): TrackSpec[] {
  const result: TrackSpec[] = [];
  for (const track of tracks) {
    if ((track.manifest.status ?? "active") === "inactive") continue;
    const resolvedSteps = getResolvedTrackSteps(track);
    const filteredSteps = resolvedSteps.filter(
      (step) =>
        step.type !== "module" || !inactiveModuleIds.has(step.moduleId)
    );
    const activeModuleCount = filteredSteps.filter(
      (step) => step.type === "module"
    ).length;
    if (activeModuleCount === 0) continue;

    result.push({
      ...track,
      moduleIds: syncTrackModuleIdsFromSteps(filteredSteps),
      ...(track.steps ? { steps: filteredSteps } : {}),
    });
  }
  return result;
}

export const TrackSpecSchema = z
  .object({
    schemaVersion: z.literal("1.0").default("1.0"),
    format: TrackFormatSchema.default("skill-sprint"),
    manifest: TrackManifestSchema,
    moduleIds: z.array(z.string().min(1)).default([]),
    steps: z.array(TrackStepSpecSchema).optional(),
    pdfs: z.array(TrackPdfAttachmentSchema).default([]),
  })
  .superRefine((track, ctx) => {
    const resolvedSteps = getResolvedTrackSteps(track);
    if (resolvedSteps.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["moduleIds"],
        message: `Track "${track.manifest.id}" must include at least one module or paper checkpoint step.`,
      });
    }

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
    const pdfIds = new Set<string>();
    track.pdfs.forEach((pdf, idx) => {
      if (seenPdfs.has(pdf.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["pdfs", idx, "id"],
          message: `Duplicate PDF attachment id "${pdf.id}" inside track "${track.manifest.id}".`,
        });
      }
      seenPdfs.add(pdf.id);
      pdfIds.add(pdf.id);
    });

    if (track.steps) {
      const seenStepModules = new Set<string>();
      const seenCheckpoints = new Set<string>();
      track.steps.forEach((step, idx) => {
        if (step.type === "module") {
          if (seenStepModules.has(step.moduleId)) {
            ctx.addIssue({
              code: "custom",
              path: ["steps", idx, "moduleId"],
              message: `Duplicate module step "${step.moduleId}" inside track "${track.manifest.id}".`,
            });
          }
          seenStepModules.add(step.moduleId);
        } else {
          if (seenCheckpoints.has(step.id)) {
            ctx.addIssue({
              code: "custom",
              path: ["steps", idx, "id"],
              message: `Duplicate paper checkpoint id "${step.id}" inside track "${track.manifest.id}".`,
            });
          }
          seenCheckpoints.add(step.id);
          if (step.pdfId && !pdfIds.has(step.pdfId)) {
            ctx.addIssue({
              code: "custom",
              path: ["steps", idx, "pdfId"],
              message: `Paper checkpoint "${step.id}" references unknown pdfId "${step.pdfId}".`,
            });
          }
        }
      });
    }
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
  status: ContentStatusSchema.default("active"),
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

      if (track.steps) {
        track.steps.forEach((step, sIdx) => {
          if (step.type === "module" && !moduleIds.has(step.moduleId)) {
            ctx.addIssue({
              code: "custom",
              path: ["tracks", tIdx, "steps", sIdx, "moduleId"],
              message: `Track "${track.manifest.id}" step references unknown moduleId "${step.moduleId}" missing from moduleSummaries.`,
            });
          }
        });
      }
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
