export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

// Room bounds including L-shaped balcony:
// Interior: x [-3.2, 3.2], z [-2.1, 2.1]
// Left balcony: x [-4.5, -3.2], z [-2.1, 3.4]
// Bottom balcony: x [-4.5, 3.3], z [2.1, 3.4]
export const FURNITURE_COLLIDERS: BoxCollider[] = [
  // Bed (top-left)
  { minX: -3.15, maxX: -1.18, minZ: -2.05, maxZ: -0.78 },
  // Round side table (mid-left)
  { minX: -3.05, maxX: -2.38, minZ: -0.68, maxZ: -0.02 },
  // Standing mirror (bottom-left)
  { minX: -2.92, maxX: -2.18, minZ: 0.92, maxZ: 1.58 },
  // Drawer cabinet (bottom-center)
  { minX: -0.18, maxX: 0.82, minZ: 1.52, maxZ: 2.08 },
  // Desk (top-right)
  { minX: 2.32, maxX: 3.18, minZ: -2.05, maxZ: -0.42 },
  // Desk chair
  { minX: 1.52, maxX: 2.1, minZ: -1.52, maxZ: -0.92 },
  // Trash bin
  { minX: 2.58, maxX: 2.98, minZ: -0.38, maxZ: 0.02 },
  // Laundry basket (bottom-right)
  { minX: 2.42, maxX: 3.04, minZ: 1.32, maxZ: 1.96 },
  // Acoustic guitar
  { minX: 2.74, maxX: 3.16, minZ: 0.36, maxZ: 0.82 },
];

export const WALL_COLLIDERS: BoxCollider[] = [
  // Top interior wall
  { minX: -3.3, maxX: 3.3, minZ: -2.28, maxZ: -2.02 },
  // Right interior wall
  { minX: 3.12, maxX: 3.35, minZ: -2.2, maxZ: 2.2 },
  // Left interior wall (solid — window doesn't let player walk out)
  { minX: -3.32, maxX: -3.08, minZ: -2.2, maxZ: 2.2 },
  // Bottom interior wall LEFT of sliding door (x: -3.25 to +1.12)
  { minX: -3.28, maxX: 1.12, minZ: 2.0, maxZ: 2.22 },
  // Bottom interior wall RIGHT of sliding door (x: +2.28 to +3.35)
  { minX: 2.28, maxX: 3.35, minZ: 2.0, maxZ: 2.22 },
];

// Sliding door blocker when closed
export const SLIDING_DOOR_COLLIDER: BoxCollider = {
  minX: 1.1,
  maxX: 2.3,
  minZ: 2.0,
  maxZ: 2.22,
};

const PLAYER_RADIUS = 0.24;

export function resolvePlayerCollision(
  nextX: number,
  nextZ: number,
  doorOpenAmount: number
): { x: number; z: number } {
  let x = nextX;
  let z = nextZ;

  // Outer balcony / room perimeter clamp
  const minBoundX = z > 2.1 ? -4.32 : -4.32;
  const maxBoundX = z > 2.1 ? 3.1 : 3.05;
  const minBoundZ = -1.92;
  const maxBoundZ = 3.18;

  // If in left balcony strip (x < -3.2) before top wall (-2.1)
  if (x < -3.2 && z < -2.1) {
    z = -2.1;
  }

  x = Math.max(minBoundX, Math.min(maxBoundX, x));
  z = Math.max(minBoundZ, Math.min(maxBoundZ, z));

  const colliders = [...FURNITURE_COLLIDERS, ...WALL_COLLIDERS];
  if (doorOpenAmount < 0.65) {
    colliders.push(SLIDING_DOOR_COLLIDER);
  }

  // Push out of each AABB
  for (const box of colliders) {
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
        // Inside box: push out toward nearest edge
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

  return { x, z };
}
