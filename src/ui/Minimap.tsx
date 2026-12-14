import { useEffect, useRef } from "react";
import { cameraRigInput, playerTelemetry } from "../store/useRoomStore";

// Maps world coordinates: x [-4.6, 3.4] (8.0m), z [-2.2, 3.5] (5.7m)
const W_MIN_X = -4.6;
const W_MAX_X = 3.4;
const W_MIN_Z = -2.2;
const W_MAX_Z = 3.5;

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
        const pad = 10;
        const sx = (w - pad * 2) / (W_MAX_X - W_MIN_X);
        const sz = (h - pad * 2) / (W_MAX_Z - W_MIN_Z);
        const scale = Math.min(sx, sz);

        const toX = (wx: number) => pad + (wx - W_MIN_X) * scale;
        const toY = (wz: number) => pad + (wz - W_MIN_Z) * scale;

        ctx.clearRect(0, 0, w, h);

        // L-Shaped Balcony
        ctx.fillStyle = "rgba(215, 212, 205, 0.22)";
        ctx.fillRect(toX(-4.5), toY(-2.1), 1.3 * scale, 5.5 * scale);
        ctx.fillRect(toX(-3.2), toY(2.1), 6.5 * scale, 1.3 * scale);

        // Interior Room Floor
        ctx.fillStyle = "rgba(196, 154, 110, 0.35)";
        ctx.fillRect(toX(-3.2), toY(-2.1), 6.4 * scale, 4.2 * scale);

        // Furniture silhouettes (matching floorplan!)
        ctx.fillStyle = "rgba(245, 238, 224, 0.55)";
        // Bed (top-left)
        ctx.fillRect(toX(-3.12), toY(-2.02), 1.88 * scale, 1.18 * scale);
        // Side table
        ctx.beginPath();
        ctx.arc(toX(-2.72), toY(-0.35), 0.3 * scale, 0, Math.PI * 2);
        ctx.fill();
        // Mirror
        ctx.fillRect(toX(-2.72), toY(1.05), 0.36 * scale, 0.45 * scale);
        // Cabinet
        ctx.fillRect(toX(-0.14), toY(1.58), 0.92 * scale, 0.46 * scale);
        // Desk (top-right)
        ctx.fillStyle = "rgba(226, 168, 86, 0.65)";
        ctx.fillRect(toX(2.36), toY(-2.02), 0.78 * scale, 1.56 * scale);
        // Chair
        ctx.beginPath();
        ctx.arc(toX(1.83), toY(-1.24), 0.24 * scale, 0, Math.PI * 2);
        ctx.fill();
        // Laundry basket
        ctx.fillStyle = "rgba(245, 238, 224, 0.45)";
        ctx.beginPath();
        ctx.arc(toX(2.72), toY(1.64), 0.25 * scale, 0, Math.PI * 2);
        ctx.fill();

        // Room Walls
        ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        // Top, right, bottom-right, bottom-left, left
        ctx.moveTo(toX(-3.2), toY(-2.1));
        ctx.lineTo(toX(3.2), toY(-2.1));
        ctx.lineTo(toX(3.2), toY(2.1));
        ctx.lineTo(toX(2.25), toY(2.1));
        ctx.moveTo(toX(1.15), toY(2.1));
        ctx.lineTo(toX(-3.2), toY(2.1));
        ctx.lineTo(toX(-3.2), toY(-2.1));
        ctx.stroke();

        // Sliding door line
        ctx.strokeStyle = "#7dd3fc";
        ctx.lineWidth = 2;
        ctx.beginPath();
        const doorX = 1.15 + (1 - playerTelemetry.doorOpen) * 1.1;
        ctx.moveTo(toX(1.15), toY(2.1));
        ctx.lineTo(toX(doorX), toY(2.1));
        ctx.stroke();

        // Camera FOV cone + Player dot
        const px = toX(playerTelemetry.x);
        const py = toY(playerTelemetry.z);
        const camForwardAngle = Math.atan2(-Math.sin(cameraRigInput.yaw), -Math.cos(cameraRigInput.yaw));

        ctx.save();
        ctx.translate(px, py);
        // Canvas Y is +Z, Canvas X is +X -> angle from +X or -Y
        ctx.rotate(Math.atan2(Math.sin(cameraRigInput.yaw), -Math.cos(cameraRigInput.yaw)) * -1);
        // Simpler: draw cone directly using world-to-canvas direction
        ctx.restore();

        // Draw FOV cone using exact unit vector (-sin(yaw), -cos(yaw))
        const dirAngle = Math.atan2(-Math.cos(cameraRigInput.yaw), -Math.sin(cameraRigInput.yaw));
        ctx.fillStyle = "rgba(226, 168, 86, 0.28)";
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.arc(px, py, 20, dirAngle - 0.52, dirAngle + 0.52);
        ctx.closePath();
        ctx.fill();

        // Player facing arrow dot
        const pAngle = Math.atan2(Math.cos(playerTelemetry.yaw), Math.sin(playerTelemetry.yaw));
        ctx.fillStyle = "#f6d59b";
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#181410";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Unused variable guard
        void camForwardAngle;
        void pAngle;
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
