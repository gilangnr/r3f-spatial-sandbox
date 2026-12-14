# r3f-spatial-sandbox

Interactive 3D spatial room sandbox built with **React**, **TypeScript**, **Three.js**, **React Three Fiber (R3F)**, **Drei**, and **Zustand**.

## Features

- Full bedroom + L-shaped balcony floorplan with procedural textures, rounded geometries, and real-time shadows
- Third-person & first-person character controller (WASD / Arrow keys + mobile virtual analog joystick) with AABB collision & auto-opening balcony sliding door
- Live standing mirror reflection (`MeshReflectorMaterial`), 2D GTA-style minimap, dynamic weather/lighting (`Senja`, `Malam`, `Hujan`), and Web Audio synth (vinyl player + acoustic guitar)
- Interactive desk setup with sit-in-chair first-person mode, spatial camera focus on tablet timeline, spiral countdown calendar, wire-grid polaroids, and letter modals

## Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```
