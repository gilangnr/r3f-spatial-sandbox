import * as THREE from "three";

export function createPlasterWallTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#dad3c8";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4500; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,255,255,0.045)" : "rgba(40,35,30,0.035)";
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWoodPlankFloorTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#c99e72";
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 48;
  for (let y = 0; y < 512; y += plankH) {
    const shade = (Math.random() - 0.5) * 14;
    ctx.fillStyle = `rgb(${201 + shade}, ${158 + shade}, ${114 + shade})`;
    ctx.fillRect(0, y, 512, plankH);

    // Subtle wood grain
    for (let g = 0; g < 10; g++) {
      ctx.fillStyle = Math.random() > 0.5 ? "rgba(95,60,30,0.08)" : "rgba(255,235,205,0.06)";
      ctx.fillRect(0, y + Math.random() * plankH, 512, 1.5);
    }

    ctx.strokeStyle = "rgba(85,52,25,0.28)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();

    // Vertical plank joints
    const jointX = ((y / plankH) * 173 + 80) % 512;
    ctx.beginPath();
    ctx.moveTo(jointX, y);
    ctx.lineTo(jointX, y + plankH);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createOakWoodTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#bc966d";
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 3) {
    ctx.fillStyle = Math.random() > 0.5 ? "rgba(90,55,25,0.085)" : "rgba(255,235,205,0.065)";
    ctx.fillRect(0, y, 512, 1.5 + Math.random() * 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBalconyTileTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#d9d6cf";
  ctx.fillRect(0, 0, 512, 512);

  const step = 128;
  for (let x = 0; x < 512; x += step) {
    for (let y = 0; y < 512; y += step) {
      const delta = (Math.random() - 0.5) * 10;
      ctx.fillStyle = `rgb(${217 + delta}, ${214 + delta}, ${207 + delta})`;
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
    }
  }
  ctx.strokeStyle = "rgba(120,115,108,0.35)";
  ctx.lineWidth = 3;
  for (let i = 0; i <= 512; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRugTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#766c62";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,248,235,0.07)" : "rgba(30,24,20,0.08)";
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function makePolaroidTexture(
  bg1: string,
  bg2: string,
  emoji: string,
  artTitle: string,
  caption: string,
  dateText: string
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 580;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#f7f4ec";
  ctx.fillRect(0, 0, 512, 580);

  const px = 32,
    py = 32,
    pw = 448,
    ph = 390;
  const grad = ctx.createLinearGradient(px, py, px + pw, py + ph);
  grad.addColorStop(0, bg1);
  grad.addColorStop(1, bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(px, py, pw, ph);

  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.beginPath();
  ctx.arc(385, 115, 72, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = "108px serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(emoji, 256, 200);

  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.font = "600 22px sans-serif";
  ctx.fillText(artTitle, 256, 330);

  ctx.fillStyle = "#2b2118";
  ctx.font = "600 32px Caveat, cursive, sans-serif";
  ctx.fillText(caption, 256, 476);

  ctx.fillStyle = "#7a6652";
  ctx.font = "500 18px sans-serif";
  ctx.fillText(dateText, 256, 526);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
