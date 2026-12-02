import { dateLabel } from "./format";

const MS_PER_DAY = 86_400_000;

function parseISO(iso: string): Date {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

function toISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addMonths(iso: string, months: number): string {
  const date = parseISO(iso);
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + months);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(day, lastDay));
  return toISO(date);
}

interface Duration {
  years: number;
  months: number;
  days: number;
}

function calendarDiff(fromISO: string, toISO: string): Duration {
  const from = parseISO(fromISO);
  const to = parseISO(toISO);
  let years = to.getFullYear() - from.getFullYear();
  let months = to.getMonth() - from.getMonth();
  let days = to.getDate() - from.getDate();
  if (days < 0) {
    months -= 1;
    const previousMonth = new Date(to.getFullYear(), to.getMonth(), 0);
    days += previousMonth.getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return { years, months, days };
}

function durationText({ years, months, days }: Duration): string {
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} tahun`);
  if (months > 0) parts.push(`${months} bulan`);
  if (days > 0) parts.push(`${days} hari`);
  return parts.length ? parts.join(" ") : "kurang dari 1 hari";
}

function monthsText(months: number): string {
  if (months < 12) return `${months} bulan`;
  const years = Math.floor(months / 12);
  const sisa = months % 12;
  return sisa > 0 ? `${years} tahun ${sisa} bulan` : `${years} tahun`;
}

export interface GoalForecast {
  remaining: number;
  daysLeft: number;
  deadlineDuration: string;
  monthlyNeeded: number | null;
  dailyNeeded: number | null;
  extraMonthly: number | null;
  etaMonths: number | null;
  etaDate: string;
  etaText: string;
  gapText: string;
  gapTone: "emerald" | "amber" | "rose" | "slate";
}

/**
 * Semua perkiraan dihitung dari tanggal acuan yang dipilih di aplikasi,
 * bukan dari jam komputer, supaya angka bisa direproduksi.
 */
export function goalForecast(
  remaining: number,
  deadline: string,
  asOf: string,
  averageNet: number,
): GoalForecast {
  const sisa = Math.max(0, remaining);
  const deadlineTime = parseISO(deadline).getTime();
  const asOfTime = parseISO(asOf).getTime();
  const daysLeft = Math.max(0, Math.round((deadlineTime - asOfTime) / MS_PER_DAY));

  const monthlyNeeded = sisa <= 0 ? 0 : daysLeft > 0 ? sisa / (daysLeft / 30.44) : null;
  const dailyNeeded = sisa <= 0 ? 0 : daysLeft > 0 ? sisa / daysLeft : null;
  const extraMonthly =
    monthlyNeeded === null ? null : Math.max(0, monthlyNeeded - Math.max(0, averageNet));

  const etaMonths = sisa <= 0 ? 0 : averageNet > 0 ? Math.ceil(sisa / averageNet) : null;
  const etaDate = etaMonths === null ? deadline : addMonths(asOf, etaMonths);

  let etaText = "Belum bisa diperkirakan";
  let gapText = "Surplus belum positif";
  let gapTone: GoalForecast["gapTone"] = "slate";
  if (sisa <= 0) {
    etaText = "Target tercapai";
    gapText = "Tidak ada kekurangan";
    gapTone = "emerald";
  } else if (etaMonths !== null) {
    etaText = `${monthsText(etaMonths)} lagi · ${dateLabel(etaDate)}`;
    if (etaDate > deadline) {
      gapText = `${durationText(calendarDiff(deadline, etaDate))} lebih lambat dari target`;
      gapTone = "amber";
    } else {
      gapText = `${durationText(calendarDiff(etaDate, deadline))} lebih cepat dari target`;
      gapTone = "emerald";
    }
  }

  return {
    remaining: sisa,
    daysLeft,
    deadlineDuration: daysLeft > 0 ? durationText(calendarDiff(asOf, deadline)) : "Tenggat lewat",
    monthlyNeeded,
    dailyNeeded,
    extraMonthly,
    etaMonths,
    etaDate,
    etaText,
    gapText,
    gapTone,
  };
}
