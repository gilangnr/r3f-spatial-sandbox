import { create } from "zustand";
import * as THREE from "three";
import {
  clampItemInsideRoom,
  DEFAULT_LAYOUT,
  ItemTransform,
  LayoutItemId,
  RoomLayout,
} from "../data/layout";
import { resolvePlayerCollision } from "../data/colliders";

import { CharacterId } from "../scene/GlbCharacter";

export type WeatherMode = "senja" | "malam" | "hujan";
export type CameraMode = "third" | "first";
export type FocusMode =
  | { type: "none" }
  | { type: "calendar" }
  | { type: "tablet" }
  | { type: "photo"; photoIdx: number }
  | { type: "mirror" };

const LAYOUT_STORAGE_KEY = "homie_room_layout_v1";
const CHARACTER_STORAGE_KEY = "homie_character_v1";

function loadSavedCharacter(): CharacterId {
  try {
    const raw = localStorage.getItem(CHARACTER_STORAGE_KEY);
    if (raw === "cat" || raw === "anime") return raw;
  } catch {
    // ignore storage errors
  }
  return "cat";
}

function loadSavedLayout(): RoomLayout {
  try {
    const raw = localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_LAYOUT);
    const parsed = JSON.parse(raw) as Partial<RoomLayout>;
    const merged: RoomLayout = structuredClone(DEFAULT_LAYOUT);
    for (const key of Object.keys(DEFAULT_LAYOUT) as LayoutItemId[]) {
      const candidate = parsed[key];
      if (
        candidate &&
        typeof candidate.x === "number" &&
        typeof candidate.z === "number" &&
        typeof candidate.rotY === "number"
      ) {
        merged[key] = clampItemInsideRoom(key, candidate.x, candidate.z, candidate.rotY);
      }
    }
    return merged;
  } catch {
    return structuredClone(DEFAULT_LAYOUT);
  }
}

function saveLayout(layout: RoomLayout) {
  try {
    localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(layout));
  } catch {
    // ignore storage errors
  }
}

export const playerTelemetry = {
  x: -0.25,
  z: 0.05,
  yaw: 1.05,
  isMoving: false,
  moveSpeed: 0,
  turnRate: 0,
  turnCurvature: 0,
  tailLag: 0,
  walkPhase: 0,
  doorOpen: 0,
};

export const analogInput = {
  x: 0,
  y: 0,
};

export const cameraRigInput = {
  yaw: -1.15,
  pitch: 0.34,
};

export const relayoutDragOffset = {
  x: 0,
  z: 0,
};

export interface FocusVectors {
  camPos: THREE.Vector3;
  lookAt: THREE.Vector3;
}

interface RoomState {
  weather: WeatherMode;
  lampOn: boolean;
  ceilingLightOn: boolean;
  isPlayingMusic: boolean;
  cameraMode: CameraMode;
  prevCameraMode: CameraMode;
  isSitting: boolean;
  focus: FocusMode;
  focusVectors: FocusVectors | null;
  activeLetterId: string | null;
  activeTimelineIdx: number;
  calendarEventIdx: number;
  nearDesk: boolean;
  nearGuitar: boolean;
  nearMirror: boolean;
  nearWardrobe: boolean;
  guitarWiggleTrigger: number;
  characterId: CharacterId;
  wardrobeMenuOpen: boolean;

  // Relayout mode state
  isRelayoutMode: boolean;
  selectedItemId: LayoutItemId | null;
  draggingItemId: LayoutItemId | null;
  layout: RoomLayout;

  setWeather: (w: WeatherMode) => void;
  cycleWeather: () => void;
  toggleLamp: () => void;
  toggleCeilingLight: () => void;
  toggleMusic: () => void;
  toggleCameraMode: () => void;
  sitOnChair: () => void;
  standUp: () => void;
  setFocus: (focus: FocusMode, vectors?: FocusVectors | null) => void;
  exitFocus: () => void;
  openLetter: (id: string) => void;
  closeLetter: () => void;
  setActiveTimelineIdx: (idx: number) => void;
  setCalendarEventIdx: (idx: number) => void;
  setProximity: (flags: { nearDesk?: boolean; nearGuitar?: boolean; nearMirror?: boolean; nearWardrobe?: boolean }) => void;
  triggerGuitar: () => void;
  setCharacterId: (id: CharacterId) => void;
  openWardrobeMenu: () => void;
  closeWardrobeMenu: () => void;

  toggleRelayoutMode: () => void;
  selectItem: (id: LayoutItemId | null) => void;
  setDraggingItem: (id: LayoutItemId | null) => void;
  updateItemTransform: (id: LayoutItemId, patch: Partial<ItemTransform>) => void;
  resetLayout: () => void;
}

export const useRoomStore = create<RoomState>((set) => ({
  weather: "senja",
  lampOn: true,
  ceilingLightOn: true,
  isPlayingMusic: false,
  cameraMode: "third",
  prevCameraMode: "third",
  isSitting: false,
  focus: { type: "none" },
  focusVectors: null,
  activeLetterId: null,
  activeTimelineIdx: 4,
  calendarEventIdx: 0,
  nearDesk: false,
  nearGuitar: false,
  nearMirror: false,
  nearWardrobe: false,
  guitarWiggleTrigger: 0,
  characterId: loadSavedCharacter(),
  wardrobeMenuOpen: false,

  isRelayoutMode: false,
  selectedItemId: null,
  draggingItemId: null,
  layout: loadSavedLayout(),

  setWeather: (weather) => set({ weather }),
  cycleWeather: () =>
    set((s) => {
      const order: WeatherMode[] = ["senja", "malam", "hujan"];
      return { weather: order[(order.indexOf(s.weather) + 1) % order.length] };
    }),
  toggleLamp: () => set((s) => ({ lampOn: !s.lampOn })),
  toggleCeilingLight: () => set((s) => ({ ceilingLightOn: !s.ceilingLightOn })),
  toggleMusic: () => set((s) => ({ isPlayingMusic: !s.isPlayingMusic })),
  toggleCameraMode: () =>
    set((s) => ({
      cameraMode: s.cameraMode === "third" ? "first" : "third",
      isSitting: s.isSitting && s.cameraMode === "first" ? false : s.isSitting,
    })),
  sitOnChair: () =>
    set((s) => {
      const chair = s.layout.chair;
      // Chair faces local -Z rotated by chair.rotY
      cameraRigInput.yaw = chair.rotY;
      cameraRigInput.pitch = 0.16;
      playerTelemetry.x = chair.x;
      playerTelemetry.z = chair.z;
      playerTelemetry.yaw = chair.rotY + Math.PI;
      return {
        isSitting: true,
        prevCameraMode: s.isSitting ? s.prevCameraMode : s.cameraMode,
        cameraMode: "first",
        focus: { type: "none" },
        focusVectors: null,
      };
    }),
  standUp: () =>
    set((s) => {
      if (!s.isSitting) return s;
      const chair = s.layout.chair;
      // Step slightly behind/to the side of chair
      const backX = chair.x + Math.sin(chair.rotY) * 0.42;
      const backZ = chair.z + Math.cos(chair.rotY) * 0.42;
      const safe = resolvePlayerCollision(backX, backZ, playerTelemetry.doorOpen, s.layout);
      playerTelemetry.x = safe.x;
      playerTelemetry.z = safe.z;
      return {
        isSitting: false,
        cameraMode: s.prevCameraMode,
      };
    }),
  setFocus: (focus, focusVectors = null) => set({ focus, focusVectors }),
  exitFocus: () => set({ focus: { type: "none" }, focusVectors: null }),
  openLetter: (id) => set({ activeLetterId: id }),
  closeLetter: () => set({ activeLetterId: null }),
  setActiveTimelineIdx: (idx) => set({ activeTimelineIdx: idx }),
  setCalendarEventIdx: (idx) => set({ calendarEventIdx: idx }),
  setProximity: (flags) => set((s) => ({ ...s, ...flags })),
  triggerGuitar: () => set((s) => ({ guitarWiggleTrigger: s.guitarWiggleTrigger + 1 })),
  setCharacterId: (characterId) => {
    try {
      localStorage.setItem(CHARACTER_STORAGE_KEY, characterId);
    } catch {
      // ignore storage errors
    }
    set({ characterId, wardrobeMenuOpen: false });
  },
  openWardrobeMenu: () => set({ wardrobeMenuOpen: true, focus: { type: "none" }, focusVectors: null }),
  closeWardrobeMenu: () => set({ wardrobeMenuOpen: false }),

  toggleRelayoutMode: () =>
    set((s) => {
      const nextMode = !s.isRelayoutMode;
      if (!nextMode) {
        saveLayout(s.layout);
        // Ensure player isn't trapped inside newly moved furniture
        const safe = resolvePlayerCollision(
          playerTelemetry.x,
          playerTelemetry.z,
          playerTelemetry.doorOpen,
          s.layout
        );
        playerTelemetry.x = safe.x;
        playerTelemetry.z = safe.z;
      }
      return {
        isRelayoutMode: nextMode,
        selectedItemId: null,
        draggingItemId: null,
        isSitting: false,
        cameraMode: nextMode ? s.cameraMode : s.prevCameraMode,
        focus: { type: "none" },
        focusVectors: null,
        activeLetterId: null,
        wardrobeMenuOpen: false,
      };
    }),
  selectItem: (selectedItemId) => set({ selectedItemId }),
  setDraggingItem: (draggingItemId) => set({ draggingItemId }),
  updateItemTransform: (id, patch) =>
    set((s) => {
      const cur = s.layout[id];
      const clamped = clampItemInsideRoom(
        id,
        patch.x ?? cur.x,
        patch.z ?? cur.z,
        patch.rotY ?? cur.rotY
      );
      const nextLayout = { ...s.layout, [id]: clamped };
      saveLayout(nextLayout);
      return { layout: nextLayout };
    }),
  resetLayout: () =>
    set(() => {
      const fresh = structuredClone(DEFAULT_LAYOUT);
      saveLayout(fresh);
      return { layout: fresh, selectedItemId: null, draggingItemId: null };
    }),
}));
