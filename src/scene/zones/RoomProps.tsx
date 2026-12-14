import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { createOakWoodTexture, makeRoundedRectShape } from "../../utils/textures";
import { strumAcousticGuitar } from "../../utils/audio";
import { useRoomStore } from "../../store/useRoomStore";

export function RoomProps() {
  const oakTex = useMemo(() => createOakWoodTexture(), []);
  const nearGuitar = useRoomStore((s) => s.nearGuitar);
  const guitarWiggleTrigger = useRoomStore((s) => s.guitarWiggleTrigger);
  const triggerGuitar = useRoomStore((s) => s.triggerGuitar);

  const guitarRef = useRef<THREE.Group>(null);
  const wiggleAmp = useRef(0);
  const lastTrigger = useRef(0);

  const hourRef = useRef<THREE.Group>(null);
  const minRef = useRef<THREE.Group>(null);
  const secRef = useRef<THREE.Group>(null);

  // Acoustic guitar extruded body shape
  const guitarBodyGeo = useMemo(() => {
    const gShape = new THREE.Shape();
    gShape.moveTo(0, -0.22);
    gShape.bezierCurveTo(0.21, -0.22, 0.24, -0.02, 0.14, 0.05);
    gShape.bezierCurveTo(0.1, 0.08, 0.14, 0.14, 0.17, 0.22);
    gShape.bezierCurveTo(0.18, 0.31, 0.08, 0.36, 0, 0.36);
    gShape.bezierCurveTo(-0.08, 0.36, -0.18, 0.31, -0.17, 0.22);
    gShape.bezierCurveTo(-0.14, 0.14, -0.1, 0.08, -0.14, 0.05);
    gShape.bezierCurveTo(-0.24, -0.02, -0.21, -0.22, 0, -0.22);
    return new THREE.ExtrudeGeometry(gShape, {
      depth: 0.095,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 4,
    });
  }, []);

  const squircleGeo = useMemo(() => {
    const s = makeRoundedRectShape(0.42, 0.42, 0.13);
    return new THREE.ExtrudeGeometry(s, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 4,
    });
  }, []);

  const squircleFaceGeo = useMemo(() => new THREE.ShapeGeometry(makeRoundedRectShape(0.38, 0.38, 0.115)), []);

  useFrame((state) => {
    // Real-time wall clock
    const now = new Date();
    const sec = now.getSeconds() + now.getMilliseconds() / 1000;
    const min = now.getMinutes() + sec / 60;
    const hr = (now.getHours() % 12) + min / 60;
    if (secRef.current) secRef.current.rotation.z = -(sec / 60) * Math.PI * 2;
    if (minRef.current) minRef.current.rotation.z = -(min / 60) * Math.PI * 2;
    if (hourRef.current) hourRef.current.rotation.z = -(hr / 12) * Math.PI * 2;

    if (guitarWiggleTrigger !== lastTrigger.current) {
      lastTrigger.current = guitarWiggleTrigger;
      wiggleAmp.current = 1;
    }
    if (guitarRef.current) {
      if (wiggleAmp.current > 0.01) {
        guitarRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 32) * 0.022 * wiggleAmp.current;
        wiggleAmp.current *= 0.92;
      } else {
        guitarRef.current.rotation.z = 0;
      }
    }
  });

  return (
    <group>
      {/* ---- TALL WARDROBE / LEMARI BAJU (Bottom-Center: x 0.32, z 1.82) ---- */}
      <group position={[0.32, 0, 1.82]}>
        {/* Main cabinet body */}
        <RoundedBox args={[0.94, 1.86, 0.48]} radius={0.02} smoothness={3} position={[0, 0.94, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={oakTex} roughness={0.62} />
        </RoundedBox>
        {/* Top crown trim */}
        <RoundedBox args={[0.98, 0.045, 0.52]} radius={0.012} smoothness={2} position={[0, 1.88, -0.01]} castShadow>
          <meshStandardMaterial map={oakTex} roughness={0.58} />
        </RoundedBox>
        {/* Plinth base */}
        <RoundedBox args={[0.9, 0.08, 0.44]} radius={0.01} position={[0, 0.04, 0]}>
          <meshStandardMaterial color="#4a3322" roughness={0.7} />
        </RoundedBox>
        {/* Two tall wardrobe doors facing into the room (-Z) */}
        {[-0.228, 0.228].map((dx, idx) => (
          <group key={idx} position={[dx, 0.98, -0.242]}>
            <RoundedBox args={[0.438, 1.72, 0.02]} radius={0.006} smoothness={2} castShadow>
              <meshStandardMaterial map={oakTex} roughness={0.56} />
            </RoundedBox>
            {/* Vertical handles near center seam */}
            <RoundedBox
              args={[0.016, 0.22, 0.028]}
              radius={0.005}
              position={[idx === 0 ? 0.175 : -0.175, 0.04, -0.016]}
            >
              <meshStandardMaterial color="#2a2a2e" metalness={0.65} roughness={0.32} />
            </RoundedBox>
          </group>
        ))}
      </group>

      {/* ---- WOVEN LAUNDRY BASKET (Bottom-Right: x 2.72, z 1.64) ---- */}
      <group position={[2.72, 0, 1.64]}>
        <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.25, 0.2, 0.6, 20]} />
          <meshStandardMaterial color="#b89364" roughness={0.92} />
        </mesh>
        <mesh position={[0, 0.6, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.245, 0.022, 10, 24]} />
          <meshStandardMaterial color="#a68152" roughness={0.9} />
        </mesh>
        {/* Soft cloth peeking out */}
        <RoundedBox args={[0.22, 0.1, 0.18]} radius={0.04} position={[-0.14, 0.56, -0.08]} rotation={[0.2, 0.3, 0.4]} castShadow>
          <meshStandardMaterial color="#ede8de" roughness={0.95} />
        </RoundedBox>
      </group>

      {/* ---- TRASH BIN BESIDE DESK (x 2.78, z -0.18) ---- */}
      <mesh position={[2.78, 0.17, -0.18]} castShadow receiveShadow>
        <cylinderGeometry args={[0.15, 0.12, 0.34, 18]} />
        <meshStandardMaterial color="#5c6169" roughness={0.5} metalness={0.35} />
      </mesh>

      {/* ---- ACOUSTIC GUITAR (Leaning against right wall at x 2.96, z 0.58) ---- */}
      <group
        ref={guitarRef}
        position={[2.96, 0.02, 0.58]}
        rotation={[-0.18, -Math.PI / 2 - 0.12, 0]}
        onClick={(e) => {
          e.stopPropagation();
          triggerGuitar();
          strumAcousticGuitar();
        }}
      >
        <mesh geometry={guitarBodyGeo} position={[0, 0.25, -0.045]} castShadow receiveShadow>
          <meshStandardMaterial
            color="#dca76c"
            roughness={0.42}
            emissive={nearGuitar ? "#ffcf87" : "#000000"}
            emissiveIntensity={nearGuitar ? 0.14 : 0}
          />
        </mesh>
        <mesh position={[0, 0.44, 0.062]}>
          <circleGeometry args={[0.056, 24]} />
          <meshBasicMaterial color="#1a0e08" />
        </mesh>
        <mesh position={[0, 0.44, 0.063]}>
          <ringGeometry args={[0.058, 0.072, 24]} />
          <meshStandardMaterial color="#3b1f10" roughness={0.6} />
        </mesh>
        <RoundedBox args={[0.13, 0.026, 0.014]} radius={0.004} position={[0, 0.21, 0.064]}>
          <meshStandardMaterial color="#2b1810" roughness={0.5} />
        </RoundedBox>
        <RoundedBox args={[0.052, 0.48, 0.028]} radius={0.006} position={[0, 0.82, 0.022]} castShadow>
          <meshStandardMaterial color="#6b351e" roughness={0.48} />
        </RoundedBox>
        <RoundedBox args={[0.054, 0.54, 0.008]} radius={0.002} position={[0, 0.77, 0.04]}>
          <meshStandardMaterial color="#241610" roughness={0.55} />
        </RoundedBox>
        <RoundedBox args={[0.076, 0.14, 0.022]} radius={0.006} position={[0, 1.11, 0.018]} rotation={[-0.14, 0, 0]} castShadow>
          <meshStandardMaterial color="#6b351e" roughness={0.48} />
        </RoundedBox>
        {[0, 1, 2, 3, 4, 5].map((s) => (
          <mesh key={s} position={[-0.02 + s * 0.008, 0.64, 0.065]}>
            <cylinderGeometry args={[0.0011, 0.0011, 0.86, 4]} />
            <meshStandardMaterial color="#e8e0d0" metalness={0.7} roughness={0.25} />
          </mesh>
        ))}
      </group>

      {/* ---- SQUIRCLE WALL CLOCK (Top Wall beside desk: x 1.75, y 2.18, z -2.07) ---- */}
      <group position={[1.75, 2.18, -2.07]}>
        <mesh geometry={squircleGeo} castShadow>
          <meshStandardMaterial color="#222225" metalness={0.45} roughness={0.45} />
        </mesh>
        <mesh geometry={squircleFaceGeo} position={[0, 0, 0.041]}>
          <meshStandardMaterial color="#f4efe6" roughness={0.78} />
        </mesh>
        {Array.from({ length: 12 }).map((_, i) => {
          const ang = (i / 12) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.sin(ang) * 0.15, Math.cos(ang) * 0.15, 0.043]} rotation={[0, 0, -ang]}>
              <boxGeometry args={[0.009, i % 3 === 0 ? 0.024 : 0.014, 0.004]} />
              <meshBasicMaterial color="#222222" />
            </mesh>
          );
        })}
        <group ref={hourRef} position={[0, 0, 0.046]}>
          <mesh position={[0, 0.04, 0]}>
            <boxGeometry args={[0.012, 0.09, 0.004]} />
            <meshBasicMaterial color="#1a1a1a" />
          </mesh>
        </group>
        <group ref={minRef} position={[0, 0, 0.049]}>
          <mesh position={[0, 0.06, 0]}>
            <boxGeometry args={[0.008, 0.128, 0.004]} />
            <meshBasicMaterial color="#1a1a1a" />
          </mesh>
        </group>
        <group ref={secRef} position={[0, 0, 0.052]}>
          <mesh position={[0, 0.062, 0]}>
            <boxGeometry args={[0.004, 0.142, 0.003]} />
            <meshBasicMaterial color="#9e2a2b" />
          </mesh>
        </group>
      </group>
    </group>
  );
}
