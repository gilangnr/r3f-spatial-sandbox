import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { resolvePlayerCollision } from "../data/colliders";
import { analogInput, cameraRigInput, playerTelemetry, useRoomStore } from "../store/useRoomStore";

const keysDown = new Set<string>();

export function PlayerController() {
  const { camera, gl } = useThree();
  const cameraMode = useRoomStore((s) => s.cameraMode);
  const isSitting = useRoomStore((s) => s.isSitting);
  const standUp = useRoomStore((s) => s.standUp);
  const focus = useRoomStore((s) => s.focus);
  const focusVectors = useRoomStore((s) => s.focusVectors);
  const activeLetterId = useRoomStore((s) => s.activeLetterId);
  const setProximity = useRoomStore((s) => s.setProximity);

  const playerGroupRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);
  const bodyRef = useRef<THREE.Group>(null);

  const currentLookAt = useRef(new THREE.Vector3(-0.35, 0.92, 0.25));
  const proxCache = useRef({ nearDesk: false, nearGuitar: false, nearMirror: false });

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
      if (state.focus.type !== "none" || state.activeLetterId) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      cameraRigInput.yaw -= dx * 0.006;
      if (state.isSitting) {
        // Seated at desk facing +X (yaw = -PI/2): allow limited left/right glance without full spin
        cameraRigInput.yaw = THREE.MathUtils.clamp(cameraRigInput.yaw, -Math.PI / 2 - 0.68, -Math.PI / 2 + 0.68);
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
    const isLocked = focus.type !== "none" || activeLetterId !== null;

    // 1. Movement input (Keyboard + Virtual Analog)
    let moveForward = -analogInput.y; // joystick up is negative y -> +forward
    let moveRight = analogInput.x;

    if (keysDown.has("KeyW") || keysDown.has("ArrowUp")) moveForward += 1;
    if (keysDown.has("KeyS") || keysDown.has("ArrowDown")) moveForward -= 1;
    if (keysDown.has("KeyD") || keysDown.has("ArrowRight")) moveRight += 1;
    if (keysDown.has("KeyA") || keysDown.has("ArrowLeft")) moveRight -= 1;

    const len = Math.hypot(moveForward, moveRight);
    if (isSitting && !isLocked && len > 0.25) {
      // Pressing WASD or pushing analog stick stands the character up
      standUp();
      return;
    }

    if (!isLocked && !isSitting && len > 0.05) {
      const normF = moveForward / Math.max(1, len);
      const normR = moveRight / Math.max(1, len);
      const speed = 1.95 * Math.min(1, len);

      // Camera forward in XZ plane: (-sin(yaw), -cos(yaw)), right: (cos(yaw), -sin(yaw))
      const sinY = Math.sin(cameraRigInput.yaw);
      const cosY = Math.cos(cameraRigInput.yaw);
      const vx = (-sinY * normF + cosY * normR) * speed * dt;
      const vz = (-cosY * normF - sinY * normR) * speed * dt;

      const resolved = resolvePlayerCollision(
        playerTelemetry.x + vx,
        playerTelemetry.z + vz,
        playerTelemetry.doorOpen
      );
      playerTelemetry.x = resolved.x;
      playerTelemetry.z = resolved.z;

      const targetYaw = Math.atan2(vx, vz);
      // Smooth shortest-angle yaw interpolation
      let diff = targetYaw - playerTelemetry.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      playerTelemetry.yaw += diff * Math.min(1, dt * 12);

      playerTelemetry.isMoving = true;
      playerTelemetry.walkPhase += dt * 10;
    } else {
      playerTelemetry.isMoving = false;
    }

    // 2. Animate stylized chibi character (standing walk or seated on chair)
    if (playerGroupRef.current) {
      playerGroupRef.current.position.set(playerTelemetry.x, isSitting ? -0.1 : 0, playerTelemetry.z);
      playerGroupRef.current.rotation.y = playerTelemetry.yaw;
    }
    if (isSitting) {
      if (leftLegRef.current) leftLegRef.current.rotation.x = -Math.PI / 2.2;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -Math.PI / 2.2;
      if (leftArmRef.current) leftArmRef.current.rotation.x = -0.35;
      if (rightArmRef.current) rightArmRef.current.rotation.x = -0.35;
      if (bodyRef.current) bodyRef.current.position.y = 0;
    } else {
      const swing = playerTelemetry.isMoving ? Math.sin(playerTelemetry.walkPhase) * 0.55 : 0;
      const bob = playerTelemetry.isMoving ? Math.abs(Math.sin(playerTelemetry.walkPhase)) * 0.035 : 0;
      if (leftLegRef.current) leftLegRef.current.rotation.x = swing;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;
      if (leftArmRef.current) leftArmRef.current.rotation.x = -swing * 0.7;
      if (rightArmRef.current) rightArmRef.current.rotation.x = swing * 0.7;
      if (bodyRef.current) bodyRef.current.position.y = bob;
    }

    // 3. Subtle proximity detection (for visual glow affordance without text)
    const dDesk = Math.hypot(playerTelemetry.x - 2.25, playerTelemetry.z - -1.24) < 1.35;
    const dGuitar = Math.hypot(playerTelemetry.x - 2.7, playerTelemetry.z - 0.58) < 1.05;
    const dMirror = Math.hypot(playerTelemetry.x - -2.3, playerTelemetry.z - 1.15) < 1.15;
    if (
      dDesk !== proxCache.current.nearDesk ||
      dGuitar !== proxCache.current.nearGuitar ||
      dMirror !== proxCache.current.nearMirror
    ) {
      proxCache.current = { nearDesk: dDesk, nearGuitar: dGuitar, nearMirror: dMirror };
      setProximity(proxCache.current);
    }

    // 4. Camera Rig update
    if (focus.type !== "none" && focusVectors) {
      camera.position.lerp(focusVectors.camPos, 0.1);
      currentLookAt.current.lerp(focusVectors.lookAt, 0.1);
      camera.lookAt(currentLookAt.current);
    } else if (cameraMode === "first" || isSitting) {
      const eyeY = isSitting ? 1.24 : 1.18;
      const eyeX = isSitting ? 1.92 : playerTelemetry.x;
      const eyeZ = isSitting ? -1.24 : playerTelemetry.z;
      const eyePos = new THREE.Vector3(eyeX, eyeY, eyeZ);
      const lookDist = 2.0;
      const lookTarget = new THREE.Vector3(
        eyeX - Math.sin(cameraRigInput.yaw) * Math.cos(cameraRigInput.pitch) * lookDist,
        eyeY - Math.sin(cameraRigInput.pitch) * lookDist,
        eyeZ - Math.cos(cameraRigInput.yaw) * Math.cos(cameraRigInput.pitch) * lookDist
      );
      camera.position.lerp(eyePos, 0.2);
      currentLookAt.current.lerp(lookTarget, 0.22);
      camera.lookAt(currentLookAt.current);
    } else {
      // Third-person follow camera (clamped softly so it stays clear of outer walls)
      const camDist = 2.45;
      const rawX = playerTelemetry.x + Math.sin(cameraRigInput.yaw) * Math.cos(cameraRigInput.pitch) * camDist;
      const rawY = 1.05 + Math.sin(cameraRigInput.pitch) * camDist;
      const rawZ = playerTelemetry.z + Math.cos(cameraRigInput.yaw) * Math.cos(cameraRigInput.pitch) * camDist;

      // Clamp camera inside outer room/balcony envelope so walls and ceiling don't block the view
      const clampedX = THREE.MathUtils.clamp(rawX, -4.2, 3.05);
      const clampedY = THREE.MathUtils.clamp(rawY, 0.65, 2.72);
      const clampedZ = THREE.MathUtils.clamp(rawZ, -1.95, 3.22);

      const targetCam = new THREE.Vector3(clampedX, clampedY, clampedZ);
      const targetLook = new THREE.Vector3(playerTelemetry.x, 0.92, playerTelemetry.z);
      camera.position.lerp(targetCam, 0.14);
      currentLookAt.current.lerp(targetLook, 0.16);
      camera.lookAt(currentLookAt.current);
    }
  });

  // Hide character mesh when in First-Person mode or seated in first-person
  return (
    <group ref={playerGroupRef} visible={cameraMode === "third" && !isSitting}>
      <group ref={bodyRef}>
        {/* Legs */}
        <mesh ref={leftLegRef} position={[-0.075, 0.22, 0]} castShadow>
          <capsuleGeometry args={[0.048, 0.24, 6, 12]} />
          <meshStandardMaterial color="#384052" roughness={0.75} />
        </mesh>
        <mesh ref={rightLegRef} position={[0.075, 0.22, 0]} castShadow>
          <capsuleGeometry args={[0.048, 0.24, 6, 12]} />
          <meshStandardMaterial color="#384052" roughness={0.75} />
        </mesh>

        {/* Cozy Sweater Torso */}
        <RoundedBox args={[0.28, 0.36, 0.18]} radius={0.07} smoothness={4} position={[0, 0.56, 0]} castShadow>
          <meshStandardMaterial color="#c97a5b" roughness={0.82} />
        </RoundedBox>

        {/* Arms */}
        <mesh ref={leftArmRef} position={[-0.19, 0.56, 0]} castShadow>
          <capsuleGeometry args={[0.04, 0.22, 6, 10]} />
          <meshStandardMaterial color="#c97a5b" roughness={0.82} />
        </mesh>
        <mesh ref={rightArmRef} position={[0.19, 0.56, 0]} castShadow>
          <capsuleGeometry args={[0.04, 0.22, 6, 10]} />
          <meshStandardMaterial color="#c97a5b" roughness={0.82} />
        </mesh>

        {/* Stylized Head */}
        <group position={[0, 0.91, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.155, 20, 20]} />
            <meshStandardMaterial color="#f5cfb0" roughness={0.7} />
          </mesh>
          {/* Hair cap */}
          <mesh position={[0, 0.045, -0.02]} castShadow>
            <sphereGeometry args={[0.16, 18, 18, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
            <meshStandardMaterial color="#2a211b" roughness={0.85} />
          </mesh>
          {/* Eyes (facing +Z local forward) */}
          <mesh position={[-0.052, 0.01, 0.138]}>
            <sphereGeometry args={[0.016, 10, 10]} />
            <meshBasicMaterial color="#1f1814" />
          </mesh>
          <mesh position={[0.052, 0.01, 0.138]}>
            <sphereGeometry args={[0.016, 10, 10]} />
            <meshBasicMaterial color="#1f1814" />
          </mesh>
        </group>
      </group>
    </group>
  );
}
