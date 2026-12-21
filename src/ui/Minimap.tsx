import { useEffect, useRef } from "react";
import { LAYOUT_ITEMS, LayoutItemId } from "../data/layout";
import { cameraRigInput, playerTelemetry, useRoomStore } from "../store/useRoomStore";

const W_MIN_X = -2.48;
const W_MAX_X = 1.58;
const W_MIN_Z = -1.18;
const W_MAX_Z = 2.12;

export function Minimap() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let raf = 0;
    const draw = () => {
      const c = canvasRef.current;
      if (c) {
        const ctx = c.getContext("2d")!;
        const w = c.width;
        const h = c.height;
        const pad = 8;
        const sx = (w - pad * 2) / (W_MAX_X - W_MIN_X);
        const sz = (h - pad * 2) / (W_MAX_Z - W_MIN_Z);
        const scale = Math.min(sx, sz);

        const toX = (wx: number) => pad + (wx - W_MIN_X) * scale;
        const toY = (wz: number) => pad + (wz - W_MIN_Z) * scale;

        ctx.clearRect(0, 0, w, h);

        // L-Shaped Balcony
        ctx.fillStyle = "rgba(215, 212, 205, 0.22)";
        ctx.fillRect(toX(-2.4), toY(-1.1), 0.95 * scale, 3.15 * scale);
        ctx.fillRect(toX(-1.45), toY(1.1), 2.95 * scale, 0.95 * scale);

        // Interior Room Floor (290x220)
        ctx.fillStyle = "rgba(196, 154, 110, 0.35)";
        ctx.fillRect(toX(-1.45), toY(-1.1), 2.9 * scale, 2.2 * scale);

        // Live Furniture Silhouettes (updated dynamically with user relayout!)
        const { layout } = useRoomStore.getState();
        for (const id of Object.keys(layout) as LayoutItemId[]) {
          const item = layout[id];
          const meta = LAYOUT_ITEMS[id];
          ctx.save();
          ctx.translate(toX(item.x), toY(item.z));
          ctx.rotate(-item.rotY);
          ctx.fillStyle =
            id === "desk" || id === "chair"
              ? "rgba(226, 168, 86, 0.65)"
              : "rgba(245, 238, 224, 0.55)";
          if (id === "sideTable" || id === "trashBin" || id === "laundry") {
            ctx.beginPath();
            ctx.arc(0, 0, (meta.w / 2) * scale, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillRect((-meta.w / 2) * scale, (-meta.d / 2) * scale, meta.w * scale, meta.d * scale);
          }
          ctx.restore();
        }

        // Room Walls
        ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(toX(-1.45), toY(-1.1));
        ctx.lineTo(toX(1.45), toY(-1.1));
        ctx.lineTo(toX(1.45), toY(1.1));
        ctx.lineTo(toX(1.12), toY(1.1));
        ctx.moveTo(toX(0.48), toY(1.1));
        ctx.lineTo(toX(-1.45), toY(1.1));
        ctx.lineTo(toX(-1.45), toY(-1.1));
        ctx.stroke();

        // Sliding door line
        ctx.strokeStyle = "#7dd3fc";
        ctx.lineWidth = 2;
        ctx.beginPath();
        const doorX = 0.48 + (1 - playerTelemetry.doorOpen) * 0.64;
        ctx.moveTo(toX(0.48), toY(1.1));
        ctx.lineTo(toX(doorX), toY(1.1));
        ctx.stroke();

        // Camera FOV cone + Player dot
        const px = toX(playerTelemetry.x);
        const py = toY(playerTelemetry.z);
        const dirAngle = Math.atan2(-Math.cos(cameraRigInput.yaw), -Math.sin(cameraRigInput.yaw));

        ctx.fillStyle = "rgba(226, 168, 86, 0.28)";
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.arc(px, py, 20, dirAngle - 0.52, dirAngle + 0.52);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#f6d59b";
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#181410";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="minimap-wrap" aria-label="Minimap ruangan">
      <canvas ref={canvasRef} width={154} height={116} className="minimap-canvas" />
    </div>
  );
}
