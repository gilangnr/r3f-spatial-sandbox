let audioCtx: AudioContext | null = null;
let musicTimer: number | null = null;
const MELODY = [261.63, 329.63, 392.0, 493.88, 440.0, 392.0, 329.63, 293.66];
let noteIdx = 0;

function ensureAudio(): AudioContext {
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume();
  }
  return audioCtx;
}

function playWarmNote(freq: number) {
  const ctx = ensureAudio();
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.05, now + 0.06);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.25);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 1.3);
}

export function setVinylPlayback(playing: boolean) {
  if (musicTimer !== null) {
    window.clearInterval(musicTimer);
    musicTimer = null;
  }
  if (!playing) return;

  ensureAudio();
  playWarmNote(MELODY[noteIdx % MELODY.length]);
  noteIdx++;
  musicTimer = window.setInterval(() => {
    playWarmNote(MELODY[noteIdx % MELODY.length]);
    noteIdx++;
  }, 700);
}

export function strumAcousticGuitar() {
  const ctx = ensureAudio();
  const chord = [196.0, 246.94, 293.66, 392.0, 493.88];
  chord.forEach((freq, i) => {
    const t = ctx.currentTime + i * 0.055;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(0.048, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0006, t + 1.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 1.45);
  });
}
