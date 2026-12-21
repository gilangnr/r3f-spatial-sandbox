import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { relayoutDragOffset, useRoomStore } from "../store/useRoomStore";

const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const hitPoint = new THREE.Vector3();
const pointerNdc = new THREE.Vector2();

export function RelayoutDragSystem() {
  const { camera, gl, raycaster } = useThree();
  const isRelayoutMode = useRoomStore((s) => s.isRelayoutMode);
  const draggingItemId = useRoomStore((s) => s.draggingItemId);

  useEffect(() => {
    if (!isRelayoutMode || !draggingItemId) return;

    const onPointerMove = (e: PointerEvent) => {
      const rect = gl.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointerNdc, camera);
      if (raycaster.ray.intersectPlane(floorPlane, hitPoint)) {
        useRoomStore.getState().updateItemTransform(draggingItemId, {
          x: hitPoint.x + relayoutDragOffset.x,
          z: hitPoint.z + relayoutDragOffset.z,
        });
      }
    };

    const onPointerUp = () => {
      useRoomStore.getState().setDraggingItem(null);
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [isRelayoutMode, draggingItemId, camera, gl, raycaster]);

  return null;
}
