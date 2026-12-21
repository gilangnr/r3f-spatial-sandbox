import { useEffect, useMemo, useRef } from "react";
import { ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { computeCalendarEvents } from "../../data/events";
import { LETTERS } from "../../data/letters";
import { PHOTO_LIST } from "../../data/photos";
import { TIMELINE } from "../../data/timeline";
import { useRoomStore } from "../../store/useRoomStore";
import { setVinylPlayback } from "../../utils/audio";
import { computeMeshFocusVectors } from "../../utils/cameraFocus";
import {
  createOakWoodTexture,
  drawRoundedRect,
  makePolaroidTexture,
  makeRoundedRectShape,
} from "../../utils/textures";
import { RelayoutItem } from "../RelayoutItem";

interface HitBox {
  idx: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export function DeskZone() {
  const { camera } = useThree();
  const oakTex = useMemo(() => createOakWoodTexture(), []);

  const lampOn = useRoomStore((s) => s.lampOn);
  const toggleLamp = useRoomStore((s) => s.toggleLamp);
  const isPlayingMusic = useRoomStore((s) => s.isPlayingMusic);
  const toggleMusic = useRoomStore((s) => s.toggleMusic);
  const focus = useRoomStore((s) => s.focus);
  const setFocus = useRoomStore((s) => s.setFocus);
  const openLetter = useRoomStore((s) => s.openLetter);
  const activeTimelineIdx = useRoomStore((s) => s.activeTimelineIdx);
  const setActiveTimelineIdx = useRoomStore((s) => s.setActiveTimelineIdx);
  const calendarEventIdx = useRoomStore((s) => s.calendarEventIdx);
  const setCalendarEventIdx = useRoomStore((s) => s.setCalendarEventIdx);
  const nearDesk = useRoomStore((s) => s.nearDesk);
  const sitOnChair = useRoomStore((s) => s.sitOnChair);
  const isRelayoutMode = useRoomStore((s) => s.isRelayoutMode);

  const tabletScreenRef = useRef<THREE.Mesh>(null);
  const calSheetRef = useRef<THREE.Mesh>(null);
  const photoMeshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const vinylDiscRef = useRef<THREE.Group>(null);
  const tonearmRef = useRef<THREE.Group>(null);

  const tabletHitBoxes = useRef<{ years: HitBox[]; prev: HitBox | null; next: HitBox | null }>({
    years: [],
    prev: null,
    next: null,
  });

  // Sync audio playback with store
  useEffect(() => {
    setVinylPlayback(isPlayingMusic);
  }, [isPlayingMusic]);

  // Tablet High-res Canvas Texture
  const { scrCanvas, scrTex } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 700;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return { scrCanvas: c, scrTex: t };
  }, []);

  useEffect(() => {
    const ctx = scrCanvas.getContext("2d")!;
    const W = 1024,
      H = 700;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    drawRoundedRect(ctx, 0, 0, W, H, 38);
    ctx.clip();

    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, "#141923");
    bgGrad.addColorStop(1, "#1e2536");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.fillRect(0, 0, W, 88);
    ctx.fillStyle = "#f4cb88";
    ctx.font = "bold 32px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("Linimasa Kita", 48, 56);

    const years: HitBox[] = [];
    const startX = 96,
      stepX = 208,
      lineY = 178;

    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(startX, lineY);
    ctx.lineTo(startX + (TIMELINE.length - 1) * stepX, lineY);
    ctx.stroke();

    ctx.strokeStyle = "#e2a856";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(startX, lineY);
    ctx.lineTo(startX + activeTimelineIdx * stepX, lineY);
    ctx.stroke();

    TIMELINE.forEach((item, idx) => {
      const cx = startX + idx * stepX;
      const isActive = idx === activeTimelineIdx;

      ctx.fillStyle = isActive ? "#f6d59b" : idx < activeTimelineIdx ? "#e2a856" : "#3a465c";
      ctx.beginPath();
      ctx.arc(cx, lineY, isActive ? 18 : 13, 0, Math.PI * 2);
      ctx.fill();

      const bw = 128,
        bh = 50,
        bx = cx - bw / 2,
        by = 212;
      drawRoundedRect(ctx, bx, by, bw, bh, 14);
      ctx.fillStyle = isActive ? "#e2a856" : "rgba(255,255,255,0.08)";
      ctx.fill();

      ctx.fillStyle = isActive ? "#181410" : "#d0daeb";
      ctx.font = "bold 24px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(item.year, cx, by + 33);

      years.push({ idx, x: bx - 10, y: lineY - 30, w: bw + 20, h: 105 });
    });

    const active = TIMELINE[activeTimelineIdx];
    drawRoundedRect(ctx, 48, 296, W - 96, 290, 22);
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#f6d59b";
    ctx.font = "bold 34px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(active.title, 86, 362);

    ctx.fillStyle = "#dde5f2";
    ctx.font = "400 25px 'Plus Jakarta Sans', sans-serif";
    active.lines.forEach((line, i) => {
      ctx.fillText(line, 86, 424 + i * 44);
    });

    const navY = 612,
      navH = 54,
      navW = 190;
    drawRoundedRect(ctx, 48, navY, navW, navH, 27);
    ctx.fillStyle = activeTimelineIdx > 0 ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.04)";
    ctx.fill();
    ctx.fillStyle = activeTimelineIdx > 0 ? "#fff" : "rgba(255,255,255,0.3)";
    ctx.font = "600 21px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("‹ Sebelumnya", 48 + navW / 2, navY + 34);

    drawRoundedRect(ctx, W - 48 - navW, navY, navW, navH, 27);
    ctx.fillStyle = activeTimelineIdx < TIMELINE.length - 1 ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.04)";
    ctx.fill();
    ctx.fillStyle = activeTimelineIdx < TIMELINE.length - 1 ? "#fff" : "rgba(255,255,255,0.3)";
    ctx.fillText("Berikutnya ›", W - 48 - navW / 2, navY + 34);

    tabletHitBoxes.current = {
      years,
      prev: { idx: -1, x: 48, y: navY, w: navW, h: navH },
      next: { idx: -1, x: W - 48 - navW, y: navY, w: navW, h: navH },
    };

    ctx.restore();
    scrTex.needsUpdate = true;
  }, [activeTimelineIdx, scrCanvas, scrTex]);

  // Calendar High-res Canvas Texture
  const { calCanvas, calTex } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 640;
    c.height = 480;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return { calCanvas: c, calTex: t };
  }, []);

  const events = useMemo(() => computeCalendarEvents(), []);
  useEffect(() => {
    const ev = events[calendarEventIdx % events.length];
    const ctx = calCanvas.getContext("2d")!;
    const W = 640,
      H = 480;
    ctx.fillStyle = "#f5f2eb";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#35353a";
    ctx.fillRect(0, 0, W, 76);
    ctx.fillStyle = "#f5f2eb";
    ctx.font = "bold 30px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${ev.monthLabel} ${ev.year}`, W / 2, 48);

    const days = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
    ctx.font = "bold 20px 'Plus Jakarta Sans', sans-serif";
    days.forEach((d, i) => {
      ctx.fillStyle = i === 0 || i === 6 ? "#c43e3e" : "#3a3a3e";
      ctx.fillText(d, 68 + i * 84, 114);
    });

    ctx.font = "bold 28px 'Plus Jakarta Sans', sans-serif";
    for (let day = 1; day <= ev.daysInMonth; day++) {
      const slot = ev.startDay + (day - 1);
      const col = slot % 7;
      const row = Math.floor(slot / 7);
      const x = 68 + col * 84;
      const y = 160 + row * 48;

      if (day === ev.day) {
        ctx.fillStyle = "#9e2a2b";
        ctx.beginPath();
        ctx.arc(x, y - 9, 21, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
      } else {
        ctx.fillStyle = col === 0 ? "#c43e3e" : "#222225";
      }
      ctx.fillText(String(day), x, y);
    }

    ctx.fillStyle = "#efe6d5";
    ctx.fillRect(0, 404, W, 76);
    ctx.fillStyle = "#2b2118";
    ctx.font = "bold 24px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`${ev.day} ${ev.monthLabel[0] + ev.monthLabel.slice(1).toLowerCase()} • ${ev.title}`, 28, 450);

    const badgeW = 168,
      badgeH = 44;
    const bx = W - badgeW - 24,
      by = 420;
    drawRoundedRect(ctx, bx, by, badgeW, badgeH, 22);
    ctx.fillStyle = "#9e2a2b";
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 21px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(ev.countdownText, bx + badgeW / 2, by + 29);

    calTex.needsUpdate = true;
  }, [calendarEventIdx, events, calCanvas, calTex]);

  // Polaroid textures
  const photoTextures = useMemo(
    () => PHOTO_LIST.map((p) => makePolaroidTexture(p.bg1, p.bg2, p.emoji, p.artTitle, p.caption, p.date)),
    []
  );

  // Sync photo focus switching via store focus.photoIdx
  const lastFocusedPhotoIdx = useRef<number | null>(null);
  useEffect(() => {
    if (focus.type === "photo" && focus.photoIdx !== lastFocusedPhotoIdx.current) {
      lastFocusedPhotoIdx.current = focus.photoIdx;
      const mesh = photoMeshRefs.current[focus.photoIdx];
      const p = PHOTO_LIST[focus.photoIdx];
      if (mesh) {
        const vecs = computeMeshFocusVectors(mesh, camera as THREE.PerspectiveCamera, p.w, p.h, 0.78);
        setFocus({ type: "photo", photoIdx: focus.photoIdx }, vecs);
      }
    } else if (focus.type !== "photo") {
      lastFocusedPhotoIdx.current = null;
    }
  }, [focus, camera, setFocus]);

  const tabletFrameGeo = useMemo(() => {
    const s = makeRoundedRectShape(0.42, 0.29, 0.022);
    return new THREE.ExtrudeGeometry(s, {
      depth: 0.009,
      bevelEnabled: true,
      bevelThickness: 0.0025,
      bevelSize: 0.0025,
      bevelSegments: 3,
    });
  }, []);

  const envelopeFlapGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.112, 0.075);
    s.lineTo(0.112, 0.075);
    s.lineTo(0, -0.008);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.0012, bevelEnabled: false });
  }, []);

  useFrame(() => {
    if (vinylDiscRef.current && isPlayingMusic) {
      vinylDiscRef.current.rotation.y -= 0.035;
    }
    if (tonearmRef.current) {
      const targetRot = isPlayingMusic ? 0.12 : -0.35;
      tonearmRef.current.rotation.y += (targetRot - tonearmRef.current.rotation.y) * 0.08;
    }
  });

  const handleTabletClick = (e: ThreeEvent<MouseEvent>) => {
    if (isRelayoutMode) return;
    e.stopPropagation();
    if (focus.type === "tablet" && e.uv) {
      const cx = e.uv.x * 1024;
      const cy = (1 - e.uv.y) * 700;
      for (const box of tabletHitBoxes.current.years) {
        if (cx >= box.x && cx <= box.x + box.w && cy >= box.y && cy <= box.y + box.h) {
          setActiveTimelineIdx(box.idx);
          return;
        }
      }
      const prev = tabletHitBoxes.current.prev;
      if (prev && cx >= prev.x && cx <= prev.x + prev.w && cy >= prev.y && cy <= prev.y + prev.h) {
        if (activeTimelineIdx > 0) setActiveTimelineIdx(activeTimelineIdx - 1);
        return;
      }
      const next = tabletHitBoxes.current.next;
      if (next && cx >= next.x && cx <= next.x + next.w && cy >= next.y && cy <= next.y + next.h) {
        if (activeTimelineIdx < TIMELINE.length - 1) setActiveTimelineIdx(activeTimelineIdx + 1);
        return;
      }
      return;
    }
    if (tabletScreenRef.current) {
      const vecs = computeMeshFocusVectors(tabletScreenRef.current, camera as THREE.PerspectiveCamera, 0.41, 0.28, 0.8);
      setFocus({ type: "tablet" }, vecs);
    }
  };

  const handleCalendarClick = (e: ThreeEvent<MouseEvent>) => {
    if (isRelayoutMode) return;
    e.stopPropagation();
    if (focus.type === "calendar") {
      setCalendarEventIdx((calendarEventIdx + 1) % events.length);
      return;
    }
    setCalendarEventIdx(0);
    if (calSheetRef.current) {
      const vecs = computeMeshFocusVectors(calSheetRef.current, camera as THREE.PerspectiveCamera, 0.235, 0.175, 0.8);
      setFocus({ type: "calendar" }, vecs);
    }
  };

  const handlePhotoClick = (e: ThreeEvent<MouseEvent>, idx: number) => {
    if (isRelayoutMode) return;
    e.stopPropagation();
    const mesh = photoMeshRefs.current[idx];
    const p = PHOTO_LIST[idx];
    if (mesh) {
      const vecs = computeMeshFocusVectors(mesh, camera as THREE.PerspectiveCamera, p.w, p.h, 0.78);
      setFocus({ type: "photo", photoIdx: idx }, vecs);
    }
  };

  const envelopePositions: [number, number, number, number][] = [
    [-0.1, 0.774, 0.12, -0.14],
    [0.11, 0.774, 0.14, 0.2],
    [0.31, 0.774, 0.1, -0.28],
  ];

  return (
    <group>
      {/* ---- MOVABLE DESK + DESK ITEMS + WIRE GRID ---- */}
      <RelayoutItem id="desk">
        <RoundedBox args={[1.16, 0.044, 0.55]} radius={0.01} smoothness={4} position={[0, 0.74, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={oakTex} roughness={0.58} />
        </RoundedBox>
        <RoundedBox args={[0.84, 0.005, 0.36]} radius={0.0025} smoothness={2} position={[0, 0.764, 0.04]} receiveShadow>
          <meshStandardMaterial color="#382820" roughness={0.82} />
        </RoundedBox>

        {[
          [-0.54, 0.36, -0.24],
          [-0.54, 0.36, 0.24],
          [0.54, 0.36, -0.24],
          [0.54, 0.36, 0.24],
        ].map(([lx, ly, lz], i) => (
          <RoundedBox key={i} args={[0.026, 0.72, 0.026]} radius={0.005} position={[lx, ly, lz]} castShadow>
            <meshStandardMaterial color="#222225" metalness={0.45} roughness={0.45} />
          </RoundedBox>
        ))}

        {/* ---- TABLET ON STAND + STYLUS ---- */}
        <group position={[0.01, 0.764, -0.05]} scale={0.82}>
          <RoundedBox args={[0.16, 0.009, 0.15]} radius={0.004} position={[0, 0.0045, 0]} castShadow>
            <meshStandardMaterial color="#a2a8b4" metalness={0.7} roughness={0.28} />
          </RoundedBox>
          <RoundedBox args={[0.055, 0.16, 0.012]} radius={0.004} position={[0, 0.085, -0.04]} rotation={[0.28, 0, 0]} castShadow>
            <meshStandardMaterial color="#a2a8b4" metalness={0.7} roughness={0.28} />
          </RoundedBox>
          <group position={[0, 0.175, 0.015]} rotation={[-0.42, 0, 0]}>
            <mesh geometry={tabletFrameGeo} position={[0, 0, -0.0045]} castShadow onClick={handleTabletClick}>
              <meshStandardMaterial
                color="#222225"
                metalness={0.45}
                roughness={0.45}
                emissive={nearDesk && !isRelayoutMode ? "#e2a856" : "#000000"}
                emissiveIntensity={nearDesk && !isRelayoutMode ? 0.08 : 0}
              />
            </mesh>
            <mesh ref={tabletScreenRef} position={[0, 0, 0.0075]} onClick={handleTabletClick}>
              <planeGeometry args={[0.39, 0.262]} />
              <meshBasicMaterial map={scrTex} transparent />
            </mesh>
          </group>
        </group>

        {/* Stylus beside tablet */}
        <group position={[0.2, 0.77, 0.03]} rotation={[0, 0.45, Math.PI / 2]} scale={0.82}>
          <mesh castShadow>
            <cylinderGeometry args={[0.0065, 0.0065, 0.17, 12]} />
            <meshStandardMaterial color="#f4f4f2" roughness={0.24} />
          </mesh>
        </group>

        {/* ---- SPIRAL A-FRAME CALENDAR ---- */}
        <group position={[-0.31, 0.764, -0.14]} rotation={[0, 0.16, 0]} scale={0.8} onClick={handleCalendarClick}>
          <RoundedBox args={[0.24, 0.012, 0.13]} radius={0.004} position={[0, 0.006, 0]} castShadow>
            <meshStandardMaterial color="#38383c" roughness={0.62} />
          </RoundedBox>
          <RoundedBox args={[0.24, 0.18, 0.01]} radius={0.004} position={[0, 0.095, 0.032]} rotation={[-0.28, 0, 0]} castShadow>
            <meshStandardMaterial color="#38383c" roughness={0.62} />
          </RoundedBox>
          <RoundedBox args={[0.24, 0.18, 0.01]} radius={0.004} position={[0, 0.095, -0.032]} rotation={[0.28, 0, 0]} castShadow>
            <meshStandardMaterial color="#38383c" roughness={0.62} />
          </RoundedBox>
          {[-2, -1, 0, 1, 2].map((r) => (
            <mesh key={r} position={[r * 0.042, 0.185, 0.004]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.014, 0.0032, 8, 18]} />
              <meshStandardMaterial color="#222225" metalness={0.5} roughness={0.4} />
            </mesh>
          ))}
          <mesh ref={calSheetRef} position={[0, 0.095, 0.04]} rotation={[-0.28, 0, 0]}>
            <planeGeometry args={[0.222, 0.164]} />
            <meshStandardMaterial
              map={calTex}
              roughness={0.72}
              emissive={nearDesk && !isRelayoutMode ? "#ffe0b2" : "#000000"}
              emissiveIntensity={nearDesk && !isRelayoutMode ? 0.08 : 0}
            />
          </mesh>
        </group>

        {/* ---- VINYL TURNTABLE ---- */}
        <group
          position={[0.38, 0.764, -0.08]}
          rotation={[0, -0.12, 0]}
          scale={0.78}
          onClick={(e) => {
            if (isRelayoutMode) return;
            e.stopPropagation();
            toggleMusic();
          }}
        >
          <RoundedBox args={[0.35, 0.045, 0.29]} radius={0.012} position={[0, 0.022, 0]} castShadow>
            <meshStandardMaterial color="#4a3121" roughness={0.5} />
          </RoundedBox>
          <group ref={vinylDiscRef} position={[-0.025, 0.05, 0]}>
            <mesh>
              <cylinderGeometry args={[0.112, 0.112, 0.006, 28]} />
              <meshStandardMaterial color="#151518" roughness={0.25} metalness={0.4} />
            </mesh>
            <mesh>
              <cylinderGeometry args={[0.036, 0.036, 0.008, 20]} />
              <meshStandardMaterial color="#c95b42" roughness={0.58} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.065, 0.009, 0.01]} />
              <meshBasicMaterial color="#f5ebd6" />
            </mesh>
          </group>
          <group ref={tonearmRef} position={[0.125, 0.055, -0.088]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.01, 0.072]}>
              <cylinderGeometry args={[0.0035, 0.0035, 0.155, 8]} />
              <meshStandardMaterial color="#b0b4bc" metalness={0.72} roughness={0.26} />
            </mesh>
          </group>
        </group>

        {/* ---- ARTICULATED DESK LAMP ---- */}
        <group
          position={[-0.45, 0.764, -0.16]}
          scale={0.78}
          onClick={(e) => {
            if (isRelayoutMode) return;
            e.stopPropagation();
            toggleLamp();
          }}
        >
          <mesh position={[0, 0.012, 0]} castShadow>
            <cylinderGeometry args={[0.085, 0.095, 0.025, 20]} />
            <meshStandardMaterial color="#b0b4bc" metalness={0.72} roughness={0.26} />
          </mesh>
          <RoundedBox args={[0.022, 0.36, 0.022]} radius={0.005} position={[0.05, 0.19, 0.03]} rotation={[0, 0, -0.25]} castShadow>
            <meshStandardMaterial map={oakTex} roughness={0.6} />
          </RoundedBox>
          <RoundedBox args={[0.02, 0.34, 0.02]} radius={0.005} position={[-0.04, 0.45, 0.08]} rotation={[0.2, 0, 0.72]} castShadow>
            <meshStandardMaterial map={oakTex} roughness={0.6} />
          </RoundedBox>
          <group position={[-0.18, 0.54, 0.14]} rotation={[0.2, 0, 0.48]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.052, 0.128, 0.17, 24, 1, true]} />
              <meshStandardMaterial color="#9ea4ae" metalness={0.78} roughness={0.25} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, -0.045, 0]}>
              <sphereGeometry args={[0.04, 14, 14]} />
              <meshBasicMaterial color={lampOn ? "#ffe6b8" : "#55504a"} />
            </mesh>
            {lampOn && <pointLight color="#ffd08a" intensity={2.1} distance={3.5} position={[0, -0.1, 0]} />}
          </group>
        </group>

        {/* ---- COFFEE MUG ---- */}
        <group position={[-0.24, 0.764, 0.04]} scale={0.82}>
          <mesh position={[0, 0.05, 0]} castShadow>
            <cylinderGeometry args={[0.048, 0.044, 0.1, 18]} />
            <meshStandardMaterial color="#e6dfd3" roughness={0.36} />
          </mesh>
          <mesh position={[0.044, 0.052, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <torusGeometry args={[0.025, 0.006, 8, 16, Math.PI]} />
            <meshStandardMaterial color="#e6dfd3" roughness={0.36} />
          </mesh>
        </group>

        {/* ---- 3 ULTRA-THIN ENVELOPES ---- */}
        {Object.values(LETTERS).map((letter, i) => {
          const [ex, ey, ez, rotY] = envelopePositions[i];
          return (
            <group
              key={letter.id}
              position={[ex, ey, ez]}
              rotation={[0, rotY, 0]}
              scale={0.78}
              onClick={(e) => {
                if (isRelayoutMode) return;
                e.stopPropagation();
                openLetter(letter.id);
              }}
            >
              <RoundedBox args={[0.22, 0.0035, 0.15]} radius={0.0014} castShadow receiveShadow>
                <meshStandardMaterial
                  color={letter.paperColor}
                  roughness={0.82}
                  emissive={nearDesk && !isRelayoutMode ? "#ffdfb0" : "#000000"}
                  emissiveIntensity={nearDesk && !isRelayoutMode ? 0.1 : 0}
                />
              </RoundedBox>
              <mesh geometry={envelopeFlapGeo} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.0025, 0]}>
                <meshStandardMaterial color={letter.flapColor} roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.0036, 0.004]}>
                <cylinderGeometry args={[0.018, 0.02, 0.0028, 16]} />
                <meshStandardMaterial color={letter.sealColor} roughness={0.42} />
              </mesh>
            </group>
          );
        })}

        {/* ---- WIRE GRID WALL + 4 POLAROIDS + FAIRY LIGHTS ---- */}
        <group position={[0, 1.44, -0.26]} scale={0.78}>
          <RoundedBox args={[1.14, 0.014, 0.014]} radius={0.004} position={[0, 0.39, 0]}>
            <meshStandardMaterial color="#1e1e22" metalness={0.6} roughness={0.36} />
          </RoundedBox>
          <RoundedBox args={[1.14, 0.014, 0.014]} radius={0.004} position={[0, -0.39, 0]}>
            <meshStandardMaterial color="#1e1e22" metalness={0.6} roughness={0.36} />
          </RoundedBox>
          <RoundedBox args={[0.014, 0.78, 0.014]} radius={0.004} position={[-0.57, 0, 0]}>
            <meshStandardMaterial color="#1e1e22" metalness={0.6} roughness={0.36} />
          </RoundedBox>
          <RoundedBox args={[0.014, 0.78, 0.014]} radius={0.004} position={[0.57, 0, 0]}>
            <meshStandardMaterial color="#1e1e22" metalness={0.6} roughness={0.36} />
          </RoundedBox>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
            <mesh key={`gv-${i}`} position={[-0.57 + (i / 10) * 1.14, 0, 0]}>
              <cylinderGeometry args={[0.0028, 0.0028, 0.78, 6]} />
              <meshStandardMaterial color="#1e1e22" metalness={0.6} roughness={0.36} />
            </mesh>
          ))}
          {[1, 2, 3, 4, 5, 6].map((j) => (
            <mesh key={`gh-${j}`} position={[0, -0.39 + (j / 7) * 0.78, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.0028, 0.0028, 1.14, 6]} />
              <meshStandardMaterial color="#1e1e22" metalness={0.6} roughness={0.36} />
            </mesh>
          ))}

          {[-0.45, -0.25, -0.05, 0.15, 0.35, 0.48].map((fx, i) => (
            <mesh key={`fl-${i}`} position={[fx, 0.36 - (i % 2) * 0.025, 0.016]}>
              <sphereGeometry args={[0.015, 8, 8]} />
              <meshBasicMaterial color="#ffe4a8" />
            </mesh>
          ))}

          {PHOTO_LIST.map((p, idx) => (
            <group
              key={p.id}
              position={[p.localPos[0], p.localPos[1], 0.018]}
              rotation={[0, 0, p.rotZ]}
              onClick={(e) => handlePhotoClick(e, idx)}
            >
              <RoundedBox args={[p.w, p.h, 0.0038]} radius={0.0015} castShadow>
                <meshStandardMaterial color="#f7f4ec" roughness={0.85} />
              </RoundedBox>
              <mesh
                ref={(el) => {
                  photoMeshRefs.current[idx] = el;
                }}
                position={[0, 0, 0.0022]}
              >
                <planeGeometry args={[p.w - 0.004, p.h - 0.004]} />
                <meshBasicMaterial map={photoTextures[idx]} />
              </mesh>
              <RoundedBox args={[0.016, 0.044, 0.016]} radius={0.003} position={[0, p.h / 2 - 0.004, 0.005]}>
                <meshStandardMaterial color="#d4a977" roughness={0.7} />
              </RoundedBox>
              <mesh position={[0, p.h / 2 + 0.012, 0.013]}>
                <sphereGeometry args={[0.01, 8, 8]} />
                <meshStandardMaterial color="#c23434" roughness={0.45} />
              </mesh>
            </group>
          ))}
        </group>
      </RelayoutItem>

      {/* ---- INDEPENDENT MOVABLE ERGONOMIC CHAIR (Click to Sit in normal mode, Drag in Relayout) ---- */}
      <RelayoutItem id="chair">
        <group
          scale={0.84}
          onClick={(e) => {
            if (isRelayoutMode) return;
            e.stopPropagation();
            sitOnChair();
          }}
        >
          {[0, 1, 2, 3].map((i) => {
            const ang = (i * Math.PI) / 2 + Math.PI / 4;
            return (
              <mesh
                key={i}
                position={[Math.cos(ang) * 0.18, 0.16, Math.sin(ang) * 0.18]}
                rotation={[-Math.sin(ang) * 0.72, 0, Math.cos(ang) * 0.72]}
                castShadow
              >
                <cylinderGeometry args={[0.015, 0.013, 0.48, 10]} />
                <meshStandardMaterial color="#222225" metalness={0.45} roughness={0.45} />
              </mesh>
            );
          })}
          <mesh position={[0, 0.38, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 0.26, 12]} />
            <meshStandardMaterial color="#222225" metalness={0.45} roughness={0.45} />
          </mesh>
          {[0, 1, 2, 3].map((i) => (
            <RoundedBox key={i} args={[0.45, 0.07, 0.11]} radius={0.024} smoothness={3} position={[0, 0.52, -0.16 + i * 0.11]} castShadow>
              <meshStandardMaterial
                color="#2a2a30"
                roughness={0.48}
                emissive={nearDesk && !isRelayoutMode ? "#e2a856" : "#000000"}
                emissiveIntensity={nearDesk && !isRelayoutMode ? 0.06 : 0}
              />
            </RoundedBox>
          ))}
          <group position={[0, 0.54, 0.22]} rotation={[0.15, 0, 0]}>
            {[0, 1, 2, 3, 4].map((i) => (
              <RoundedBox key={i} args={[0.43, 0.108, 0.07]} radius={0.024} smoothness={3} position={[0, 0.08 + i * 0.105, 0]} castShadow>
                <meshStandardMaterial color="#2a2a30" roughness={0.48} />
              </RoundedBox>
            ))}
          </group>
        </group>
      </RelayoutItem>
    </group>
  );
}
