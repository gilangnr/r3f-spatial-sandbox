export interface LetterData {
  id: string;
  tag: string;
  title: string;
  paragraphs: string[];
  sign: string;
  paperColor: string;
  flapColor: string;
  sealColor: string;
}

export const LETTERS: Record<string, LetterData> = {
  env1: {
    id: "env1",
    tag: "Amplop 01 • Utama",
    title: "Haloo sayangkuu cintakuuu",
    paragraphs: [
      "Selamat ulang tahun ke 23 yahhhh. Wish you all the bestt all the timee.",
      "[Placeholder] Surat utama ulang tahun ke-23 nanti ditempatkan di sini.",
      "Ayo sama sama, perlahan lahan kita bangun lagi kita gapai lagi mimpi mimpi kita.",
    ],
    sign: "Gilang",
    paperColor: "#f2e4c9",
    flapColor: "#e8d7b7",
    sealColor: "#8c2323",
  },
  env2: {
    id: "env2",
    tag: "Amplop 02 • Terima Kasih",
    title: "Untuk Kamu yang Selalu Bertahan",
    paragraphs: [
      "[Placeholder] Di amplop ini isinya tentang hal-hal yang aku syukuri dari kamu selama ini.",
      "Terima kasih masih mau bertahan, memaafkan, dan berjalan bersama lagi.",
    ],
    sign: "Gilang",
    paperColor: "#d8e0cf",
    flapColor: "#cad4bf",
    sealColor: "#b88635",
  },
  env3: {
    id: "env3",
    tag: "Amplop 03 • Buka Saat Lelah",
    title: "Kalau Hari Ini Terasa Berat...",
    paragraphs: [
      "[Placeholder] Surat ini khusus dibuka saat kamu lagi capek atau butuh semangat.",
      "Perjalanan naik ke atas memang curam, tapi kamu pasti bisa ngelewatinnya.",
    ],
    sign: "Gilang",
    paperColor: "#ebd4cc",
    flapColor: "#dfc4ba",
    sealColor: "#6b2434",
  },
};
