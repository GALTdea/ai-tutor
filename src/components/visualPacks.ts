import { ThemeTokens, VisualPack } from "@/lib/cartridge/schema";

export interface VisualPackStyles {
  id: VisualPack;
  label: string;
  boardContainerClass: string;
  surfaceCardClass: string;
  mutedZoneClass: string;
  badgeClass: string;
  accentPillClass: string;
  headingTextClass: string;
  subtextClass: string;
  selectedCardClass: string;
  trackLineClass: string;
}

const PACK_REGISTRY: Record<VisualPack, VisualPackStyles> = {
  default: {
    id: "default",
    label: "Classic Studio",
    boardContainerClass: "rounded-[28px] bg-white/95 border-2 border-[#E7E2D8]",
    surfaceCardClass: "bg-white border-2 border-[#E7E2D8] text-slate-800",
    mutedZoneClass: "bg-slate-50/90 border-2 border-dashed border-slate-300",
    badgeClass: "bg-slate-800 text-white",
    accentPillClass: "bg-amber-100 text-amber-900 border border-amber-300",
    headingTextClass: "text-slate-800",
    subtextClass: "text-slate-500",
    selectedCardClass: "ring-4 ring-amber-400 border-amber-500 bg-amber-50",
    trackLineClass: "bg-slate-300",
  },
  "space-station": {
    id: "space-station",
    label: "Space Station",
    boardContainerClass:
      "rounded-[28px] bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 border-2 border-indigo-500/50 text-slate-100",
    surfaceCardClass:
      "bg-slate-800/95 border-2 border-indigo-400/50 text-slate-100",
    mutedZoneClass:
      "bg-slate-900/70 border-2 border-dashed border-indigo-400/40 text-indigo-100",
    badgeClass: "bg-indigo-600 text-white",
    accentPillClass: "bg-cyan-950 text-cyan-200 border border-cyan-500/50",
    headingTextClass: "text-white",
    subtextClass: "text-indigo-200",
    selectedCardClass: "ring-4 ring-cyan-400 border-cyan-300 bg-indigo-900",
    trackLineClass: "bg-indigo-400/70",
  },
  "alchemist-lab": {
    id: "alchemist-lab",
    label: "Alchemist Lab",
    boardContainerClass:
      "rounded-[28px] bg-gradient-to-br from-purple-950 via-violet-950 to-slate-900 border-2 border-violet-400/50 text-purple-50",
    surfaceCardClass:
      "bg-violet-950/90 border-2 border-violet-400/50 text-purple-50",
    mutedZoneClass:
      "bg-purple-950/60 border-2 border-dashed border-emerald-400/40 text-purple-100",
    badgeClass: "bg-violet-700 text-white",
    accentPillClass: "bg-emerald-950 text-emerald-200 border border-emerald-500/50",
    headingTextClass: "text-purple-50",
    subtextClass: "text-violet-200",
    selectedCardClass: "ring-4 ring-emerald-400 border-emerald-300 bg-violet-900",
    trackLineClass: "bg-violet-400/70",
  },
  "bakery-kitchen": {
    id: "bakery-kitchen",
    label: "Bakery Kitchen",
    boardContainerClass:
      "rounded-[28px] bg-gradient-to-br from-amber-50 via-orange-50 to-rose-50 border-2 border-amber-300 text-amber-950",
    surfaceCardClass: "bg-white border-2 border-amber-200 text-amber-950",
    mutedZoneClass:
      "bg-amber-50/80 border-2 border-dashed border-amber-300 text-amber-900",
    badgeClass: "bg-amber-700 text-white",
    accentPillClass: "bg-rose-100 text-rose-900 border border-rose-300",
    headingTextClass: "text-amber-950",
    subtextClass: "text-amber-800/80",
    selectedCardClass: "ring-4 ring-rose-400 border-rose-500 bg-rose-50",
    trackLineClass: "bg-amber-400",
  },
  "ancient-atlas": {
    id: "ancient-atlas",
    label: "Ancient Atlas",
    boardContainerClass:
      "rounded-[28px] bg-gradient-to-br from-stone-100 via-amber-50 to-stone-200 border-2 border-stone-400 text-stone-900",
    surfaceCardClass: "bg-stone-50 border-2 border-stone-300 text-stone-900",
    mutedZoneClass:
      "bg-stone-200/60 border-2 border-dashed border-stone-400 text-stone-800",
    badgeClass: "bg-stone-800 text-amber-100",
    accentPillClass: "bg-amber-200/80 text-stone-900 border border-stone-400",
    headingTextClass: "text-stone-900",
    subtextClass: "text-stone-600",
    selectedCardClass: "ring-4 ring-amber-500 border-amber-600 bg-amber-100",
    trackLineClass: "bg-stone-500",
  },
  "nature-field": {
    id: "nature-field",
    label: "Nature Field",
    boardContainerClass:
      "rounded-[28px] bg-gradient-to-br from-emerald-50 via-lime-50 to-teal-50 border-2 border-emerald-300 text-emerald-950",
    surfaceCardClass: "bg-white border-2 border-emerald-200 text-emerald-950",
    mutedZoneClass:
      "bg-emerald-50/80 border-2 border-dashed border-emerald-300 text-emerald-900",
    badgeClass: "bg-emerald-800 text-white",
    accentPillClass: "bg-teal-100 text-teal-900 border border-teal-300",
    headingTextClass: "text-emerald-950",
    subtextClass: "text-emerald-800/80",
    selectedCardClass: "ring-4 ring-emerald-400 border-emerald-600 bg-emerald-50",
    trackLineClass: "bg-emerald-400",
  },
  "cyber-circuit": {
    id: "cyber-circuit",
    label: "Cyber Circuit",
    boardContainerClass:
      "rounded-[28px] bg-gradient-to-br from-zinc-950 via-slate-900 to-cyan-950 border-2 border-cyan-500/60 text-cyan-50",
    surfaceCardClass:
      "bg-slate-900/95 border-2 border-cyan-500/50 text-cyan-50",
    mutedZoneClass:
      "bg-zinc-900/80 border-2 border-dashed border-cyan-400/50 text-cyan-100",
    badgeClass: "bg-cyan-600 text-slate-950",
    accentPillClass: "bg-emerald-950 text-emerald-300 border border-emerald-500/50",
    headingTextClass: "text-cyan-50",
    subtextClass: "text-cyan-200/80",
    selectedCardClass: "ring-4 ring-emerald-400 border-emerald-300 bg-cyan-950",
    trackLineClass: "bg-cyan-500/70",
  },
  "dojo-arena": {
    id: "dojo-arena",
    label: "Dojo Arena",
    boardContainerClass:
      "rounded-[28px] bg-gradient-to-br from-orange-50 via-stone-50 to-red-50 border-2 border-red-300 text-stone-900",
    surfaceCardClass: "bg-white border-2 border-stone-300 text-stone-900",
    mutedZoneClass:
      "bg-orange-50/70 border-2 border-dashed border-red-300 text-stone-800",
    badgeClass: "bg-red-700 text-white",
    accentPillClass: "bg-amber-100 text-red-900 border border-red-300",
    headingTextClass: "text-stone-900",
    subtextClass: "text-stone-600",
    selectedCardClass: "ring-4 ring-red-400 border-red-600 bg-red-50",
    trackLineClass: "bg-red-400",
  },
  "ocean-reef": {
    id: "ocean-reef",
    label: "Ocean Reef",
    boardContainerClass:
      "rounded-[28px] bg-gradient-to-br from-sky-50 via-cyan-50 to-teal-50 border-2 border-sky-300 text-sky-950",
    surfaceCardClass: "bg-white border-2 border-sky-200 text-sky-950",
    mutedZoneClass:
      "bg-sky-50/80 border-2 border-dashed border-cyan-300 text-sky-900",
    badgeClass: "bg-sky-700 text-white",
    accentPillClass: "bg-cyan-100 text-cyan-900 border border-cyan-300",
    headingTextClass: "text-sky-950",
    subtextClass: "text-sky-800/80",
    selectedCardClass: "ring-4 ring-cyan-400 border-sky-600 bg-sky-50",
    trackLineClass: "bg-sky-400",
  },
};

/**
 * Resolves a stage's visual pack. When omitted on legacy cartridges,
 * always resolves to "default" so existing modules keep their exact original framing.
 */
export function resolveVisualPack(theme?: Pick<ThemeTokens, "visualPack">): VisualPackStyles {
  const packId: VisualPack = theme?.visualPack ?? "default";
  return PACK_REGISTRY[packId] ?? PACK_REGISTRY.default;
}
