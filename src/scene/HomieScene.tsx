import { useEffect } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { useRoomStore } from "../store/useRoomStore";
import { PlayerController } from "./PlayerController";
import { RelayoutDragSystem } from "./RelayoutDragSystem";
import { RoomShell } from "./RoomShell";
import { WeatherFX } from "./WeatherFX";
import { BedZone } from "./zones/BedZone";
import { DeskZone } from "./zones/DeskZone";
import { RoomProps } from "./zones/RoomProps";

function LocalEnvironment() {
  const { gl, scene } = useThree();
  const weather = useRoomStore((s) => s.weather);

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    return () => {
      scene.environment = null;
      envTex.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  useEffect(() => {
    scene.environmentIntensity = weather === "senja" ? 0.3 : weather === "malam" ? 0.18 : 0.22;
  }, [weather, scene]);

  return null;
}

export function HomieScene() {
  const exitFocus = useRoomStore((s) => s.exitFocus);
  const selectItem = useRoomStore((s) => s.selectItem);

  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ fov: 58, near: 0.04, far: 45, position: [-0.85, 1.42, 0.92] }}
      gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.12 }}
      onPointerMissed={() => {
        const s = useRoomStore.getState();
        if (s.isRelayoutMode) {
          selectItem(null);
        } else if (s.focus.type !== "none") {
          exitFocus();
        }
      }}
    >
      <LocalEnvironment />
      <WeatherFX />
      <RoomShell />
      <BedZone />
      <RoomProps />
      <DeskZone />
      <PlayerController />
      <RelayoutDragSystem />
    </Canvas>
  );
}
