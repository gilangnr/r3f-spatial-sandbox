import { useMemo } from "react";
import { MeshReflectorMaterial, RoundedBox } from "@react-three/drei";
import { createOakWoodTexture } from "../../utils/textures";
import { useRoomStore } from "../../store/useRoomStore";
import { RelayoutItem } from "../RelayoutItem";

export function BedZone() {
  const oakTex = useMemo(() => createOakWoodTexture(), []);
  const lampOn = useRoomStore((s) => s.lampOn);
  const toggleLamp = useRoomStore((s) => s.toggleLamp);
  const nearMirror = useRoomStore((s) => s.nearMirror);
  const isRelayoutMode = useRoomStore((s) => s.isRelayoutMode);

  return (
    <group>
      {/* ---- BED ---- */}
      <RelayoutItem id="bed">
        <RoundedBox args={[1.56, 0.19, 0.84]} radius={0.02} smoothness={3} position={[0, 0.14, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={oakTex} roughness={0.62} />
        </RoundedBox>
        <RoundedBox args={[0.065, 0.72, 0.86]} radius={0.018} smoothness={3} position={[-0.75, 0.36, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={oakTex} roughness={0.6} />
        </RoundedBox>
        <RoundedBox args={[0.05, 0.38, 0.86]} radius={0.015} smoothness={3} position={[0.76, 0.19, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={oakTex} roughness={0.6} />
        </RoundedBox>
        <RoundedBox args={[1.46, 0.17, 0.76]} radius={0.04} smoothness={4} position={[0, 0.29, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#f2ede4" roughness={0.88} />
        </RoundedBox>
        <RoundedBox args={[0.98, 0.19, 0.8]} radius={0.045} smoothness={4} position={[0.24, 0.305, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#e6dfd2" roughness={0.92} />
        </RoundedBox>
        <RoundedBox args={[0.32, 0.1, 0.5]} radius={0.04} smoothness={4} position={[-0.49, 0.4, 0]} rotation={[0, 0, -0.1]} castShadow>
          <meshStandardMaterial color="#faf7f0" roughness={0.85} />
        </RoundedBox>
      </RelayoutItem>

      {/* ---- ROUND WOODEN SIDE TABLE ---- */}
      <RelayoutItem id="sideTable">
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.21, 0.21, 0.03, 24]} />
          <meshStandardMaterial map={oakTex} roughness={0.6} />
        </mesh>
        {[0, 1, 2].map((i) => {
          const ang = (i * Math.PI * 2) / 3;
          return (
            <mesh
              key={i}
              position={[Math.cos(ang) * 0.125, 0.21, Math.sin(ang) * 0.125]}
              rotation={[Math.sin(ang) * 0.12, 0, -Math.cos(ang) * 0.12]}
              castShadow
            >
              <cylinderGeometry args={[0.015, 0.012, 0.42, 10]} />
              <meshStandardMaterial map={oakTex} roughness={0.65} />
            </mesh>
          );
        })}
        <group
          position={[0, 0.435, 0]}
          onClick={(e) => {
            if (isRelayoutMode) return;
            e.stopPropagation();
            toggleLamp();
          }}
        >
          <mesh position={[0, 0.025, 0]} castShadow>
            <cylinderGeometry args={[0.048, 0.06, 0.05, 16]} />
            <meshStandardMaterial color="#d9d0c1" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.115, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.095, 0.115, 20]} />
            <meshStandardMaterial
              color="#f5e6cc"
              emissive={lampOn ? "#ffbe6b" : "#000000"}
              emissiveIntensity={lampOn ? 0.65 : 0}
              roughness={0.85}
            />
          </mesh>
          {lampOn && <pointLight color="#ffc982" intensity={1.1} distance={2.4} position={[0, 0.14, 0]} />}
        </group>
      </RelayoutItem>

      {/* ---- STANDING FULL-LENGTH MIRROR ---- */}
      <RelayoutItem id="mirror">
        <RoundedBox args={[0.34, 0.96, 0.024]} radius={0.006} position={[0, 0.48, -0.2]} rotation={[0.32, 0, 0]} castShadow>
          <meshStandardMaterial map={oakTex} roughness={0.62} />
        </RoundedBox>
        <group position={[0, 0.65, 0]} rotation={[-0.14, 0, 0]}>
          <RoundedBox args={[0.45, 1.2, 0.034]} radius={0.012} smoothness={3} castShadow receiveShadow>
            <meshStandardMaterial
              map={oakTex}
              roughness={0.58}
              emissive={nearMirror && !isRelayoutMode ? "#f0c987" : "#000000"}
              emissiveIntensity={nearMirror && !isRelayoutMode ? 0.12 : 0}
            />
          </RoundedBox>
          <mesh position={[0, 0, 0.019]}>
            <planeGeometry args={[0.38, 1.12]} />
            <MeshReflectorMaterial
              mirror={0.78}
              resolution={256}
              mixBlur={0}
              mixStrength={1}
              roughness={0.08}
              metalness={0.12}
              color="#dce4eb"
              depthScale={0}
              minDepthThreshold={0.4}
              maxDepthThreshold={1.4}
            />
          </mesh>
        </group>
      </RelayoutItem>
    </group>
  );
}
