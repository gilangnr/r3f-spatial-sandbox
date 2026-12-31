import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { resolvePlayerCollision } from "../data/colliders";
import { analogInput, cameraRigInput, playerTelemetry, useRoomStore } from "../store/useRoomStore";
import { CHARACTER_CONFIGS, GlbCharacter } from "./GlbCharacter";

const keysDown = new Set<string>();

export function PlayerController() {
  const { camera, gl } = useThree();
  const cameraMode = useRoomStore((s) => s.cameraMode);
  const isSitting = useRoomStore((s) => s.isSitting);
  const standUp = useRoomStore((s) => s.standUp);
  const isRelayoutMode = useRoomStore((s) => s.isRelayoutMode);
  const focus = useRoomStore((s) => s.focus);
  const focusVectors = useRoomStore((s) => s.focusVectors);
  const activeLetterId = useRoomStore((s) => s.activeLetterId);
  const wardrobeMenuOpen = useRoomStore((s) => s.wardrobeMenuOpen);
  const characterId = useRoomStore((s) => s.characterId);
  const setProximity = useRoomStore((s) => s.setProximity);

  const playerGroupRef = useRef<THREE.Group>(null);
  const charCfg = CHARACTER_CONFIGS[characterId];

  const currentLookAt = useRef(new THREE.Vector3(-0.25, charCfg.thirdTargetY, 0.05));
  const proxCache = useRef({ nearDesk: false, nearGuitar: false, nearMirror: false, nearWardrobe: false });
  const angularVelRef = useRef(0);

  // Keyboard WASD / Arrows + drag-to-orbit on canvas
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      keysDown.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysDown.delete(e.code);
    };

    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const state = useRoomStore.getState();
      if (state.focus.type !== "none" || state.activeLetterId || state.isRelayoutMode || state.wardrobeMenuOpen) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      cameraRigInput.yaw -= dx * 0.006;
      if (state.isSitting) {
        const chairYaw = state.layout.chair.rotY;
        cameraRigInput.yaw = THREE.MathUtils.clamp(cameraRigInput.yaw, chairYaw - 0.68, chairYaw + 0.68);
        cameraRigInput.pitch = THREE.MathUtils.clamp(cameraRigInput.pitch + dy * 0.0045, -0.12, 0.56);
      } else {
        cameraRigInput.pitch = THREE.MathUtils.clamp(cameraRigInput.pitch + dy * 0.0045, -0.15, 0.78);
      }
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onPointerUp = () => {
      dragging = false;
    };

    const dom = gl.domElement;
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    dom.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      dom.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, [gl]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const storeState = useRoomStore.getState();
    const layout = storeState.layout;
    const isLocked = focus.type !== "none" || activeLetterId !== null || isRelayoutMode || wardrobeMenuOpen;

    // 1. Movement input (Keyboard + Virtual Analog)
    let moveForward = -analogInput.y;
    let moveRight = analogInput.x;

    if (keysDown.has("KeyW") || keysDown.has("ArrowUp")) moveForward += 1;
    if (keysDown.has("KeyS") || keysDown.has("ArrowDown")) moveForward -= 1;
    if (keysDown.has("KeyD") || keysDown.has("ArrowRight")) moveRight += 1;
    if (keysDown.has("KeyA") || keysDown.has("ArrowLeft")) moveRight -= 1;

    const len = Math.hypot(moveForward, moveRight);
    if (isSitting && !isLocked && len > 0.25) {
      standUp();
      return;
    }

    const hasInput = !isLocked && !isSitting && len > 0.05;
    const isCat = characterId === "cat";
    const maxTurnSpeed = isCat ? 4.6 : 7.2;
    const maxWalkSpeed = isCat ? 1.15 : 1.35;

    let desiredAngularVel = 0;
    let desiredSpeed = 0;
    let desiredCurve = 0;

    if (hasInput) {
      const inputMag = Math.min(1, len);
      const normF = moveForward / Math.max(1, len);
      const normR = moveRight / Math.max(1, len);

      const sinY = Math.sin(cameraRigInput.yaw);
      const cosY = Math.cos(cameraRigInput.yaw);
      const desX = -sinY * normF + cosY * normR;
      const desZ = -cosY * normF - sinY * normR;

      const targetYaw = Math.atan2(desX, desZ);
      let angleDiff = targetYaw - playerTelemetry.yaw;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

      // Smooth damped steering: rotate body cleanly toward target direction first instead of crab-walking sideways
      desiredAngularVel = THREE.MathUtils.clamp(angleDiff * (isCat ? 5.2 : 8.0), -maxTurnSpeed, maxTurnSpeed);

      // Gate forward motion by how aligned the character's nose already is with the target direction
      const align = Math.cos(angleDiff);
      const alignFactor = THREE.MathUtils.smoothstep(align, -0.15, 0.85);
      const minPivotCreep = isCat ? 0.14 : 0.2;
      desiredSpeed = inputMag * (minPivotCreep + (1 - minPivotCreep) * alignFactor);

      // Lead-in curvature for sinuous spine & head bending
      desiredCurve = THREE.MathUtils.clamp(
        (angularVelRef.current / maxTurnSpeed) * 0.72 + THREE.MathUtils.clamp(angleDiff / 1.35, -1, 1) * 0.48,
        -1,
        1
      );
    }

    // Smooth angular velocity & forward speed inertia (silky ease-in / ease-out for WASD and analog)
    angularVelRef.current = THREE.MathUtils.lerp(
      angularVelRef.current,
      desiredAngularVel,
      Math.min(1, dt * (hasInput ? 10 : 12))
    );
    playerTelemetry.yaw += angularVelRef.current * dt;

    playerTelemetry.moveSpeed = THREE.MathUtils.lerp(
      playerTelemetry.moveSpeed,
      desiredSpeed,
      Math.min(1, dt * (desiredSpeed > playerTelemetry.moveSpeed ? 6.5 : 9.0))
    );

    // Move strictly along character's OWN forward facing vector (zero sideways sliding!)
    if (!isLocked && !isSitting && playerTelemetry.moveSpeed > 0.008) {
      const stepDist = playerTelemetry.moveSpeed * maxWalkSpeed * dt;
      const vx = Math.sin(playerTelemetry.yaw) * stepDist;
      const vz = Math.cos(playerTelemetry.yaw) * stepDist;

      const resolved = resolvePlayerCollision(
        playerTelemetry.x + vx,
        playerTelemetry.z + vz,
        playerTelemetry.doorOpen,
        layout
      );
      playerTelemetry.x = resolved.x;
      playerTelemetry.z = resolved.z;
    }

    const turnNorm = THREE.MathUtils.clamp(angularVelRef.current / maxTurnSpeed, -1, 1);
    playerTelemetry.turnRate = turnNorm;
    playerTelemetry.turnCurvature = THREE.MathUtils.lerp(
      playerTelemetry.turnCurvature,
      hasInput ? desiredCurve : 0,
      Math.min(1, dt * 7.2)
    );
    playerTelemetry.tailLag = THREE.MathUtils.lerp(
      playerTelemetry.tailLag,
      playerTelemetry.turnCurvature,
      Math.min(1, dt * 3.6)
    );

    const strideActivity = Math.max(playerTelemetry.moveSpeed, Math.min(0.62, Math.abs(turnNorm) * 0.75));
    const activeMotion = hasInput || playerTelemetry.moveSpeed > 0.035 || Math.abs(angularVelRef.current) > 0.18;
    playerTelemetry.isMoving = activeMotion;
    if (activeMotion) {
      playerTelemetry.walkPhase += dt * (4.5 + strideActivity * 6.5);
    }

    // 2. Sync root transform for stylized cat character
    if (playerGroupRef.current) {
      playerGroupRef.current.position.set(playerTelemetry.x, 0, playerTelemetry.z);
      playerGroupRef.current.rotation.y = playerTelemetry.yaw;
    }

    // 3. Subtle proximity detection using live furniture layout
    const dDesk = Math.hypot(playerTelemetry.x - layout.desk.x, playerTelemetry.z - layout.desk.z) < 1.05;
    const dGuitar = Math.hypot(playerTelemetry.x - layout.guitar.x, playerTelemetry.z - layout.guitar.z) < 0.75;
    const dMirror = Math.hypot(playerTelemetry.x - layout.mirror.x, playerTelemetry.z - layout.mirror.z) < 0.8;
    const dWardrobe = Math.hypot(playerTelemetry.x - layout.wardrobe.x, playerTelemetry.z - layout.wardrobe.z) < 0.95;
    if (
      dDesk !== proxCache.current.nearDesk ||
      dGuitar !== proxCache.current.nearGuitar ||
      dMirror !== proxCache.current.nearMirror ||
      dWardrobe !== proxCache.current.nearWardrobe
    ) {
      proxCache.current = { nearDesk: dDesk, nearGuitar: dGuitar, nearMirror: dMirror, nearWardrobe: dWardrobe };
      setProximity(proxCache.current);
    }

    // 4. Camera Rig update
    if (isRelayoutMode) {
      const persp = camera as THREE.PerspectiveCamera;
      const tanHalf = Math.tan(THREE.MathUtils.degToRad(persp.fov / 2));
      const distH = 3.9 / (2 * tanHalf);
      const distW = 4.6 / (2 * tanHalf * persp.aspect);
      const topDownY = Math.max(3.65, distH, distW);
      camera.position.lerp(new THREE.Vector3(-0.32, topDownY, 0.36), 0.22);
      currentLookAt.current.lerp(new THREE.Vector3(-0.32, 0, 0.26), 0.24);
      camera.lookAt(currentLookAt.current);
    } else if (focus.type !== "none" && focusVectors) {
      camera.position.lerp(focusVectors.camPos, 0.1);
      currentLookAt.current.lerp(focusVectors.lookAt, 0.1);
      camera.lookAt(currentLookAt.current);
    } else if (cameraMode === "first" || isSitting) {
      const chair = layout.chair;
      const eyeY = isSitting ? 1.04 : charCfg.firstEyeY;
      const eyeX = isSitting ? chair.x - Math.sin(chair.rotY) * 0.05 : playerTelemetry.x;
      const eyeZ = isSitting ? chair.z - Math.cos(chair.rotY) * 0.05 : playerTelemetry.z;
      const eyePos = new THREE.Vector3(eyeX, eyeY, eyeZ);
      const lookDist = 1.6;
      const lookTarget = new THREE.Vector3(
        eyeX - Math.sin(cameraRigInput.yaw) * Math.cos(cameraRigInput.pitch) * lookDist,
        eyeY - Math.sin(cameraRigInput.pitch) * lookDist,
        eyeZ - Math.cos(cameraRigInput.yaw) * Math.cos(cameraRigInput.pitch) * lookDist
      );
      camera.position.lerp(eyePos, 0.2);
      currentLookAt.current.lerp(lookTarget, 0.22);
      camera.lookAt(currentLookAt.current);
    } else {
      const camDist = charCfg.thirdCamDist;
      const rawX = playerTelemetry.x + Math.sin(cameraRigInput.yaw) * Math.cos(cameraRigInput.pitch) * camDist;
      const rawY = charCfg.thirdBaseY + Math.sin(cameraRigInput.pitch) * camDist;
      const rawZ = playerTelemetry.z + Math.cos(cameraRigInput.yaw) * Math.cos(cameraRigInput.pitch) * camDist;

      const isInside = playerTelemetry.x > -1.42 && playerTelemetry.z < 1.06;
      const clampedX = THREE.MathUtils.clamp(rawX, isInside ? -1.32 : -2.26, 1.32);
      const clampedY = THREE.MathUtils.clamp(rawY, charCfg.thirdMinY, 2.38);
      let clampedZ = THREE.MathUtils.clamp(rawZ, -0.98, isInside ? 0.98 : 1.9);

      const ward = layout.wardrobe;
      if (
        isInside &&
        Math.abs(clampedX - ward.x) < 0.4 &&
        Math.abs(clampedZ - ward.z) < 0.3 &&
        Math.hypot(playerTelemetry.x - ward.x, playerTelemetry.z - ward.z) > 0.35
      ) {
        clampedZ = playerTelemetry.z + (clampedZ - playerTelemetry.z) * 0.45;
      }

      const targetCam = new THREE.Vector3(clampedX, clampedY, clampedZ);
      const targetLook = new THREE.Vector3(playerTelemetry.x, charCfg.thirdTargetY, playerTelemetry.z);
      camera.position.lerp(targetCam, 0.14);
      currentLookAt.current.lerp(targetLook, 0.16);
      camera.lookAt(currentLookAt.current);
    }
  });

  // Hide character mesh in First-Person, seated, or Relayout mode
  const isCharacterVisible = cameraMode === "third" && !isSitting && !isRelayoutMode;
  return (
    <group ref={playerGroupRef} visible={isCharacterVisible}>
      <GlbCharacter characterId={characterId} visible={isCharacterVisible} />
    </group>
  );
}
