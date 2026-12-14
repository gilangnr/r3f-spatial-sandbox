import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useRoomStore } from "../store/useRoomStore";

export function WeatherFX() {
  const weather = useRoomStore((s) => s.weather);
  const rainRef = useRef<THREE.Points>(null);

  const skyConfig = useMemo(() => {
    if (weather === "senja") {
      return {
        bg: "#2d1f2b",
        hemiSky: "#ffdcc0",
        hemiGround: "#4f3b2e",
        hemiInt: 0.78,
        ambInt: 0.34,
        sunColor: "#ffc282",
        sunInt: 2.35,
        sunPos: [-6.5, 3.8, 3.2] as [number, number, number],
      };
    }
    if (weather === "malam") {
      return {
        bg: "#0b1224",
        hemiSky: "#6f8ec9",
        hemiGround: "#282226",
        hemiInt: 0.48,
        ambInt: 0.2,
        sunColor: "#7ea2eb",
        sunInt: 0.9,
        sunPos: [-6.0, 5.2, 4.5] as [number, number, number],
      };
    }
    return {
      bg: "#1b2636",
      hemiSky: "#8ba3c7",
      hemiGround: "#2d2a2d",
      hemiInt: 0.56,
      ambInt: 0.24,
      sunColor: "#8caad4",
      sunInt: 1.05,
      sunPos: [-5.5, 4.5, 4.0] as [number, number, number],
    };
  }, [weather]);

  // 3D Starfield outside for Malam mode
  const starGeo = useMemo(() => {
    const pts: number[] = [];
    for (let i = 0; i < 240; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.45;
      const r = 18;
      pts.push(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi) + 2,
        r * Math.sin(phi) * Math.sin(theta)
      );
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);

  // 3D Rain particles outside over the balcony
  const rainGeo = useMemo(() => {
    const count = 420;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Spread outside left & bottom balcony
      const inBottom = i % 2 === 0;
      arr[i * 3] = inBottom ? -5.5 + Math.random() * 10 : -5.8 + Math.random() * 2.4;
      arr[i * 3 + 1] = Math.random() * 5.2;
      arr[i * 3 + 2] = inBottom ? 2.25 + Math.random() * 3.2 : -3.0 + Math.random() * 6.5;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return g;
  }, []);

  useFrame((_, delta) => {
    if (weather === "hujan" && rainRef.current) {
      const posAttr = rainRef.current.geometry.getAttribute("position") as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1] -= delta * 7.5;
        if (arr[i + 1] < -0.1) {
          arr[i + 1] = 5.0;
        }
      }
      posAttr.needsUpdate = true;
    }
  });

  return (
    <>
      <color attach="background" args={[skyConfig.bg]} />
      <hemisphereLight args={[skyConfig.hemiSky, skyConfig.hemiGround, skyConfig.hemiInt]} />
      <ambientLight intensity={skyConfig.ambInt} />

      <directionalLight
        color={skyConfig.sunColor}
        intensity={skyConfig.sunInt}
        position={skyConfig.sunPos}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={0.5}
        shadow-camera-far={20}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-bias={-0.0005}
      />

      {/* Crescent moon / setting sun glow sphere outside */}
      {weather === "senja" && (
        <mesh position={[-11, 3.2, 6]}>
          <sphereGeometry args={[1.1, 24, 24]} />
          <meshBasicMaterial color="#ffb86b" />
        </mesh>
      )}
      {weather === "malam" && (
        <>
          <mesh position={[-10, 6.2, 6.5]}>
            <sphereGeometry args={[0.75, 24, 24]} />
            <meshBasicMaterial color="#fff3cf" />
          </mesh>
          <points geometry={starGeo}>
            <pointsMaterial color="#fff8e3" size={0.09} sizeAttenuation transparent opacity={0.85} />
          </points>
        </>
      )}

      {weather === "hujan" && (
        <points ref={rainRef} geometry={rainGeo}>
          <pointsMaterial color="#b9d4f7" size={0.045} sizeAttenuation transparent opacity={0.62} />
        </points>
      )}
    </>
  );
}
