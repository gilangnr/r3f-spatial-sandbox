import { useEffect, useState } from "react";
import { analogInput } from "../store/useRoomStore";

function checkShouldBlockPortrait(): boolean {
  const isPortrait = window.innerHeight > window.innerWidth;
  if (!isPortrait) return false;
  const isTouchOrSmall =
    window.matchMedia("(pointer: coarse)").matches ||
    navigator.maxTouchPoints > 0 ||
    window.innerWidth <= 900;
  return isTouchOrSmall;
}

export function OrientationGuard() {
  const [blocked, setBlocked] = useState<boolean>(() => checkShouldBlockPortrait());
  const [lockHint, setLockHint] = useState<string | null>(null);

  useEffect(() => {
    const update = () => {
      const next = checkShouldBlockPortrait();
      setBlocked(next);
      if (next) {
        analogInput.x = 0;
        analogInput.y = 0;
      } else {
        setLockHint(null);
      }
    };
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);

  if (!blocked) return null;

  const tryLandscapeLock = async () => {
    try {
      const docEl = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>;
      };
      if (docEl.requestFullscreen) {
        await docEl.requestFullscreen();
      } else if (docEl.webkitRequestFullscreen) {
        await docEl.webkitRequestFullscreen();
      }
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (type: string) => Promise<void>;
      };
      if (orientation && typeof orientation.lock === "function") {
        await orientation.lock("landscape");
        return;
      }
      setLockHint("Putar HP/tablet secara manual (pastikan kunci rotasi mati).");
    } catch {
      setLockHint("Putar HP/tablet secara manual (pastikan kunci rotasi mati).");
    }
  };

  return (
    <div
      className="orientation-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="orientationTitle"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="orientation-card">
        <div className="orientation-icon" aria-hidden="true">
          <svg viewBox="0 0 64 64" width="58" height="58" fill="none">
            <rect
              x="20"
              y="8"
              width="24"
              height="44"
              rx="4"
              stroke="#e2a856"
              strokeWidth="2.5"
            />
            <circle cx="32" cy="46" r="2" fill="#e2a856" />
          </svg>
        </div>
        <h2 id="orientationTitle" className="orientation-title">
          Putar Layar ke Horizontal
        </h2>
        <p className="orientation-desc">
          Ruangan 3D dan kontrol analog didesain untuk orientasi landscape agar tampilan lebih luas dan nyaman.
        </p>
        <button type="button" className="orientation-btn" onClick={tryLandscapeLock}>
          Putar ke Landscape
        </button>
        {lockHint && <p className="orientation-hint">{lockHint}</p>}
      </div>
    </div>
  );
}
