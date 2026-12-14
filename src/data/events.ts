export interface BaseEvent {
  id: string;
  month: number;
  day: number;
  title: string;
}

export interface ComputedEvent extends BaseEvent {
  year: number;
  daysLeft: number;
  startDay: number;
  daysInMonth: number;
  monthLabel: string;
  countdownText: string;
}

const MONTH_NAMES = [
  "JANUARI",
  "FEBRUARI",
  "MARET",
  "APRIL",
  "MEI",
  "JUNI",
  "JULI",
  "AGUSTUS",
  "SEPTEMBER",
  "OKTOBER",
  "NOVEMBER",
  "DESEMBER",
];

export const BASE_EVENTS: BaseEvent[] = [
  { id: "davina", month: 12, day: 10, title: "Ultah Davina ke-23" },
  { id: "anniv", month: 1, day: 22, title: "Anniversary (Enip)" },
  { id: "gilang", month: 3, day: 17, title: "Ultah Gilang" },
];

export function computeCalendarEvents(): ComputedEvent[] {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const list = BASE_EVENTS.map((ev) => {
    let year = now.getFullYear();
    let target = new Date(year, ev.month - 1, ev.day);
    if (target < today) {
      year += 1;
      target = new Date(year, ev.month - 1, ev.day);
    }
    const daysLeft = Math.round((target.getTime() - today.getTime()) / 86400000);
    const startDay = new Date(year, ev.month - 1, 1).getDay();
    const daysInMonth = new Date(year, ev.month, 0).getDate();
    const countdownText = daysLeft === 0 ? "Hari Ini!" : `${daysLeft} hari lagi`;
    return {
      ...ev,
      year,
      daysLeft,
      startDay,
      daysInMonth,
      monthLabel: MONTH_NAMES[ev.month - 1],
      countdownText,
    };
  });
  list.sort((a, b) => a.daysLeft - b.daysLeft);
  return list;
}
