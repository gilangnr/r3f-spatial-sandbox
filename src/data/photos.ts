export interface PhotoEntry {
  id: string;
  caption: string;
  date: string;
  bg1: string;
  bg2: string;
  emoji: string;
  artTitle: string;
  localPos: [number, number];
  rotZ: number;
  w: number;
  h: number;
}

export const PHOTO_LIST: PhotoEntry[] = [
  {
    id: "photo1",
    caption: "Sore pertama yang paling diingat",
    date: "Placeholder • 2023",
    bg1: "#c97b63",
    bg2: "#6b3e4b",
    emoji: "🌅",
    artTitle: "Momen Senja (Dummy)",
    localPos: [-0.36, 0.14],
    rotZ: 0.1,
    w: 0.23,
    h: 0.26,
  },
  {
    id: "photo2",
    caption: "Ngopi santai setelah hari panjang",
    date: "Placeholder • 2024",
    bg1: "#4f6d7a",
    bg2: "#2c3e50",
    emoji: "☕",
    artTitle: "Ngopi Berdua (Dummy)",
    localPos: [-0.04, 0.18],
    rotZ: -0.07,
    w: 0.23,
    h: 0.26,
  },
  {
    id: "photo3",
    caption: "Momen seru di jalan bareng",
    date: "Placeholder • 2025",
    bg1: "#7a6a53",
    bg2: "#3d3328",
    emoji: "✨",
    artTitle: "Perjalanan (Dummy)",
    localPos: [0.34, 0.11],
    rotZ: 0.08,
    w: 0.23,
    h: 0.26,
  },
  {
    id: "photo4",
    caption: "Langkah baru kita di tahun ini",
    date: "Placeholder • 2026",
    bg1: "#596e5c",
    bg2: "#2d3b30",
    emoji: "🌿",
    artTitle: "Titik Balik (Dummy)",
    localPos: [0.04, -0.15],
    rotZ: -0.09,
    w: 0.23,
    h: 0.26,
  },
];
