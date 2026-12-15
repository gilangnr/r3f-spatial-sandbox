import { create } from "zustand";
import * as THREE from "three";

export type WeatherMode = "senja" | "malam" | "hujan";
export type CameraMode = "third" | "first";
export type FocusMode =
  | { type: "none" }
  | { type: "calendar" }
  | { type: "tablet" }
  | { type: "photo"; photoIdx: number }
  | { type: "mirror" };

// Shared high-frequency mutable telemetry (read at 60fps by Minimap & Mirror without React re-renders)
export const playerTelemetry = {
  x: -0.35,
  z: 0.25,
  yaw: 0.75,
  isMoving: false,
  walkPhase: 0,
  doorOpen: 0,
};

// Shared analog stick input vector (-1..1)
export const analogInput = {
  x: 0,
  y: 0,
};

// Shared camera orbit angles (yaw/pitch) modified by mouse/touch drag
export const cameraRigInput = {
  yaw: -0.55,
  pitch: 0.36,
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
  guitarWiggleTrigger: number;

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
  setProximity: (flags: { nearDesk?: boolean; nearGuitar?: boolean; nearMirror?: boolean }) => void;
  triggerGuitar: () => void;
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
  guitarWiggleTrigger: 0,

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
      cameraRigInput.yaw = -Math.PI / 2;
      cameraRigInput.pitch = 0.16;
      playerTelemetry.x = 1.83;
      playerTelemetry.z = -1.24;
      playerTelemetry.yaw = Math.PI / 2;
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
      playerTelemetry.x = 1.42;
      playerTelemetry.z = -1.24;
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
}));
