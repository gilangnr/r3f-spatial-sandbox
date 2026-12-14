import { useRef, useState } from "react";
import { analogInput } from "../store/useRoomStore";

export function VirtualJoystick() {
  const baseRef = useRef<HTMLDivElement>(null);
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });
  const activePointerId = useRef<number | null>(null);
  const maxRadius = 34;

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobPos({ x: dx, y: dy });
    analogInput.x = dx / maxRadius;
    analogInput.y = dy / maxRadius;
  };

  const resetStick = () => {
    activePointerId.current = null;
    setKnobPos({ x: 0, y: 0 });
    analogInput.x = 0;
    analogInput.y = 0;
  };

  return (
    <div
      ref={baseRef}
      className="joystick-base"
      onPointerDown={(e) => {
        e.stopPropagation();
        activePointerId.current = e.pointerId;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        updateStick(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        updateStick(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (activePointerId.current === e.pointerId) resetStick();
      }}
      onPointerCancel={resetStick}
    >
      <div
        className="joystick-knob"
        style={{
          transform: `translate(${knobPos.x}px, ${knobPos.y}px)`,
        }}
      />
    </div>
  );
}
