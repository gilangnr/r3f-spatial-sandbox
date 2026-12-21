import { LAYOUT_ITEMS, LayoutItemId, RoomLayout } from "./layout";

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const WALL_COLLIDERS: BoxCollider[] = [
  // Top interior wall (z = -1.10)
  { minX: -1.55, maxX: 1.55, minZ: -1.24, maxZ: -1.06 },
  // Right interior wall (x = +1.45)
  { minX: 1.41, maxX: 1.6, minZ: -1.18, maxZ: 1.18 },
  // Left interior wall (x = -1.45)
  { minX: -1.54, maxX: -1.41, minZ: -1.18, maxZ: 1.18 },
  // Bottom interior wall LEFT of sliding door (x: -1.48 to +0.48)
  { minX: -1.52, maxX: 0.48, minZ: 1.05, maxZ: 1.2 },
  // Bottom interior wall RIGHT of sliding door (x: +1.12 to +1.55)
  { minX: 1.12, maxX: 1.55, minZ: 1.05, maxZ: 1.2 },
];

export const SLIDING_DOOR_COLLIDER: BoxCollider = {
  minX: 0.47,
  maxX: 1.13,
  minZ: 1.05,
  maxZ: 1.2,
};

const PLAYER_RADIUS = 0.17;

export function resolvePlayerCollision(
  nextX: number,
  nextZ: number,
  doorOpenAmount: number,
  layout: RoomLayout
): { x: number; z: number } {
  let x = nextX;
  let z = nextZ;

  const minBoundX = -2.24;
  const maxBoundX = 1.34;
  const minBoundZ = -0.96;
  const maxBoundZ = 1.88;

  if (x < -1.45 && z < -1.05) {
    z = -1.05;
  }

  x = Math.max(minBoundX, Math.min(maxBoundX, x));
  z = Math.max(minBoundZ, Math.min(maxBoundZ, z));

  // 1. Resolve static AABB walls & sliding door
  const walls = [...WALL_COLLIDERS];
  if (doorOpenAmount < 0.65) {
    walls.push(SLIDING_DOOR_COLLIDER);
  }

  for (const box of walls) {
    const cx = Math.max(box.minX, Math.min(x, box.maxX));
    const cz = Math.max(box.minZ, Math.min(z, box.maxZ));
    const dx = x - cx;
    const dz = z - cz;
    const distSq = dx * dx + dz * dz;

    if (distSq < PLAYER_RADIUS * PLAYER_RADIUS) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const push = PLAYER_RADIUS - dist;
        x += (dx / dist) * push;
        z += (dz / dist) * push;
      } else {
        const toLeft = Math.abs(x - box.minX);
        const toRight = Math.abs(box.maxX - x);
        const toTop = Math.abs(z - box.minZ);
        const toBot = Math.abs(box.maxZ - z);
        const m = Math.min(toLeft, toRight, toTop, toBot);
        if (m === toLeft) x = box.minX - PLAYER_RADIUS;
        else if (m === toRight) x = box.maxX + PLAYER_RADIUS;
        else if (m === toTop) z = box.minZ - PLAYER_RADIUS;
        else z = box.maxZ + PLAYER_RADIUS;
      }
    }
  }

  // 2. Resolve dynamic rotated 2D OBB furniture from current user layout
  for (const id of Object.keys(layout) as LayoutItemId[]) {
    const item = layout[id];
    const meta = LAYOUT_ITEMS[id];
    const halfW = meta.w / 2;
    const halfD = meta.d / 2;

    // Transform player position into furniture's local XZ space (rotate by -rotY)
    const relX = x - item.x;
    const relZ = z - item.z;
    const cos = Math.cos(item.rotY);
    const sin = Math.sin(item.rotY);
    // Three.js Y rotation: worldX = lx*cos + lz*sin, worldZ = -lx*sin + lz*cos
    // Inverse transform: lx = relX*cos - relZ*sin, lz = relX*sin + relZ*cos
    const lx = relX * cos - relZ * sin;
    const lz = relX * sin + relZ * cos;

    const clampedX = Math.max(-halfW, Math.min(lx, halfW));
    const clampedZ = Math.max(-halfD, Math.min(lz, halfD));
    const dlx = lx - clampedX;
    const dlz = lz - clampedZ;
    const distSq = dlx * dlx + dlz * dlz;

    if (distSq < PLAYER_RADIUS * PLAYER_RADIUS) {
      const dist = Math.sqrt(distSq);
      let pushLx = 0;
      let pushLz = 0;

      if (dist > 0.0001) {
        const push = PLAYER_RADIUS - dist;
        pushLx = (dlx / dist) * push;
        pushLz = (dlz / dist) * push;
      } else {
        const toLeft = Math.abs(lx + halfW);
        const toRight = Math.abs(halfW - lx);
        const toBack = Math.abs(lz + halfD);
        const toFront = Math.abs(halfD - lz);
        const m = Math.min(toLeft, toRight, toBack, toFront);
        if (m === toLeft) pushLx = -(halfW - (-lx)) - PLAYER_RADIUS;
        else if (m === toRight) pushLx = halfW - lx + PLAYER_RADIUS;
        else if (m === toBack) pushLz = -(halfD - (-lz)) - PLAYER_RADIUS;
        else pushLz = halfD - lz + PLAYER_RADIUS;
      }

      // Rotate push vector back to world XZ
      x += pushLx * cos + pushLz * sin;
      z += -pushLx * sin + pushLz * cos;
    }
  }

  return { x, z };
}
