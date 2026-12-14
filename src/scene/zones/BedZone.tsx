import { useMemo } from "react";
import { MeshReflectorMaterial, RoundedBox } from "@react-three/drei";
import { createOakWoodTexture } from "../../utils/textures";
import { useRoomStore } from "../../store/useRoomStore";

export function BedZone() {
  const oakTex = useMemo(() => createOakWoodTexture(), []);
  const lampOn = useRoomStore((s) => s.lampOn);
  const toggleLamp = useRoomStore((s) => s.toggleLamp);
  const nearMirror = useRoomStore((s) => s.nearMirror);

  return (
    <group>
      {/* ---- BED (Top-Left: x [-3.12, -1.24], z [-2.02, -0.84]) ---- */}
      <group position={[-2.18, 0, -1.43]}>
        {/* Wooden bed frame */}
        <RoundedBox args={[1.88, 0.22, 1.18]} radius={0.022} smoothness={3} position={[0, 0.16, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={oakTex} roughness={0.62} />
        </RoundedBox>
        {/* Headboard against left wall */}
        <RoundedBox args={[0.08, 0.84, 1.2]} radius={0.02} smoothness={3} position={[-0.9, 0.42, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={oakTex} roughness={0.6} />
        </RoundedBox>
        {/* Footboard */}
        <RoundedBox args={[0.06, 0.46, 1.2]} radius={0.018} smoothness={3} position={[0.91, 0.23, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={oakTex} roughness={0.6} />
        </RoundedBox>
        {/* Soft mattress */}
        <RoundedBox args={[1.76, 0.2, 1.08]} radius={0.045} smoothness={4} position={[0, 0.34, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#f2ede4" roughness={0.88} />
        </RoundedBox>
        {/* Folded duvet/blanket on right 2/3 of bed */}
        <RoundedBox args={[1.18, 0.225, 1.12]} radius={0.055} smoothness={4} position={[0.29, 0.355, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#e6dfd2" roughness={0.92} />
        </RoundedBox>
        {/* Pillow on left */}
        <RoundedBox args={[0.38, 0.12, 0.64]} radius={0.045} smoothness={4} position={[-0.6, 0.47, 0]} rotation={[0, 0, -0.1]} castShadow>
          <meshStandardMaterial color="#faf7f0" roughness={0.85} />
        </RoundedBox>
      </group>

      {/* ---- ROUND WOODEN SIDE TABLE (Mid-Left: x -2.72, z -0.35) ---- */}
      <group position={[-2.72, 0, -0.35]}>
        <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.3, 0.3, 0.035, 28]} />
          <meshStandardMaterial map={oakTex} roughness={0.6} />
        </mesh>
        {[0, 1, 2].map((i) => {
          const ang = (i * Math.PI * 2) / 3;
          return (
            <mesh
              key={i}
              position={[Math.cos(ang) * 0.18, 0.24, Math.sin(ang) * 0.18]}
              rotation={[Math.sin(ang) * 0.12, 0, -Math.cos(ang) * 0.12]}
              castShadow
            >
              <cylinderGeometry args={[0.018, 0.014, 0.48, 10]} />
              <meshStandardMaterial map={oakTex} roughness={0.65} />
            </mesh>
          );
        })}
        {/* Small warm bedside lamp */}
        <group position={[0, 0.5, 0]} onClick={toggleLamp}>
          <mesh position={[0, 0.03, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.075, 0.06, 16]} />
            <meshStandardMaterial color="#d9d0c1" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.14, 0]} castShadow>
            <cylinderGeometry args={[0.085, 0.115, 0.14, 20]} />
            <meshStandardMaterial
              color="#f5e6cc"
              emissive={lampOn ? "#ffbe6b" : "#000000"}
              emissiveIntensity={lampOn ? 0.65 : 0}
              roughness={0.85}
            />
          </mesh>
          {lampOn && <pointLight color="#ffc982" intensity={1.3} distance={2.8} position={[0, 0.16, 0]} />}
        </group>
      </group>

      {/* ---- STANDING FULL-LENGTH MIRROR FACING ROOM CENTER (Bottom-Left) ---- */}
      <group position={[-2.56, 0, 1.24]} rotation={[0, Math.atan2(2.56, -1.24), 0]}>
        {/* Rear support stand */}
        <RoundedBox args={[0.42, 1.15, 0.03]} radius={0.008} position={[0, 0.58, -0.26]} rotation={[0.32, 0, 0]} castShadow>
          <meshStandardMaterial map={oakTex} roughness={0.62} />
        </RoundedBox>
        {/* Tilted mirror frame */}
        <group position={[0, 0.78, 0]} rotation={[-0.14, 0, 0]}>
          <RoundedBox args={[0.58, 1.44, 0.04]} radius={0.015} smoothness={3} castShadow receiveShadow>
            <meshStandardMaterial
              map={oakTex}
              roughness={0.58}
              emissive={nearMirror ? "#f0c987" : "#000000"}
              emissiveIntensity={nearMirror ? 0.12 : 0}
            />
          </RoundedBox>
          {/* Lightweight 256px live mirror reflection! */}
          <mesh position={[0, 0, 0.022]}>
            <planeGeometry args={[0.5, 1.35]} />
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
      </group>
    </group>
  );
}
