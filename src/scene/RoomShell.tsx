import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import {
  createBalconyTileTexture,
  createPlasterWallTexture,
  createRugTexture,
  createWoodPlankFloorTexture,
} from "../utils/textures";
import { playerTelemetry, useRoomStore } from "../store/useRoomStore";

export function RoomShell() {
  const cycleWeather = useRoomStore((s) => s.cycleWeather);
  const ceilingLightOn = useRoomStore((s) => s.ceilingLightOn);
  const toggleCeilingLight = useRoomStore((s) => s.toggleCeilingLight);
  const slidingDoorRef = useRef<THREE.Group>(null);

  const plasterTex = useMemo(() => createPlasterWallTexture(), []);
  const woodFloorTex = useMemo(() => createWoodPlankFloorTexture(), []);
  const balconyTileTex = useMemo(() => createBalconyTileTexture(), []);
  const rugTex = useMemo(() => createRugTexture(), []);

  const wallMat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: plasterTex, roughness: 0.9 }),
    [plasterTex]
  );
  const baseboardMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: 0x3b3531, roughness: 0.68 }),
    []
  );
  const frameMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: 0xebe6de, roughness: 0.45 }),
    []
  );
  const glassMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: 0xdbe9ff,
        transparent: true,
        opacity: 0.16,
        roughness: 0.08,
        metalness: 0.05,
      }),
    []
  );

  // Auto-open sliding door when player approaches (around x in [0.9, 2.5], z in [1.2, 2.9])
  useFrame((_, delta) => {
    const px = playerTelemetry.x;
    const pz = playerTelemetry.z;
    const nearDoor = px > 0.85 && px < 2.55 && pz > 1.15 && pz < 3.0;
    const targetOpen = nearDoor ? 1 : 0;
    playerTelemetry.doorOpen += (targetOpen - playerTelemetry.doorOpen) * Math.min(1, delta * 6);

    if (slidingDoorRef.current) {
      // Slide left behind the fixed glass/wall section (-0.98m)
      slidingDoorRef.current.position.x = 1.7 - playerTelemetry.doorOpen * 0.96;
    }
  });

  const H = 3.0;

  return (
    <group>
      {/* Interior Wood Plank Floor: x [-3.2, 3.2] (6.4m), z [-2.1, 2.1] (4.2m) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[6.4, 4.2]} />
        <meshStandardMaterial map={woodFloorTex} roughness={0.74} />
      </mesh>

      {/* Cozy woven rug near desk & center */}
      <RoundedBox args={[2.5, 0.012, 1.85]} radius={0.005} smoothness={2} position={[2.0, 0.006, -1.05]} receiveShadow>
        <meshStandardMaterial map={rugTex} roughness={0.96} />
      </RoundedBox>

      {/* L-Shaped Balcony Tiled Floor */}
      {/* Left strip: x [-4.5, -3.2] (1.3m), z [-2.1, 3.4] (5.5m) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-3.85, -0.015, 0.65]} receiveShadow>
        <planeGeometry args={[1.3, 5.5]} />
        <meshStandardMaterial map={balconyTileTex} roughness={0.82} />
      </mesh>
      {/* Bottom strip: x [-3.2, 3.3] (6.5m), z [2.1, 3.4] (1.3m) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.05, -0.015, 2.75]} receiveShadow>
        <planeGeometry args={[6.5, 1.3]} />
        <meshStandardMaterial map={balconyTileTex} roughness={0.82} />
      </mesh>
      {/* Balcony slab edge */}
      <mesh position={[-0.6, -0.1, 0.65]} receiveShadow>
        <boxGeometry args={[7.8, 0.16, 5.5]} />
        <meshStandardMaterial color="#8f8b84" roughness={0.9} />
      </mesh>

      {/* Outer Balcony Glass & Metal Railing */}
      {/* Left rail x = -4.46 */}
      <mesh position={[-4.46, 0.52, 0.65]}>
        <boxGeometry args={[0.03, 0.96, 5.45]} />
        <meshPhysicalMaterial color="#cce0f5" transparent opacity={0.22} roughness={0.1} />
      </mesh>
      <mesh position={[-4.46, 1.02, 0.65]} castShadow>
        <boxGeometry args={[0.055, 0.04, 5.5]} />
        <meshStandardMaterial color="#d9d6cf" metalness={0.3} roughness={0.4} />
      </mesh>
      {/* Bottom rail z = 3.36 */}
      <mesh position={[-0.6, 0.52, 3.36]}>
        <boxGeometry args={[7.75, 0.96, 0.03]} />
        <meshPhysicalMaterial color="#cce0f5" transparent opacity={0.22} roughness={0.1} />
      </mesh>
      <mesh position={[-0.6, 1.02, 3.36]} castShadow>
        <boxGeometry args={[7.8, 0.04, 0.055]} />
        <meshStandardMaterial color="#d9d6cf" metalness={0.3} roughness={0.4} />
      </mesh>
      {/* Right end rail x = 3.28, z [2.1, 3.4] */}
      <mesh position={[3.28, 0.52, 2.75]}>
        <boxGeometry args={[0.03, 0.96, 1.3]} />
        <meshPhysicalMaterial color="#cce0f5" transparent opacity={0.22} roughness={0.1} />
      </mesh>
      <mesh position={[3.28, 1.02, 2.75]}>
        <boxGeometry args={[0.055, 0.04, 1.32]} />
        <meshStandardMaterial color="#d9d6cf" metalness={0.3} roughness={0.4} />
      </mesh>
      {/* Balcony railing posts */}
      {[-4.46, -2.5, -0.5, 1.5, 3.28].map((px, i) => (
        <mesh key={`bpost-${i}`} position={[px, 0.5, 3.36]} castShadow>
          <boxGeometry args={[0.045, 1.02, 0.045]} />
          <meshStandardMaterial color="#c9c6bf" metalness={0.3} roughness={0.4} />
        </mesh>
      ))}
      {[-2.05, -0.25, 1.55].map((pz, i) => (
        <mesh key={`lpost-${i}`} position={[-4.46, 0.5, pz]} castShadow>
          <boxGeometry args={[0.045, 1.02, 0.045]} />
          <meshStandardMaterial color="#c9c6bf" metalness={0.3} roughness={0.4} />
        </mesh>
      ))}

      {/* ---- TOP WALL (z = -2.1) ---- */}
      <mesh position={[0, H / 2, -2.18]} material={wallMat} receiveShadow castShadow>
        <boxGeometry args={[6.7, H, 0.16]} />
      </mesh>
      <mesh position={[0, 0.055, -2.09]} material={baseboardMat} receiveShadow>
        <boxGeometry args={[6.42, 0.11, 0.025]} />
      </mesh>

      {/* ---- RIGHT WALL (x = +3.2) ---- */}
      <mesh position={[3.28, H / 2, 0]} material={wallMat} receiveShadow castShadow>
        <boxGeometry args={[0.16, H, 4.5]} />
      </mesh>
      <mesh position={[3.19, 0.055, 0]} material={baseboardMat} receiveShadow>
        <boxGeometry args={[0.025, 0.11, 4.22]} />
      </mesh>

      {/* ---- LEFT WALL (x = -3.2) WITH WINDOW OPENING z [-1.0, 0.2], y [1.0, 2.35] ---- */}
      <mesh position={[-3.28, 0.5, 0]} material={wallMat} receiveShadow castShadow>
        <boxGeometry args={[0.16, 1.0, 4.4]} />
      </mesh>
      <mesh position={[-3.28, 2.675, 0]} material={wallMat} receiveShadow castShadow>
        <boxGeometry args={[0.16, 0.65, 4.4]} />
      </mesh>
      <mesh position={[-3.28, 1.675, -1.6]} material={wallMat} receiveShadow castShadow>
        <boxGeometry args={[0.16, 1.35, 1.2]} />
      </mesh>
      <mesh position={[-3.28, 1.675, 1.2]} material={wallMat} receiveShadow castShadow>
        <boxGeometry args={[0.16, 1.35, 2.0]} />
      </mesh>
      <mesh position={[-3.19, 0.055, 0]} material={baseboardMat} receiveShadow>
        <boxGeometry args={[0.025, 0.11, 4.22]} />
      </mesh>

      {/* Left Window Frame & Clickable Glass */}
      <group position={[-3.22, 1.675, -0.4]} rotation={[0, Math.PI / 2, 0]} onClick={cycleWeather}>
        <RoundedBox args={[1.24, 0.055, 0.18]} radius={0.008} position={[0, -0.66, 0]} material={frameMat} />
        <RoundedBox args={[1.24, 0.055, 0.16]} radius={0.008} position={[0, 0.66, 0]} material={frameMat} />
        <RoundedBox args={[0.055, 1.35, 0.16]} radius={0.008} position={[-0.59, 0, 0]} material={frameMat} />
        <RoundedBox args={[0.055, 1.35, 0.16]} radius={0.008} position={[0.59, 0, 0]} material={frameMat} />
        <mesh position={[0, 0, 0]} castShadow material={frameMat}>
          <boxGeometry args={[0.024, 1.28, 0.05]} />
        </mesh>
        <mesh position={[0, 0, 0]} castShadow material={frameMat}>
          <boxGeometry args={[1.14, 0.024, 0.05]} />
        </mesh>
        <mesh material={glassMat}>
          <planeGeometry args={[1.14, 1.28]} />
        </mesh>
      </group>

      {/* ---- BOTTOM WALL (z = +2.1) WITH WINDOW x [-1.85, -0.55] & SLIDING DOOR x [1.15, 2.25] ---- */}
      {/* Left of bottom window: x [-3.28, -1.85] */}
      <mesh position={[-2.565, H / 2, 2.18]} material={wallMat} receiveShadow castShadow>
        <boxGeometry args={[1.43, H, 0.16]} />
      </mesh>
      {/* Under bottom window */}
      <mesh position={[-1.2, 0.5, 2.18]} material={wallMat} receiveShadow castShadow>
        <boxGeometry args={[1.3, 1.0, 0.16]} />
      </mesh>
      {/* Above bottom window */}
      <mesh position={[-1.2, 2.675, 2.18]} material={wallMat} receiveShadow castShadow>
        <boxGeometry args={[1.3, 0.65, 0.16]} />
      </mesh>
      {/* Between bottom window and sliding door: x [-0.55, 1.15] */}
      <mesh position={[0.3, H / 2, 2.18]} material={wallMat} receiveShadow castShadow>
        <boxGeometry args={[1.7, H, 0.16]} />
      </mesh>
      {/* Above sliding door: x [1.15, 2.25], y [2.22, 3.0] */}
      <mesh position={[1.7, 2.61, 2.18]} material={wallMat} receiveShadow castShadow>
        <boxGeometry args={[1.1, 0.78, 0.16]} />
      </mesh>
      {/* Right of sliding door: x [2.25, 3.36] */}
      <mesh position={[2.805, H / 2, 2.18]} material={wallMat} receiveShadow castShadow>
        <boxGeometry args={[1.11, H, 0.16]} />
      </mesh>

      {/* Bottom Baseboard segments */}
      <mesh position={[-1.025, 0.055, 2.09]} material={baseboardMat} receiveShadow>
        <boxGeometry args={[4.35, 0.11, 0.025]} />
      </mesh>
      <mesh position={[2.725, 0.055, 2.09]} material={baseboardMat} receiveShadow>
        <boxGeometry args={[0.95, 0.11, 0.025]} />
      </mesh>

      {/* Bottom Window Frame & Clickable Glass */}
      <group position={[-1.2, 1.675, 2.16]} onClick={cycleWeather}>
        <RoundedBox args={[1.34, 0.055, 0.18]} radius={0.008} position={[0, -0.66, 0]} material={frameMat} />
        <RoundedBox args={[1.34, 0.055, 0.16]} radius={0.008} position={[0, 0.66, 0]} material={frameMat} />
        <RoundedBox args={[0.055, 1.35, 0.16]} radius={0.008} position={[-0.64, 0, 0]} material={frameMat} />
        <RoundedBox args={[0.055, 1.35, 0.16]} radius={0.008} position={[0.64, 0, 0]} material={frameMat} />
        <mesh castShadow material={frameMat}>
          <boxGeometry args={[0.024, 1.28, 0.05]} />
        </mesh>
        <mesh castShadow material={frameMat}>
          <boxGeometry args={[1.24, 0.024, 0.05]} />
        </mesh>
        <mesh material={glassMat}>
          <planeGeometry args={[1.24, 1.28]} />
        </mesh>
      </group>

      {/* Sliding Door Frame & Animated Sliding Panel (x [1.15, 2.25], y [0, 2.22]) */}
      <mesh position={[1.7, 2.22, 2.16]} material={frameMat}>
        <boxGeometry args={[1.16, 0.05, 0.18]} />
      </mesh>
      <mesh position={[1.14, 1.11, 2.16]} material={frameMat}>
        <boxGeometry args={[0.05, 2.22, 0.18]} />
      </mesh>
      <mesh position={[2.26, 1.11, 2.16]} material={frameMat}>
        <boxGeometry args={[0.05, 2.22, 0.18]} />
      </mesh>
      {/* Sliding door track */}
      <mesh position={[1.22, 2.19, 2.09]}>
        <boxGeometry args={[2.1, 0.025, 0.04]} />
        <meshStandardMaterial color="#333338" metalness={0.6} roughness={0.35} />
      </mesh>

      {/* Animated Sliding Glass Door Leaf */}
      <group ref={slidingDoorRef} position={[1.7, 1.1, 2.12]}>
        <mesh position={[0, 1.07, 0]} material={frameMat} castShadow>
          <boxGeometry args={[1.08, 0.06, 0.045]} />
        </mesh>
        <mesh position={[0, -1.07, 0]} material={frameMat} castShadow>
          <boxGeometry args={[1.08, 0.06, 0.045]} />
        </mesh>
        <mesh position={[-0.51, 0, 0]} material={frameMat} castShadow>
          <boxGeometry args={[0.06, 2.16, 0.045]} />
        </mesh>
        <mesh position={[0.51, 0, 0]} material={frameMat} castShadow>
          <boxGeometry args={[0.06, 2.16, 0.045]} />
        </mesh>
        <mesh material={glassMat}>
          <planeGeometry args={[0.96, 2.08]} />
        </mesh>
        {/* Door handle */}
        <mesh position={[0.43, -0.05, -0.035]}>
          <boxGeometry args={[0.022, 0.22, 0.03]} />
          <meshStandardMaterial color="#2a2a2e" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>

      {/* ---- CEILING / PLAFON + RECESSED COVE TRAY + CEILING LAMP ---- */}
      <group>
        {/* Main top ceiling slab */}
        <mesh position={[0, H + 0.06, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.7, 0.12, 4.5]} />
          <meshStandardMaterial color="#ebe6dd" roughness={0.92} />
        </mesh>
        {/* Recessed drop-ceiling perimeter molding (plafon tray) */}
        <mesh position={[0, H - 0.04, -1.92]} receiveShadow>
          <boxGeometry args={[6.4, 0.08, 0.36]} />
          <meshStandardMaterial color="#e5dfd5" roughness={0.9} />
        </mesh>
        <mesh position={[0, H - 0.04, 1.92]} receiveShadow>
          <boxGeometry args={[6.4, 0.08, 0.36]} />
          <meshStandardMaterial color="#e5dfd5" roughness={0.9} />
        </mesh>
        <mesh position={[-3.02, H - 0.04, 0]} receiveShadow>
          <boxGeometry args={[0.36, 0.08, 3.48]} />
          <meshStandardMaterial color="#e5dfd5" roughness={0.9} />
        </mesh>
        <mesh position={[3.02, H - 0.04, 0]} receiveShadow>
          <boxGeometry args={[0.36, 0.08, 3.48]} />
          <meshStandardMaterial color="#e5dfd5" roughness={0.9} />
        </mesh>

        {/* Flush Modern Ceiling Lamp */}
        <group
          position={[0, H - 0.03, 0]}
          onClick={(e) => {
            e.stopPropagation();
            toggleCeilingLight();
          }}
        >
          <mesh castShadow>
            <cylinderGeometry args={[0.31, 0.32, 0.055, 32]} />
            <meshStandardMaterial color="#b89368" roughness={0.58} />
          </mesh>
          <mesh position={[0, -0.02, 0]}>
            <cylinderGeometry args={[0.26, 0.26, 0.03, 32]} />
            <meshStandardMaterial
              color="#fff6e6"
              emissive={ceilingLightOn ? "#ffefd1" : "#000000"}
              emissiveIntensity={ceilingLightOn ? 0.95 : 0}
              roughness={0.4}
            />
          </mesh>
          {ceilingLightOn && <pointLight position={[0, -0.22, 0]} color="#fff1da" intensity={3.4} distance={9.5} decay={1.2} />}
        </group>
      </group>

      {/* ---- WALL LIGHT SWITCH NEAR SLIDING DOOR (x: 0.98, y: 1.24, z: 2.09) ---- */}
      <group
        position={[0.98, 1.24, 2.09]}
        onClick={(e) => {
          e.stopPropagation();
          toggleCeilingLight();
        }}
      >
        <RoundedBox args={[0.1, 0.14, 0.02]} radius={0.006} smoothness={2} castShadow>
          <meshStandardMaterial color="#f2ede4" roughness={0.5} />
        </RoundedBox>
        <RoundedBox
          args={[0.044, 0.068, 0.024]}
          radius={0.004}
          smoothness={2}
          position={[0, 0, -0.008]}
          rotation={[ceilingLightOn ? -0.22 : 0.22, 0, 0]}
        >
          <meshStandardMaterial color="#e2dcd1" roughness={0.42} />
        </RoundedBox>
        {/* Subtle warm locator dot when ceiling light is off */}
        <mesh position={[0, 0.046, -0.011]}>
          <sphereGeometry args={[0.0045, 8, 8]} />
          <meshBasicMaterial color={ceilingLightOn ? "#6bb878" : "#ffb661"} />
        </mesh>
      </group>
    </group>
  );
}
