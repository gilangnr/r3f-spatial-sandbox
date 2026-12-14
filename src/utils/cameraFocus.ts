import * as THREE from "three";
import type { FocusVectors } from "../store/useRoomStore";

export function computeMeshFocusVectors(
  mesh: THREE.Object3D,
  camera: THREE.PerspectiveCamera,
  objWidth: number,
  objHeight: number,
  paddingFactor = 0.8
): FocusVectors {
  mesh.updateWorldMatrix(true, false);
  const center = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  mesh.getWorldPosition(center);
  mesh.getWorldQuaternion(quat);

  const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(quat).normalize();
  const fovRad = THREE.MathUtils.degToRad(camera.fov);
  const tanHalfFov = Math.tan(fovRad / 2);

  const distH = objHeight / paddingFactor / (2 * tanHalfFov);
  const distW = objWidth / paddingFactor / (2 * tanHalfFov * camera.aspect);
  const dist = Math.max(distH, distW);

  const camPos = center.clone().addScaledVector(normal, dist);
  return { camPos, lookAt: center };
}
