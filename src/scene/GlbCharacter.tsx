import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useAnimations, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { playerTelemetry } from "../store/useRoomStore";

export type CharacterId = "cat" | "anime";

export interface CharacterConfig {
  modelUrl: string;
  targetHeight: number;
  yawOffset: number;
  idleFrames: [number, number] | null;
  walkMode: "quadruped" | "biped";
  useBindPoseForWalk: boolean;
  thirdTargetY: number;
  thirdCamDist: number;
  thirdBaseY: number;
  thirdMinY: number;
  firstEyeY: number;
}

export const CHARACTER_CONFIGS: Record<CharacterId, CharacterConfig> = {
  cat: {
    modelUrl: "/models/an_animated_cat.glb",
    targetHeight: 0.24,
    yawOffset: -Math.PI / 2,
    idleFrames: null,
    walkMode: "quadruped",
    useBindPoseForWalk: true,
    thirdTargetY: 0.2,
    thirdCamDist: 0.96,
    thirdBaseY: 0.38,
    thirdMinY: 0.22,
    firstEyeY: 0.26,
  },
  anime: {
    modelUrl: "/models/kgirls01.glb",
    targetHeight: 0.94,
    yawOffset: 0,
    idleFrames: [0, 60],
    walkMode: "biped",
    useBindPoseForWalk: false,
    thirdTargetY: 0.58,
    thirdCamDist: 1.32,
    thirdBaseY: 0.78,
    thirdMinY: 0.42,
    firstEyeY: 0.84,
  },
};

interface SavedTransform {
  pos: THREE.Vector3;
  quat: THREE.Quaternion;
  scale: THREE.Vector3;
}

interface BoneControl {
  bone: THREE.Object3D;
  restPos: THREE.Vector3;
  restQuat: THREE.Quaternion;
  restScale: THREE.Vector3;
  animPos: THREE.Vector3;
  animQuat: THREE.Quaternion;
  targetQuat: THREE.Quaternion;
  localPitchAxis: THREE.Vector3;
  localYawAxis: THREE.Vector3;
  localRollAxis: THREE.Vector3;
}

interface GlbCharacterProps {
  characterId: CharacterId;
  visible: boolean;
}

/**
 * Measure skinned bounds strictly in `referenceSpace` local coordinates
 * so parent transforms (player position/yaw) never pollute centering or floor alignment.
 */
function measureSkinnedBoundsLocal(
  root: THREE.Object3D,
  referenceSpace: THREE.Object3D
): { bbox: THREE.Box3; hasVerts: boolean } {
  const bbox = new THREE.Box3();
  const v = new THREE.Vector3();
  const refInv = referenceSpace.matrixWorld.clone().invert();
  const relMat = new THREE.Matrix4();
  let hasVerts = false;

  root.traverse((obj) => {
    const skinned = obj as THREE.SkinnedMesh;
    if (skinned.isSkinnedMesh && skinned.geometry?.attributes?.position) {
      relMat.copy(refInv).multiply(skinned.matrixWorld);
      const count = skinned.geometry.attributes.position.count;
      for (let i = 0; i < count; i++) {
        skinned.getVertexPosition(i, v);
        v.applyMatrix4(relMat);
        bbox.expandByPoint(v);
        hasVerts = true;
      }
    }
  });

  return { bbox, hasVerts };
}

function isDescendantOrSelf(node: THREE.Object3D, ancestor: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = node;
  while (cur) {
    if (cur === ancestor) return true;
    cur = cur.parent;
  }
  return false;
}

function GlbCharacterInner({ characterId, visible }: GlbCharacterProps) {
  const cfg = CHARACTER_CONFIGS[characterId];
  const { scene, animations } = useGLTF(cfg.modelUrl);

  const rootWrapperRef = useRef<THREE.Group>(null);
  const modelMountRef = useRef<THREE.Group>(null);

  const clippedAnimations = useMemo(() => {
    const source = animations[0];
    if (!source) return [];
    if (cfg.idleFrames) {
      return [THREE.AnimationUtils.subclip(source, "Idle", cfg.idleFrames[0], cfg.idleFrames[1], 30)];
    }
    const clone = source.clone();
    clone.name = "Idle";
    return [clone];
  }, [animations, cfg.idleFrames]);

  const { actions, mixer } = useAnimations(clippedAnimations, modelMountRef);

  const rigState = useRef<{
    ready: boolean;
    moveBlend: number;
    idleBlend: number;
    idleWaitTimer: number;
    idlePlaying: boolean;
    allBones: BoneControl[];
    bones: Record<string, BoneControl>;
  }>({
    ready: false,
    moveBlend: 0,
    idleBlend: 0,
    idleWaitTimer: 0,
    idlePlaying: false,
    allBones: [],
    bones: {},
  });

  useLayoutEffect(() => {
    const mount = modelMountRef.current;
    const wrapper = rootWrapperRef.current;
    if (!mount || !wrapper) return;

    // Snapshot pristine GLTF node transforms once so HMR / StrictMode / wardrobe switches stay 100% clean
    if (!scene.userData.__origTransforms) {
      const origMap = new Map<THREE.Object3D, SavedTransform>();
      scene.traverse((obj) => {
        origMap.set(obj, {
          pos: obj.position.clone(),
          quat: obj.quaternion.clone(),
          scale: obj.scale.clone(),
        });
      });
      scene.userData.__origTransforms = origMap;
    } else {
      const origMap = scene.userData.__origTransforms as Map<THREE.Object3D, SavedTransform>;
      scene.traverse((obj) => {
        const saved = origMap.get(obj);
        if (saved) {
          obj.position.copy(saved.pos);
          obj.quaternion.copy(saved.quat);
          obj.scale.copy(saved.scale);
        }
      });
    }

    const skinnedMeshes: THREE.SkinnedMesh[] = [];
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        obj.frustumCulled = false;
      }
      if ((obj as THREE.SkinnedMesh).isSkinnedMesh) {
        skinnedMeshes.push(obj as THREE.SkinnedMesh);
      }
    });

    wrapper.position.set(0, 0, 0);
    wrapper.rotation.set(0, 0, 0);
    wrapper.scale.set(1, 1, 1);
    mount.position.set(0, 0, 0);
    mount.rotation.set(0, 0, 0);
    mount.scale.set(1, 1, 1);

    // 1. Sample Idle frame 0 to capture upright Idle quaternions & horizontal paw center in wrapper-local space
    const idle = actions["Idle"];
    if (idle) {
      idle.reset().setEffectiveWeight(1).play();
      mixer.update(0);
    }

    const idleQuats = new Map<THREE.Object3D, THREE.Quaternion>();
    const idlePositions = new Map<THREE.Object3D, THREE.Vector3>();
    scene.traverse((obj) => {
      idleQuats.set(obj, obj.quaternion.clone());
      idlePositions.set(obj, obj.position.clone());
    });

    mount.rotation.set(0, cfg.yawOffset, 0);
    wrapper.updateMatrixWorld(true);
    const idleBounds = measureSkinnedBoundsLocal(scene, wrapper);
    const idleCenter = new THREE.Vector3();
    if (idleBounds.hasVerts) {
      idleBounds.bbox.getCenter(idleCenter);
    }

    // 2. For quadruped cat, recover standing Bind Pose strictly in mount-world space (immune to playerGroup x/z/yaw!)
    const bodyRootBone = cfg.useBindPoseForWalk ? scene.getObjectByName("j_body_00_12") : null;

    if (cfg.useBindPoseForWalk && bodyRootBone) {
      if (idle) idle.stop();
      mount.rotation.set(0, 0, 0);
      wrapper.updateMatrixWorld(true);

      // Premultiply every model-space bind matrix by mount.matrixWorld so parent transforms (playerGroup yaw/pos) cancel out cleanly!
      const mountWorld = mount.matrixWorld.clone();
      const bindWorld = new Map<THREE.Object3D, THREE.Matrix4>();
      for (const sm of skinnedMeshes) {
        const skel = sm.skeleton;
        if (!skel) continue;
        for (let i = 0; i < skel.bones.length; i++) {
          const b = skel.bones[i];
          if (b && !bindWorld.has(b)) {
            const bm = skel.boneInverses[i].clone().invert();
            bm.premultiply(mountWorld);
            bindWorld.set(b, bm);
          }
        }
      }

      // Align un-skinned master controller j_body_00_12 to hip bind position in j_root_01_11's orientation frame
      const spine1 = scene.getObjectByName("j_spine_1_02_13");
      const jRoot = scene.getObjectByName("j_root_01_11");
      if (spine1 && jRoot && bindWorld.has(spine1)) {
        const hipBindWorldPos = new THREE.Vector3().setFromMatrixPosition(bindWorld.get(spine1)!);
        const alignedBodyWorld = jRoot.matrixWorld.clone();
        alignedBodyWorld.setPosition(hipBindWorldPos);
        bindWorld.set(bodyRootBone, alignedBodyWorld);
      }

      const applyBindRecursive = (node: THREE.Object3D) => {
        if (isDescendantOrSelf(node, bodyRootBone) && bindWorld.has(node) && node.parent) {
          node.parent.updateWorldMatrix(true, false);
          const localM = node.parent.matrixWorld.clone().invert().multiply(bindWorld.get(node)!);
          localM.decompose(node.position, node.quaternion, node.scale);

          const iq = idleQuats.get(node);
          if (iq && node.quaternion.dot(iq) < 0) {
            node.quaternion.set(
              -node.quaternion.x,
              -node.quaternion.y,
              -node.quaternion.z,
              -node.quaternion.w
            );
          }
        }
        node.updateWorldMatrix(false, false);
        for (const child of node.children) {
          applyBindRecursive(child);
        }
      };

      applyBindRecursive(scene);
      mount.rotation.set(0, cfg.yawOffset, 0);
      wrapper.updateMatrixWorld(true);
    }

    const activeBounds = cfg.useBindPoseForWalk ? measureSkinnedBoundsLocal(scene, wrapper) : idleBounds;
    if (activeBounds.hasVerts) {
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      activeBounds.bbox.getSize(size);
      activeBounds.bbox.getCenter(center);

      const horizCenterX = idleBounds.hasVerts ? idleCenter.x : center.x;
      const horizCenterZ = idleBounds.hasVerts ? idleCenter.z : center.z;

      const scale = cfg.targetHeight / Math.max(0.001, size.y);
      mount.scale.setScalar(scale);
      mount.position.set(
        -horizCenterX * scale,
        -activeBounds.bbox.min.y * scale,
        -horizCenterZ * scale
      );
    }

    wrapper.updateMatrixWorld(true);

    // 3. Cache animated skeleton bones and their local pitch/yaw/roll axes relative to wrapper (+Z fwd, +Y up, +X left)
    const rootQuat = new THREE.Quaternion();
    wrapper.getWorldQuaternion(rootQuat);
    const rootInvQuat = rootQuat.clone().invert();

    const seenBones = new Set<THREE.Object3D>();
    const allBones: BoneControl[] = [];
    const bones: Record<string, BoneControl> = {};

    for (const sm of skinnedMeshes) {
      for (const bone of sm.skeleton?.bones ?? []) {
        if (!bone || seenBones.has(bone)) continue;
        if (bodyRootBone && !isDescendantOrSelf(bone, bodyRootBone)) continue;
        seenBones.add(bone);

        const worldQ = new THREE.Quaternion();
        bone.getWorldQuaternion(worldQ);
        const relInvQ = rootInvQuat.clone().multiply(worldQ).invert();

        const localPitchAxis = new THREE.Vector3(1, 0, 0).applyQuaternion(relInvQ).normalize();
        const localYawAxis = new THREE.Vector3(0, 1, 0).applyQuaternion(relInvQ).normalize();
        const localRollAxis = new THREE.Vector3(0, 0, 1).applyQuaternion(relInvQ).normalize();

        const initAnimPos = idlePositions.get(bone) ?? bone.position;
        const initAnimQuat = idleQuats.get(bone) ?? bone.quaternion;

        const ctrl: BoneControl = {
          bone,
          restPos: bone.position.clone(),
          restQuat: bone.quaternion.clone(),
          restScale: bone.scale.clone(),
          animPos: initAnimPos.clone(),
          animQuat: initAnimQuat.clone(),
          targetQuat: bone.quaternion.clone(),
          localPitchAxis,
          localYawAxis,
          localRollAxis,
        };
        allBones.push(ctrl);
        if (bone.name) {
          bones[bone.name] = ctrl;
        }
      }
    }

    if (idle) {
      idle.stop();
    }

    rigState.current.allBones = allBones;
    rigState.current.bones = bones;
    rigState.current.moveBlend = 0;
    rigState.current.idleBlend = 0;
    rigState.current.idleWaitTimer = 0;
    rigState.current.idlePlaying = false;
    rigState.current.ready = true;
  }, [scene, actions, mixer, cfg.targetHeight, cfg.yawOffset, cfg.useBindPoseForWalk]);

  useEffect(() => {
    const idle = actions["Idle"];
    if (!idle) return;
    idle.stop();
    return () => {
      idle.stop();
    };
  }, [actions]);

  const tmpQuat = useMemo(() => new THREE.Quaternion(), []);

  useFrame((state, delta) => {
    if (!visible || !rigState.current.ready) return;
    const dt = Math.min(delta, 0.05);
    const rs = rigState.current;
    const isMoving = playerTelemetry.isMoving;
    const idle = actions["Idle"];

    if (isMoving) {
      rs.idleWaitTimer = 0;
    } else {
      rs.idleWaitTimer += Math.min(delta, 0.2);
    }

    const wantIdle = !isMoving && rs.idleWaitTimer >= 2.0;

    if (idle) {
      if (wantIdle && !rs.idlePlaying) {
        idle.reset().setEffectiveWeight(1).setLoop(THREE.LoopRepeat, Infinity).play();
        idle.paused = true; // Hold frame 0 while sitting down cleanly, then unpause once seated
        mixer.update(0);
        rs.idlePlaying = true;
      } else if (wantIdle && rs.idlePlaying && rs.idleBlend > 0.78 && idle.paused) {
        idle.paused = false;
      } else if (!wantIdle && rs.idlePlaying) {
        idle.paused = true;
        if (rs.idleBlend < 0.01) {
          idle.stop();
          rs.idlePlaying = false;
        }
      }
    }

    // Snapshot pure Idle pose written by mixer before applying standing/walk blend
    if (rs.idlePlaying) {
      for (let i = 0; i < rs.allBones.length; i++) {
        const c = rs.allBones[i];
        c.animPos.copy(c.bone.position);
        c.animQuat.copy(c.bone.quaternion);
      }
    }

    const strideIntensity = isMoving
      ? Math.max(playerTelemetry.moveSpeed, Math.min(0.62, Math.abs(playerTelemetry.turnRate) * 0.75))
      : 0;
    rs.moveBlend = THREE.MathUtils.lerp(rs.moveBlend, strideIntensity, Math.min(1, dt * 11));
    rs.idleBlend = THREE.MathUtils.lerp(
      rs.idleBlend,
      wantIdle ? 1 : 0,
      Math.min(1, dt * (wantIdle ? 5.8 : 13))
    );

    const m = rs.moveBlend;
    const idleW = rs.idleBlend;
    const activeStandW = 1 - idleW;

    if (activeStandW < 0.002) {
      if (rootWrapperRef.current) rootWrapperRef.current.position.y = 0;
      return;
    }

    for (let i = 0; i < rs.allBones.length; i++) {
      const c = rs.allBones[i];
      c.targetQuat.copy(c.restQuat);
    }

    const setBoneDelta = (name: string, pitchRad: number, yawRad = 0, rollRad = 0) => {
      const ctrl = rs.bones[name];
      if (!ctrl) return;
      if (Math.abs(pitchRad) > 1e-4) {
        tmpQuat.setFromAxisAngle(ctrl.localPitchAxis, pitchRad);
        ctrl.targetQuat.multiply(tmpQuat);
      }
      if (Math.abs(yawRad) > 1e-4) {
        tmpQuat.setFromAxisAngle(ctrl.localYawAxis, yawRad);
        ctrl.targetQuat.multiply(tmpQuat);
      }
      if (Math.abs(rollRad) > 1e-4) {
        tmpQuat.setFromAxisAngle(ctrl.localRollAxis, rollRad);
        ctrl.targetQuat.multiply(tmpQuat);
      }
    };

    if (cfg.walkMode === "quadruped") {
      const phase = playerTelemetry.walkPhase * 1.15;
      const curve = playerTelemetry.turnCurvature;
      const tailLag = playerTelemetry.tailLag;

      const flSwing = Math.sin(phase) * 0.38 * m;
      const frSwing = -flSwing;
      const blSwing = Math.sin(phase + Math.PI) * 0.34 * m;
      const brSwing = -blSwing;

      const flLift = Math.max(0, Math.cos(phase)) * m;
      const frLift = Math.max(0, Math.cos(phase + Math.PI)) * m;
      const blLift = Math.max(0, Math.cos(phase + Math.PI)) * m;
      const brLift = Math.max(0, Math.cos(phase)) * m;

      // 4-leg diagonal stride
      setBoneDelta("j_l_humerous_031_42", -flSwing);
      setBoneDelta("j_r_humerous_037_48", -frSwing);
      setBoneDelta("j_l_elbow_032_43", -0.22 * flLift);
      setBoneDelta("j_r_elbow_038_49", -0.22 * frLift);
      setBoneDelta("j_l_wrist_033_44", 0.45 * flLift + Math.max(0, flSwing) * 0.22);
      setBoneDelta("j_r_wrist_039_50", 0.45 * frLift + Math.max(0, frSwing) * 0.22);

      setBoneDelta("j_l_femur_050_61", -blSwing);
      setBoneDelta("j_r_femur_055_66", -brSwing);
      setBoneDelta("j_l_knee_051_62", 0.38 * blLift);
      setBoneDelta("j_r_knee_056_67", 0.38 * brLift);
      setBoneDelta("j_l_ankle_052_63", -0.22 * blLift);
      setBoneDelta("j_r_ankle_057_68", -0.22 * brLift);

      // Organic sinuous spine C-curve + subtle feline walk weave ("ngeleok-leok") & head lead-in on turns!
      const walkWeave = Math.sin(phase) * 0.055 * m;
      const bodyBank = -curve * 0.085;
      setBoneDelta("j_body_00_12", 0, 0, bodyBank);
      setBoneDelta("j_spine_1_02_13", 0, curve * 0.11 + walkWeave * 0.5, 0);
      setBoneDelta("j_spine_2_03_14", Math.cos(phase * 2) * 0.018 * m, curve * 0.15 + walkWeave, Math.sin(phase) * 0.025 * m);
      setBoneDelta("j_spine_3_04_15", 0, curve * 0.15 + walkWeave * 0.7, 0);
      setBoneDelta("j_spine_4_05_16", 0, curve * 0.12 - walkWeave * 0.4, 0);
      setBoneDelta("j_neck_base_06_17", 0, curve * 0.2, 0);
      setBoneDelta("j_neck_1_07_18", 0, curve * 0.16, 0);
      setBoneDelta("j_head_08_19", -Math.cos(phase * 2) * 0.022 * m, curve * 0.28, -bodyBank * 0.7);

      // Proud upward J-curved tail with silky follow-through trail behind body curvature
      const idleSway = Math.sin(state.clock.elapsedTime * 2.2) * 0.06 * (1 - m);
      const walkSway = Math.sin(phase) * 0.09 * m;
      const tailTrailRoll = tailLag * 0.22;
      const tailTrailYaw = tailLag * 0.14;
      setBoneDelta("j_tail_1_043_54", 0.68, tailTrailYaw, idleSway + walkSway + tailTrailRoll);
      setBoneDelta("j_tail_2_044_55", 0.26, tailTrailYaw * 1.1, idleSway * 0.9 + Math.sin(phase - 0.5) * 0.09 * m + tailTrailRoll * 0.9);
      setBoneDelta("j_tail_3_045_56", 0.2, tailTrailYaw * 0.9, Math.sin(phase - 1.0) * 0.1 * m + tailTrailRoll * 0.7);
      setBoneDelta("j_tail_4_046_57", 0.12, tailTrailYaw * 0.7, Math.sin(phase - 1.5) * 0.09 * m + tailTrailRoll * 0.5);
      setBoneDelta("j_tail_5_047_58", -0.06, 0, tailTrailRoll * 0.3);

      // Small upward clearance arc during stand <-> sit transition so hind toes never dip into the floor
      const transitionClearance = Math.sin(activeStandW * Math.PI) * 0.009;
      if (rootWrapperRef.current) {
        rootWrapperRef.current.position.y =
          Math.abs(Math.sin(phase)) * 0.005 * m * activeStandW + transitionClearance;
      }
    } else {
      // Biped walk gait
      const phase = playerTelemetry.walkPhase * 0.95;
      const swing = Math.sin(phase) * 0.62 * m;
      const oppSwing = -swing;

      const lKneeBend = (-0.22 + Math.max(0, Math.sin(phase + 0.7)) * 0.72) * m;
      const rKneeBend = (-0.22 + Math.max(0, Math.sin(phase + Math.PI + 0.7)) * 0.72) * m;

      setBoneDelta("CATRigLLeg1_01", -swing);
      setBoneDelta("CATRigRLeg1_04", -oppSwing);
      setBoneDelta("CATRigLLeg2_02", lKneeBend);
      setBoneDelta("CATRigRLeg2_05", rKneeBend);

      setBoneDelta("CATRigLArm1_015", 0.42 * m + oppSwing * 0.65, 0, -0.18 * m);
      setBoneDelta("CATRigRArm1_025", 0.42 * m + swing * 0.65, 0, 0.18 * m);
      setBoneDelta("CATRigLArm2_016", 0.25 * m - Math.max(0, oppSwing) * 0.25);
      setBoneDelta("CATRigRArm2_026", 0.25 * m - Math.max(0, swing) * 0.25);

      setBoneDelta("CATRigSpine1_07", 0.05 * m, playerTelemetry.turnCurvature * 0.18, Math.sin(phase) * 0.045 * m);
      setBoneDelta("CATRigHeadbone_011", 0, playerTelemetry.turnCurvature * 0.22, 0);
      if (rootWrapperRef.current) {
        rootWrapperRef.current.position.y = Math.abs(Math.sin(phase)) * 0.026 * m;
      }
    }

    // Single-pass blend from Idle pose to Standing/Walking pose
    if (activeStandW >= 0.998 && !rs.idlePlaying) {
      for (let i = 0; i < rs.allBones.length; i++) {
        const c = rs.allBones[i];
        c.bone.position.copy(c.restPos);
        c.bone.quaternion.copy(c.targetQuat);
        c.bone.scale.copy(c.restScale);
      }
    } else {
      for (let i = 0; i < rs.allBones.length; i++) {
        const c = rs.allBones[i];
        c.bone.position.copy(c.animPos).lerp(c.restPos, activeStandW);
        c.bone.quaternion.copy(c.animQuat).slerp(c.targetQuat, activeStandW);
        c.bone.scale.copy(c.restScale);
      }
    }
  });

  return (
    <group ref={rootWrapperRef} visible={visible}>
      <group ref={modelMountRef}>
        <primitive object={scene} />
      </group>
    </group>
  );
}

export function GlbCharacter({ characterId, visible }: GlbCharacterProps) {
  return (
    <Suspense fallback={null}>
      <GlbCharacterInner key={characterId} characterId={characterId} visible={visible} />
    </Suspense>
  );
}

useGLTF.preload(CHARACTER_CONFIGS.cat.modelUrl);
useGLTF.preload(CHARACTER_CONFIGS.anime.modelUrl);
