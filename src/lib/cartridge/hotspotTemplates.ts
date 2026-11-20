export const HOTSPOT_TEMPLATE_IDS = [
  "coordinate-quadrant",
  "us-colonies-regions",
  "plant-cell",
] as const;

export type HotspotTemplateId = (typeof HOTSPOT_TEMPLATE_IDS)[number];

export interface HotspotAnchorSpec {
  id: string;
  /** Normalized 0..100 horizontal coordinate on the 4:3 diagram */
  x: number;
  /** Normalized 0..100 vertical coordinate on the 4:3 diagram */
  y: number;
  /** Plain-English description for AI Board Sight serialization (never shown on diagram) */
  description: string;
}

export interface HotspotTemplateSpec {
  id: HotspotTemplateId;
  title: string;
  anchors: Record<string, HotspotAnchorSpec>;
  anchorIds: readonly string[];
}

export const HOTSPOT_TEMPLATES: Record<HotspotTemplateId, HotspotTemplateSpec> = {
  "coordinate-quadrant": {
    id: "coordinate-quadrant",
    title: "First-Quadrant Coordinate Grid (0–5)",
    anchorIds: [
      "origin",
      "x-axis",
      "y-axis",
      "pt-2-3",
      "pt-3-2",
      "pt-4-1",
      "pt-1-4",
    ],
    anchors: {
      origin: { id: "origin", x: 15, y: 83.33, description: "Origin (0, 0)" },
      "x-axis": { id: "x-axis", x: 84, y: 83.33, description: "Horizontal X-Axis" },
      "y-axis": { id: "y-axis", x: 15, y: 11.33, description: "Vertical Y-Axis" },
      "pt-2-3": { id: "pt-2-3", x: 45, y: 38.33, description: "Point at (2, 3)" },
      "pt-3-2": { id: "pt-3-2", x: 60, y: 53.33, description: "Point at (3, 2)" },
      "pt-4-1": { id: "pt-4-1", x: 75, y: 68.33, description: "Point at (4, 1)" },
      "pt-1-4": { id: "pt-1-4", x: 30, y: 23.33, description: "Point at (1, 4)" },
    },
  },
  "us-colonies-regions": {
    id: "us-colonies-regions",
    title: "13 Colonies & Eastern Seaboard Regions",
    anchorIds: [
      "new-england",
      "middle-colonies",
      "southern-colonies",
      "appalachian-mountains",
      "atlantic-ocean",
    ],
    anchors: {
      "new-england": {
        id: "new-england",
        x: 68,
        y: 22,
        description: "Northeastern colonial region",
      },
      "middle-colonies": {
        id: "middle-colonies",
        x: 56,
        y: 44,
        description: "Mid-Atlantic colonial region",
      },
      "southern-colonies": {
        id: "southern-colonies",
        x: 47,
        y: 70,
        description: "Southeastern coastal colonial region",
      },
      "appalachian-mountains": {
        id: "appalachian-mountains",
        x: 27,
        y: 50,
        description: "Western mountain range border",
      },
      "atlantic-ocean": {
        id: "atlantic-ocean",
        x: 84,
        y: 58,
        description: "Eastern ocean waters",
      },
    },
  },
  "plant-cell": {
    id: "plant-cell",
    title: "Plant Cell Anatomy",
    anchorIds: [
      "cell-wall",
      "cell-membrane",
      "nucleus",
      "chloroplast",
      "vacuole",
      "cytoplasm",
    ],
    anchors: {
      "cell-wall": {
        id: "cell-wall",
        x: 13,
        y: 22,
        description: "Rigid outer wall boundary",
      },
      "cell-membrane": {
        id: "cell-membrane",
        x: 19,
        y: 75,
        description: "Inner plasma membrane lining",
      },
      nucleus: {
        id: "nucleus",
        x: 35,
        y: 38,
        description: "Large round purple control organelle",
      },
      chloroplast: {
        id: "chloroplast",
        x: 35,
        y: 68,
        description: "Green oval organelle with stacked discs",
      },
      vacuole: {
        id: "vacuole",
        x: 64,
        y: 45,
        description: "Large blue central fluid sac",
      },
      cytoplasm: {
        id: "cytoplasm",
        x: 58,
        y: 75,
        description: "Gel-like interior space",
      },
    },
  },
};

export function isValidAnchorForTemplate(
  templateId: HotspotTemplateId,
  anchorId: string
): boolean {
  return Boolean(HOTSPOT_TEMPLATES[templateId]?.anchors[anchorId]);
}
