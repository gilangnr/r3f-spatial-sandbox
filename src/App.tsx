import { useEffect } from "react";
import { HomieScene } from "./scene/HomieScene";
import { useRoomStore } from "./store/useRoomStore";
import { HudOverlay } from "./ui/HudOverlay";
import { LetterModal } from "./ui/LetterModal";
import { OrientationGuard } from "./ui/OrientationGuard";

export function App() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        const s = useRoomStore.getState();
        if (s.activeLetterId) s.closeLetter();
        else if (s.wardrobeMenuOpen) s.closeWardrobeMenu();
        else if (s.isRelayoutMode) s.toggleRelayoutMode();
        else if (s.focus.type !== "none") s.exitFocus();
        else if (s.isSitting) s.standUp();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <main className="app-root">
      <HomieScene />
      <HudOverlay />
      <LetterModal />
      <OrientationGuard />
    </main>
  );
}
