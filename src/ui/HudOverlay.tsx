import { useMemo } from "react";
import { computeCalendarEvents } from "../data/events";
import { PHOTO_LIST } from "../data/photos";
import { TIMELINE } from "../data/timeline";
import { useRoomStore, WeatherMode } from "../store/useRoomStore";
import { Minimap } from "./Minimap";
import { RelayoutToolbar } from "./RelayoutToolbar";
import { VirtualJoystick } from "./VirtualJoystick";

export function HudOverlay() {
  const weather = useRoomStore((s) => s.weather);
  const setWeather = useRoomStore((s) => s.setWeather);
  const cameraMode = useRoomStore((s) => s.cameraMode);
  const toggleCameraMode = useRoomStore((s) => s.toggleCameraMode);
  const isSitting = useRoomStore((s) => s.isSitting);
  const standUp = useRoomStore((s) => s.standUp);
  const isRelayoutMode = useRoomStore((s) => s.isRelayoutMode);
  const toggleRelayoutMode = useRoomStore((s) => s.toggleRelayoutMode);
  const isPlayingMusic = useRoomStore((s) => s.isPlayingMusic);
  const toggleMusic = useRoomStore((s) => s.toggleMusic);
  const focus = useRoomStore((s) => s.focus);
  const exitFocus = useRoomStore((s) => s.exitFocus);
  const activeLetterId = useRoomStore((s) => s.activeLetterId);
  const activeTimelineIdx = useRoomStore((s) => s.activeTimelineIdx);
  const calendarEventIdx = useRoomStore((s) => s.calendarEventIdx);
  const setCalendarEventIdx = useRoomStore((s) => s.setCalendarEventIdx);
  const setFocus = useRoomStore((s) => s.setFocus);

  const events = useMemo(() => computeCalendarEvents(), []);
  const isFocused = focus.type !== "none";
  const showControls = !isFocused && activeLetterId === null && !isRelayoutMode;

  let focusTitle = "";
  if (focus.type === "calendar") {
    const ev = events[calendarEventIdx % events.length];
    focusTitle = `${ev.title} (${ev.countdownText})`;
  } else if (focus.type === "tablet") {
    focusTitle = TIMELINE[activeTimelineIdx].year;
  } else if (focus.type === "photo") {
    focusTitle = `${focus.photoIdx + 1}/${PHOTO_LIST.length} • ${PHOTO_LIST[focus.photoIdx].caption}`;
  }

  return (
    <>
      <div className={`hud-top ${isFocused ? "is-dimmed" : ""}`}>
        <div className="hud-left-col">
          {!isRelayoutMode && <Minimap />}
          <div className="hud-pills-row">
            {!isRelayoutMode &&
              (isSitting ? (
                <button type="button" className="hud-pill is-active-warm" onClick={standUp}>
                  Berdiri
                </button>
              ) : (
                <button type="button" className="hud-pill" onClick={toggleCameraMode}>
                  {cameraMode === "third" ? "3rd Person" : "1st Person"}
                </button>
              ))}
            {!isRelayoutMode && (
              <button
                type="button"
                className={`hud-pill ${isPlayingMusic ? "is-active-warm" : ""}`}
                onClick={toggleMusic}
              >
                {isPlayingMusic ? "Vinyl ♪" : "Vinyl"}
              </button>
            )}
            <button
              type="button"
              className={`hud-pill ${isRelayoutMode ? "is-active-warm" : ""}`}
              onClick={toggleRelayoutMode}
            >
              {isRelayoutMode ? "Relayout: On" : "Relayout"}
            </button>
          </div>
        </div>

        <div className="weather-pills" role="group" aria-label="Cuaca">
          {(["senja", "malam", "hujan"] as WeatherMode[]).map((w) => (
            <button
              key={w}
              type="button"
              className={`weather-btn ${weather === w ? "is-active" : ""}`}
              onClick={() => setWeather(w)}
            >
              {w[0].toUpperCase() + w.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Virtual Analog Joystick (clean, zero hint text!) */}
      {showControls && <VirtualJoystick />}

      {/* Minimal Focus Bar ONLY when zoomed into Calendar / Tablet / Photo */}
      {isFocused && (
        <div className="focus-bar">
          {(focus.type === "calendar" || focus.type === "photo") && (
            <button
              type="button"
              className="focus-nav-btn"
              onClick={() => {
                if (focus.type === "calendar") {
                  setCalendarEventIdx((calendarEventIdx - 1 + events.length) % events.length);
                } else if (focus.type === "photo") {
                  setFocus({ type: "photo", photoIdx: (focus.photoIdx - 1 + PHOTO_LIST.length) % PHOTO_LIST.length });
                }
              }}
            >
              &#8249;
            </button>
          )}
          <span className="focus-info">{focusTitle}</span>
          {(focus.type === "calendar" || focus.type === "photo") && (
            <button
              type="button"
              className="focus-nav-btn"
              onClick={() => {
                if (focus.type === "calendar") {
                  setCalendarEventIdx((calendarEventIdx + 1) % events.length);
                } else if (focus.type === "photo") {
                  setFocus({ type: "photo", photoIdx: (focus.photoIdx + 1) % PHOTO_LIST.length });
                }
              }}
            >
              &#8250;
            </button>
          )}
          <button type="button" className="focus-back-btn" onClick={exitFocus}>
            Kembali
          </button>
        </div>
      )}
      {/* Top-Down 3D Relayout Toolbar */}
      <RelayoutToolbar />
    </>
  );
}
