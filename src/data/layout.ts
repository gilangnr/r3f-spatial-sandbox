export type LayoutItemId =
  | "bed"
  | "sideTable"
  | "mirror"
  | "wardrobe"
  | "desk"
  | "chair"
  | "trashBin"
  | "guitar"
  | "laundry";

export interface ItemTransform {
  x: number;
  z: number;
  rotY: number; // radians
}

export interface ItemMeta {
  id: LayoutItemId;
  label: string;
  w: number; // local X width
  d: number; // local Z depth
  defaultTransform: ItemTransform;
}

export type RoomLayout = Record<LayoutItemId, ItemTransform>;

// Room interior bounds: 290cm x 220cm -> X in [-1.45, +1.45], Z in [-1.10, +1.10]
export const ROOM_HALF_W = 1.45;
export const ROOM_HALF_D = 1.1;

export const LAYOUT_ITEMS: Record<LayoutItemId, ItemMeta> = {
  bed: {
    id: "bed",
    label: "Kasur",
    w: 1.56,
    d: 0.84,
    defaultTransform: { x: -0.64, z: -0.65, rotY: 0 },
  },
  sideTable: {
    id: "sideTable",
    label: "Meja Bundar",
    w: 0.42,
    d: 0.42,
    defaultTransform: { x: -1.18, z: 0.14, rotY: 0 },
  },
  mirror: {
    id: "mirror",
    label: "Cermin",
    w: 0.45,
    d: 0.45,
    defaultTransform: { x: -1.12, z: 0.72, rotY: Math.atan2(1.12, -0.72) },
  },
  wardrobe: {
    id: "wardrobe",
    label: "Lemari Baju",
    w: 0.62,
    d: 0.38,
    defaultTransform: { x: 0.04, z: 0.89, rotY: 0 },
  },
  desk: {
    id: "desk",
    label: "Meja Kerja",
    w: 1.16,
    d: 0.55,
    defaultTransform: { x: 1.15, z: -0.5, rotY: -Math.PI / 2 },
  },
  chair: {
    id: "chair",
    label: "Kursi Kerja",
    w: 0.42,
    d: 0.42,
    defaultTransform: { x: 0.61, z: -0.5, rotY: -Math.PI / 2 + 0.14 },
  },
  trashBin: {
    id: "trashBin",
    label: "Tempat Sampah",
    w: 0.24,
    d: 0.24,
    defaultTransform: { x: 1.24, z: 0.2, rotY: 0 },
  },
  guitar: {
    id: "guitar",
    label: "Gitar Akustik",
    w: 0.36,
    d: 0.24,
    defaultTransform: { x: 1.28, z: 0.52, rotY: -Math.PI / 2 - 0.1 },
  },
  laundry: {
    id: "laundry",
    label: "Keranjang Laundry",
    w: 0.34,
    d: 0.34,
    defaultTransform: { x: 1.25, z: 0.88, rotY: 0 },
  },
};

export const DEFAULT_LAYOUT: RoomLayout = {
  bed: { ...LAYOUT_ITEMS.bed.defaultTransform },
  sideTable: { ...LAYOUT_ITEMS.sideTable.defaultTransform },
  mirror: { ...LAYOUT_ITEMS.mirror.defaultTransform },
  wardrobe: { ...LAYOUT_ITEMS.wardrobe.defaultTransform },
  desk: { ...LAYOUT_ITEMS.desk.defaultTransform },
  chair: { ...LAYOUT_ITEMS.chair.defaultTransform },
  trashBin: { ...LAYOUT_ITEMS.trashBin.defaultTransform },
  guitar: { ...LAYOUT_ITEMS.guitar.defaultTransform },
  laundry: { ...LAYOUT_ITEMS.laundry.defaultTransform },
};

// Clamp a rotated item inside the 290x220 interior walls
export function clampItemInsideRoom(id: LayoutItemId, x: number, z: number, rotY: number): ItemTransform {
  const { w, d } = LAYOUT_ITEMS[id];
  const c = Math.abs(Math.cos(rotY));
  const s = Math.abs(Math.sin(rotY));
  const halfExtentX = (w * c + d * s) / 2;
  const halfExtentZ = (w * s + d * c) / 2;

  const minX = -ROOM_HALF_W + halfExtentX + 0.02;
  const maxX = ROOM_HALF_W - halfExtentX - 0.02;
  const minZ = -ROOM_HALF_D + halfExtentZ + 0.02;
  const maxZ = ROOM_HALF_D - halfExtentZ - 0.02;

  return {
    x: minX <= maxX ? Math.max(minX, Math.min(maxX, x)) : 0,
    z: minZ <= maxZ ? Math.max(minZ, Math.min(maxZ, z)) : 0,
    rotY,
  };
}

// Approximate overlap check (for red highlight feedback in relayout mode)
export function isItemOverlapping(id: LayoutItemId, layout: RoomLayout): boolean {
  const a = layout[id];
  const metaA = LAYOUT_ITEMS[id];
  const cA = Math.abs(Math.cos(a.rotY));
  const sA = Math.abs(Math.sin(a.rotY));
  const aHalfX = (metaA.w * cA + metaA.d * sA) / 2;
  const aHalfZ = (metaA.w * sA + metaA.d * cA) / 2;

  for (const otherId of Object.keys(layout) as LayoutItemId[]) {
    if (otherId === id) continue;
    // Allow chair to tuck slightly near desk without screaming overlap unless deep inside
    const b = layout[otherId];
    const metaB = LAYOUT_ITEMS[otherId];
    const cB = Math.abs(Math.cos(b.rotY));
    const sB = Math.abs(Math.sin(b.rotY));
    const bHalfX = (metaB.w * cB + metaB.d * sB) / 2;
    const bHalfZ = (metaB.w * sB + metaB.d * cB) / 2;

    const margin = (id === "chair" && otherId === "desk") || (id === "desk" && otherId === "chair") ? 0.14 : 0.03;
    const overlapX = Math.abs(a.x - b.x) < aHalfX + bHalfX - margin;
    const overlapZ = Math.abs(a.z - b.z) < aHalfZ + bHalfZ - margin;
    if (overlapX && overlapZ) return true;
  }
  return false;
}
