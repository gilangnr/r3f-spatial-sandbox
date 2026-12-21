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
  const isRelayoutMode = useRoomStore((s) => s.isRelayoutMode);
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

  // Auto-open sliding door when player approaches (x in [0.35, 1.28], z in [0.55, 1.75])
  useFrame((_, delta) => {
    const px = playerTelemetry.x;
    const pz = playerTelemetry.z;
    const nearDoor = px > 0.35 && px < 1.28 && pz > 0.55 && pz < 1.75;
    const targetOpen = nearDoor ? 1 : 0;
    playerTelemetry.doorOpen += (targetOpen - playerTelemetry.doorOpen) * Math.min(1, delta * 6);

    if (slidingDoorRef.current) {
      slidingDoorRef.current.position.x = 0.8 - playerTelemetry.doorOpen * 0.6;
    }
  });

  // Interior: 290cm x 220cm -> x [-1.45, +1.45], z [-1.10, +1.10], height 2.65m
  const H = 2.65;

  return (
    <group>
      {/* Interior Wood Plank Floor: 2.90m x 2.20m */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[2.9, 2.2]} />
        <meshStandardMaterial map={woodFloorTex} roughness={0.74} />
      </mesh>

      {/* Cozy woven rug near desk & center */}
      <RoundedBox args={[1.45, 0.01, 1.18]} radius={0.004} smoothness={2} position={[0.72, 0.005, -0.45]} receiveShadow>
        <meshStandardMaterial map={rugTex} roughness={0.96} />
      </RoundedBox>

      {/* L-Shaped Balcony Tiled Floor (proportionally ~0.95m terrace around left & bottom) */}
      {/* Left strip: x [-2.40, -1.45] (0.95m), z [-1.10, +2.05] (3.15m) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-1.925, -0.015, 0.475]} receiveShadow>
        <planeGeometry args={[0.95, 3.15]} />
        <meshStandardMaterial map={balconyTileTex} roughness={0.82} />
      </mesh>
      {/* Bottom strip: x [-1.45, +1.50] (2.95m), z [+1.10, +2.05] (0.95m) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.025, -0.015, 1.575]} receiveShadow>
        <planeGeometry args={[2.95, 0.95]} />
        <meshStandardMaterial map={balconyTileTex} roughness={0.82} />
      </mesh>
      {/* Balcony slab */}
      <mesh position={[-0.45, -0.09, 0.475]} receiveShadow>
        <boxGeometry args={[3.9, 0.14, 3.15]} />
        <meshStandardMaterial color="#8f8b84" roughness={0.9} />
      </mesh>

      {/* Outer Balcony Glass & Metal Railing */}
      <mesh position={[-2.38, 0.48, 0.475]}>
        <boxGeometry args={[0.025, 0.88, 3.1]} />
        <meshPhysicalMaterial color="#cce0f5" transparent opacity={0.22} roughness={0.1} />
      </mesh>
      <mesh position={[-2.38, 0.94, 0.475]} castShadow>
        <boxGeometry args={[0.05, 0.036, 3.15]} />
        <meshStandardMaterial color="#d9d6cf" metalness={0.3} roughness={0.4} />
      </mesh>

      <mesh position={[-0.45, 0.48, 2.02]}>
        <boxGeometry args={[3.86, 0.88, 0.025]} />
        <meshPhysicalMaterial color="#cce0f5" transparent opacity={0.22} roughness={0.1} />
      </mesh>
      <mesh position={[-0.45, 0.94, 2.02]} castShadow>
        <boxGeometry args={[3.9, 0.036, 0.05]} />
        <meshStandardMaterial color="#d9d6cf" metalness={0.3} roughness={0.4} />
      </mesh>

      <mesh position={[1.48, 0.48, 1.575]}>
        <boxGeometry args={[0.025, 0.88, 0.95]} />
        <meshPhysicalMaterial color="#cce0f5" transparent opacity={0.22} roughness={0.1} />
      </mesh>
      <mesh position={[1.48, 0.94, 1.575]}>
        <boxGeometry args={[0.05, 0.036, 0.96]} />
        <meshStandardMaterial color="#d9d6cf" metalness={0.3} roughness={0.4} />
      </mesh>

      {/* Balcony railing posts */}
      {[-2.38, -1.1, 0.2, 1.48].map((px, i) => (
        <mesh key={`bpost-${i}`} position={[px, 0.47, 2.02]} castShadow>
          <boxGeometry args={[0.04, 0.94, 0.04]} />
          <meshStandardMaterial color="#c9c6bf" metalness={0.3} roughness={0.4} />
        </mesh>
      ))}
      {[-1.08, 0.0, 1.05].map((pz, i) => (
        <mesh key={`lpost-${i}`} position={[-2.38, 0.47, pz]} castShadow>
          <boxGeometry args={[0.04, 0.94, 0.04]} />
          <meshStandardMaterial color="#c9c6bf" metalness={0.3} roughness={0.4} />
        </mesh>
      ))}

      {/* ---- TOP WALL (z = -1.10) ---- */}
      <mesh position={[0, H / 2, -1.16]} material={wallMat} receiveShadow castShadow>
        <boxGeometry args={[3.14, H, 0.12]} />
      </mesh>
      <mesh position={[0, 0.045, -1.09]} material={baseboardMat} receiveShadow>
        <boxGeometry args={[2.92, 0.09, 0.02]} />
      </mesh>

      {/* ---- RIGHT WALL (x = +1.45) ---- */}
      <mesh position={[1.51, H / 2, 0]} material={wallMat} receiveShadow castShadow>
        <boxGeometry args={[0.12, H, 2.44]} />
      </mesh>
      <mesh position={[1.44, 0.045, 0]} material={baseboardMat} receiveShadow>
        <boxGeometry args={[0.02, 0.09, 2.22]} />
      </mesh>

      {/* ---- LEFT WALL (x = -1.45) WITH WINDOW z [-0.35, +0.45], y [0.95, 2.15] ---- */}
      <mesh position={[-1.51, 0.475, 0]} material={wallMat} receiveShadow castShadow>
        <boxGeometry args={[0.12, 0.95, 2.44]} />
      </mesh>
      <mesh position={[-1.51, 2.4, 0]} material={wallMat} receiveShadow castShadow>
        <boxGeometry args={[0.12, 0.5, 2.44]} />
      </mesh>
      <mesh position={[-1.51, 1.55, -0.785]} material={wallMat} receiveShadow castShadow>
        <boxGeometry args={[0.12, 1.2, 0.87]} />
      </mesh>
      <mesh position={[-1.51, 1.55, 0.835]} material={wallMat} receiveShadow castShadow>
        <boxGeometry args={[0.12, 1.2, 0.77]} />
      </mesh>
      <mesh position={[-1.44, 0.045, 0]} material={baseboardMat} receiveShadow>
        <boxGeometry args={[0.02, 0.09, 2.22]} />
      </mesh>

      {/* Left Window Frame & Clickable Glass */}
      <group position={[-1.47, 1.55, 0.05]} rotation={[0, Math.PI / 2, 0]} onClick={cycleWeather}>
        <RoundedBox args={[0.84, 0.045, 0.14]} radius={0.006} position={[0, -0.6, 0]} material={frameMat} />
        <RoundedBox args={[0.84, 0.045, 0.13]} radius={0.006} position={[0, 0.6, 0]} material={frameMat} />
        <RoundedBox args={[0.045, 1.24, 0.13]} radius={0.006} position={[-0.4, 0, 0]} material={frameMat} />
        <RoundedBox args={[0.045, 1.24, 0.13]} radius={0.006} position={[0.4, 0, 0]} material={frameMat} />
        <mesh castShadow material={frameMat}>
          <boxGeometry args={[0.02, 1.16, 0.04]} />
        </mesh>
        <mesh castShadow material={frameMat}>
          <boxGeometry args={[0.76, 0.02, 0.04]} />
        </mesh>
        <mesh material={glassMat}>
          <planeGeometry args={[0.76, 1.16]} />
        </mesh>
      </group>

      {/* ---- BOTTOM WALL (z = +1.10) WITH WINDOW x [-1.02, -0.32] & SLIDING DOOR x [0.48, 1.12] ---- */}
      <mesh position={[-1.295, H / 2, 1.16]} material={wallMat} receiveShadow castShadow>
        <boxGeometry args={[0.55, H, 0.12]} />
      </mesh>
      <mesh position={[-0.67, 0.475, 1.16]} material={wallMat} receiveShadow castShadow>
        <boxGeometry args={[0.7, 0.95, 0.12]} />
      </mesh>
      <mesh position={[-0.67, 2.4, 1.16]} material={wallMat} receiveShadow castShadow>
        <boxGeometry args={[0.7, 0.5, 0.12]} />
      </mesh>
      <mesh position={[0.08, H / 2, 1.16]} material={wallMat} receiveShadow castShadow>
        <boxGeometry args={[0.8, H, 0.12]} />
      </mesh>
      <mesh position={[0.8, 2.365, 1.16]} material={wallMat} receiveShadow castShadow>
        <boxGeometry args={[0.64, 0.57, 0.12]} />
      </mesh>
      <mesh position={[1.345, H / 2, 1.16]} material={wallMat} receiveShadow castShadow>
        <boxGeometry args={[0.45, H, 0.12]} />
      </mesh>

      {/* Bottom Baseboard segments */}
      <mesh position={[-0.485, 0.045, 1.09]} material={baseboardMat} receiveShadow>
        <boxGeometry args={[1.93, 0.09, 0.02]} />
      </mesh>
      <mesh position={[1.285, 0.045, 1.09]} material={baseboardMat} receiveShadow>
        <boxGeometry args={[0.33, 0.09, 0.02]} />
      </mesh>

      {/* Bottom Window Frame & Clickable Glass */}
      <group position={[-0.67, 1.55, 1.15]} onClick={cycleWeather}>
        <RoundedBox args={[0.74, 0.045, 0.14]} radius={0.006} position={[0, -0.6, 0]} material={frameMat} />
        <RoundedBox args={[0.74, 0.045, 0.13]} radius={0.006} position={[0, 0.6, 0]} material={frameMat} />
        <RoundedBox args={[0.045, 1.24, 0.13]} radius={0.006} position={[-0.35, 0, 0]} material={frameMat} />
        <RoundedBox args={[0.045, 1.24, 0.13]} radius={0.006} position={[0.35, 0, 0]} material={frameMat} />
        <mesh castShadow material={frameMat}>
          <boxGeometry args={[0.02, 1.16, 0.04]} />
        </mesh>
        <mesh castShadow material={frameMat}>
          <boxGeometry args={[0.66, 0.02, 0.04]} />
        </mesh>
        <mesh material={glassMat}>
          <planeGeometry args={[0.66, 1.16]} />
        </mesh>
      </group>

      {/* Sliding Door Frame & Animated Panel (x [0.48, 1.12], y [0, 2.08]) */}
      <mesh position={[0.8, 2.08, 1.15]} material={frameMat}>
        <boxGeometry args={[0.68, 0.045, 0.14]} />
      </mesh>
      <mesh position={[0.47, 1.04, 1.15]} material={frameMat}>
        <boxGeometry args={[0.045, 2.08, 0.14]} />
      </mesh>
      <mesh position={[1.13, 1.04, 1.15]} material={frameMat}>
        <boxGeometry args={[0.045, 2.08, 0.14]} />
      </mesh>
      <mesh position={[0.5, 2.06, 1.09]}>
        <boxGeometry args={[1.26, 0.022, 0.032]} />
        <meshStandardMaterial color="#333338" metalness={0.6} roughness={0.35} />
      </mesh>

      {/* Animated Sliding Glass Door Leaf */}
      <group ref={slidingDoorRef} position={[0.8, 1.03, 1.12]}>
        <mesh position={[0, 1.01, 0]} material={frameMat} castShadow>
          <boxGeometry args={[0.64, 0.05, 0.038]} />
        </mesh>
        <mesh position={[0, -1.01, 0]} material={frameMat} castShadow>
          <boxGeometry args={[0.64, 0.05, 0.038]} />
        </mesh>
        <mesh position={[-0.295, 0, 0]} material={frameMat} castShadow>
          <boxGeometry args={[0.05, 2.02, 0.038]} />
        </mesh>
        <mesh position={[0.295, 0, 0]} material={frameMat} castShadow>
          <boxGeometry args={[0.05, 2.02, 0.038]} />
        </mesh>
        <mesh material={glassMat}>
          <planeGeometry args={[0.54, 1.96]} />
        </mesh>
        <mesh position={[0.23, -0.04, -0.028]}>
          <boxGeometry args={[0.018, 0.18, 0.024]} />
          <meshStandardMaterial color="#2a2a2e" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>

      {/* ---- CEILING / PLAFON (2.90m x 2.20m) + COVE TRAY + CEILING LAMP (Hidden in Top-Down Relayout) ---- */}
      <group visible={!isRelayoutMode}>
        <mesh position={[0, H + 0.05, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.14, 0.1, 2.44]} />
          <meshStandardMaterial color="#ebe6dd" roughness={0.92} />
        </mesh>
        <mesh position={[0, H - 0.035, -0.98]} receiveShadow>
          <boxGeometry args={[2.9, 0.07, 0.24]} />
          <meshStandardMaterial color="#e5dfd5" roughness={0.9} />
        </mesh>
        <mesh position={[0, H - 0.035, 0.98]} receiveShadow>
          <boxGeometry args={[2.9, 0.07, 0.24]} />
          <meshStandardMaterial color="#e5dfd5" roughness={0.9} />
        </mesh>
        <mesh position={[-1.33, H - 0.035, 0]} receiveShadow>
          <boxGeometry args={[0.24, 0.07, 1.72]} />
          <meshStandardMaterial color="#e5dfd5" roughness={0.9} />
        </mesh>
        <mesh position={[1.33, H - 0.035, 0]} receiveShadow>
          <boxGeometry args={[0.24, 0.07, 1.72]} />
          <meshStandardMaterial color="#e5dfd5" roughness={0.9} />
        </mesh>

        {/* Flush Modern Ceiling Lamp */}
        <group
          position={[0, H - 0.025, 0]}
          onClick={(e) => {
            e.stopPropagation();
            toggleCeilingLight();
          }}
        >
          <mesh castShadow>
            <cylinderGeometry args={[0.24, 0.25, 0.048, 32]} />
            <meshStandardMaterial color="#b89368" roughness={0.58} />
          </mesh>
          <mesh position={[0, -0.018, 0]}>
            <cylinderGeometry args={[0.2, 0.2, 0.026, 32]} />
            <meshStandardMaterial
              color="#fff6e6"
              emissive={ceilingLightOn ? "#ffefd1" : "#000000"}
              emissiveIntensity={ceilingLightOn ? 0.95 : 0}
              roughness={0.4}
            />
          </mesh>
          {ceilingLightOn && <pointLight position={[0, -0.2, 0]} color="#fff1da" intensity={2.6} distance={7.0} decay={1.2} />}
        </group>
      </group>

      {/* ---- WALL LIGHT SWITCH NEAR SLIDING DOOR (x: 0.41, y: 1.18, z: 1.09) ---- */}
      <group
        position={[0.41, 1.18, 1.09]}
        onClick={(e) => {
          e.stopPropagation();
          toggleCeilingLight();
        }}
      >
        <RoundedBox args={[0.085, 0.12, 0.018]} radius={0.005} smoothness={2} castShadow>
          <meshStandardMaterial color="#f2ede4" roughness={0.5} />
        </RoundedBox>
        <RoundedBox
          args={[0.038, 0.058, 0.02]}
          radius={0.004}
          smoothness={2}
          position={[0, 0, -0.007]}
          rotation={[ceilingLightOn ? -0.22 : 0.22, 0, 0]}
        >
          <meshStandardMaterial color="#e2dcd1" roughness={0.42} />
        </RoundedBox>
        <mesh position={[0, 0.038, -0.01]}>
          <sphereGeometry args={[0.004, 8, 8]} />
          <meshBasicMaterial color={ceilingLightOn ? "#6bb878" : "#ffb661"} />
        </mesh>
      </group>
    </group>
  );
}
