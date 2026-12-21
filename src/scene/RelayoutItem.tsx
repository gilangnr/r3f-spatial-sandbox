import { ReactNode, useMemo } from "react";
import { ThreeEvent, useThree } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import * as THREE from "three";
import { isItemOverlapping, LAYOUT_ITEMS, LayoutItemId } from "../data/layout";
import { relayoutDragOffset, useRoomStore } from "../store/useRoomStore";

interface RelayoutItemProps {
  id: LayoutItemId;
  children: ReactNode;
}

const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const hitPoint = new THREE.Vector3();

export function RelayoutItem({ id, children }: RelayoutItemProps) {
  const { camera, raycaster } = useThree();
  const transform = useRoomStore((s) => s.layout[id]);
  const layout = useRoomStore((s) => s.layout);
  const isRelayoutMode = useRoomStore((s) => s.isRelayoutMode);
  const selectedItemId = useRoomStore((s) => s.selectedItemId);
  const selectItem = useRoomStore((s) => s.selectItem);
  const setDraggingItem = useRoomStore((s) => s.setDraggingItem);

  const isSelected = isRelayoutMode && selectedItemId === id;
  const overlapping = isRelayoutMode && isSelected ? isItemOverlapping(id, layout) : false;
  const meta = LAYOUT_ITEMS[id];

  const outlinePts = useMemo(() => {
    const hw = meta.w / 2 + 0.06;
    const hd = meta.d / 2 + 0.06;
    return [
      [-hw, 0.03, -hd],
      [hw, 0.03, -hd],
      [hw, 0.03, hd],
      [-hw, 0.03, hd],
      [-hw, 0.03, -hd],
    ] as [number, number, number][];
  }, [meta.w, meta.d]);

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (!isRelayoutMode) return;
    e.stopPropagation();
    selectItem(id);
    setDraggingItem(id);

    // Compute exact intersection with y=0 floor plane so drag has zero jump
    raycaster.setFromCamera(e.pointer, camera);
    if (raycaster.ray.intersectPlane(floorPlane, hitPoint)) {
      relayoutDragOffset.x = transform.x - hitPoint.x;
      relayoutDragOffset.z = transform.z - hitPoint.z;
    } else {
      relayoutDragOffset.x = 0;
      relayoutDragOffset.z = 0;
    }
  };

  const outlineColor = overlapping ? "#ef4444" : "#e2a856";

  return (
    <group
      position={[transform.x, 0, transform.z]}
      rotation={[0, transform.rotY, 0]}
      onPointerDown={handlePointerDown}
      onClick={(e) => {
        if (isRelayoutMode) e.stopPropagation();
      }}
    >
      {children}

      {isSelected && (
        <group>
          <Line points={outlinePts} color={outlineColor} lineWidth={2.5} />
          <mesh position={[0, 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[meta.w + 0.11, meta.d + 0.11]} />
            <meshBasicMaterial color={outlineColor} transparent opacity={0.22} depthWrite={false} />
          </mesh>
        </group>
      )}
    </group>
  );
}
