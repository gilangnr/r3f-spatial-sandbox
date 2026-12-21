import { useState } from "react";
import { isItemOverlapping, LAYOUT_ITEMS } from "../data/layout";
import { useRoomStore } from "../store/useRoomStore";

function radToDeg(rad: number): number {
  const deg = Math.round((rad * 180) / Math.PI) % 360;
  return deg < 0 ? deg + 360 : deg;
}

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function RelayoutToolbar() {
  const isRelayoutMode = useRoomStore((s) => s.isRelayoutMode);
  const selectedItemId = useRoomStore((s) => s.selectedItemId);
  const layout = useRoomStore((s) => s.layout);
  const updateItemTransform = useRoomStore((s) => s.updateItemTransform);
  const resetLayout = useRoomStore((s) => s.resetLayout);
  const toggleRelayoutMode = useRoomStore((s) => s.toggleRelayoutMode);

  const [copied, setCopied] = useState(false);

  if (!isRelayoutMode) return null;

  const selectedTransform = selectedItemId ? layout[selectedItemId] : null;
  const selectedMeta = selectedItemId ? LAYOUT_ITEMS[selectedItemId] : null;
  const currentDeg = selectedTransform ? radToDeg(selectedTransform.rotY) : 0;
  const overlapping = selectedItemId ? isItemOverlapping(selectedItemId, layout) : false;

  const setDeg = (deg: number) => {
    if (!selectedItemId) return;
    const norm = ((deg % 360) + 360) % 360;
    updateItemTransform(selectedItemId, { rotY: degToRad(norm) });
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(layout, null, 2));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="relayout-toolbar" onPointerDown={(e) => e.stopPropagation()}>
      {selectedMeta && selectedTransform && (
        <div className="relayout-controls">
          <div className="relayout-item-head">
            <span className="relayout-item-name">
              {selectedMeta.label}
              {overlapping && <span className="relayout-warn"> • Bertumpuk</span>}
            </span>
            <span className="relayout-deg">{currentDeg}°</span>
          </div>

          <div className="relayout-rot-row">
            <button type="button" className="relayout-step-btn" onClick={() => setDeg(currentDeg - 45)}>
              -45°
            </button>
            <button type="button" className="relayout-step-btn" onClick={() => setDeg(currentDeg - 15)}>
              -15°
            </button>
            <input
              type="range"
              min={0}
              max={360}
              step={1}
              value={currentDeg}
              onChange={(e) => setDeg(Number(e.target.value))}
              className="relayout-slider"
              aria-label="Putar 360 derajat"
            />
            <button type="button" className="relayout-step-btn" onClick={() => setDeg(currentDeg + 15)}>
              +15°
            </button>
            <button type="button" className="relayout-step-btn" onClick={() => setDeg(currentDeg + 45)}>
              +45°
            </button>
          </div>
        </div>
      )}

      <div className="relayout-actions">
        <button type="button" className="hud-pill" onClick={resetLayout}>
          Reset
        </button>
        <button type="button" className="hud-pill" onClick={handleCopyJson}>
          {copied ? "Tersalin!" : "Copy JSON"}
        </button>
        <button type="button" className="focus-back-btn" onClick={toggleRelayoutMode}>
          Selesai
        </button>
      </div>
    </div>
  );
}
