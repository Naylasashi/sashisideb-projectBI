import type {
  AkunId,
  AppState,
  Arus,
  Metode,
  NeedWant,
  Trx,
} from "../types";
import { METODE_AKUN } from "../types";

export function akunOf(metode: Metode): AkunId {
  return METODE_AKUN[metode];
}

export function monthsOf(trx: Trx[]): string[] {
  return Array.from(new Set(trx.map((t) => t.tanggal.slice(0, 7)))).sort().reverse();
}

export function lastDayOf(month: string): number {
  const [year, m] = month.split("-").map(Number);
  return new Date(year, m, 0).getDate();
}

export function endOfMonth(month: string): string {
  return `${month}-${String(lastDayOf(month)).padStart(2, "0")}`;
}

export function monthRows(trx: Trx[], month: string): Trx[] {
  return trx.filter((t) => t.tanggal.startsWith(month));
}

export function sumBy(rows: Trx[], predicate: (t: Trx) => boolean): number {
  return rows.reduce((acc, t) => (predicate(t) ? acc + t.nominal : acc), 0);
}

export function summarizeMonth(trx: Trx[], month: string) {
  const rows = monthRows(trx, month);
  const income = sumBy(rows, (t) => t.arus === "Pemasukan");
  const expense = sumBy(rows, (t) => t.arus === "Pengeluaran");
  const transferIn = sumBy(rows, (t) => t.arus === "Transfer Internal" && t.tipe === "Masuk");
  const transferOut = sumBy(rows, (t) => t.arus === "Transfer Internal" && t.tipe === "Keluar");
  const titipanIn = sumBy(rows, (t) => t.arus === "Dana Titipan" && t.tipe === "Masuk");
  const titipanOut = sumBy(rows, (t) => t.arus === "Dana Titipan" && t.tipe === "Keluar");
  const adjIn = sumBy(rows, (t) => t.arus === "Penyesuaian Rekonsiliasi" && t.tipe === "Masuk");
  const adjOut = sumBy(rows, (t) => t.arus === "Penyesuaian Rekonsiliasi" && t.tipe === "Keluar");
  return {
    month,
    rows,
    income,
    expense,
    net: income - expense,
    ratio: income > 0 ? (expense / income) * 100 : 0,
    count: rows.filter((t) => t.arus === "Pemasukan" || t.arus === "Pengeluaran").length,
    transferIn,
    transferOut,
    titipanIn,
    titipanOut,
    adjIn,
    adjOut,
  };
}

/**
 * Bulan asli pertama menjadi batas mutasi pendukung. pendukung September dipakai model
 * tetapi tidak boleh menggeser saldo acuan Oktober; pendukung November tetap ikut
 * dihitung karena berada setelah bulan asli pertama.
 */
export function bulanAsliPertama(trx: Trx[]): string {
  const bulan = trx
    .filter((t) => t.sumber !== "pendukung")
    .map((t) => t.tanggal.slice(0, 7))
    .sort();
  return bulan[0] ?? "";
}

export function saldoAkun(state: AppState, akunId: AkunId, asOf: string): number {
  const akun = state.akun.find((a) => a.id === akunId);
  const awalAsli = bulanAsliPertama(state.trx);
  let value = akun?.saldoAwal ?? 0;
  for (const t of state.trx) {
    if (t.tanggal > asOf) continue;
    if (t.sumber === "pendukung" && awalAsli && t.tanggal.slice(0, 7) < awalAsli) continue;
    if (akunOf(t.metode) !== akunId) continue;
    value += t.tipe === "Masuk" ? t.nominal : -t.nominal;
  }
  return value;
}

export function saldoPerAkun(state: AppState, asOf: string): Record<AkunId, number> {
  const result = { mandiri: 0, gopay: 0, seabank: 0 } as Record<AkunId, number>;
  for (const akun of state.akun) {
    result[akun.id] = saldoAkun(state, akun.id, asOf);
  }
  return result;
}

export function totalSaldo(state: AppState, asOf: string): number {
  return Object.values(saldoPerAkun(state, asOf)).reduce((a, b) => a + b, 0);
}

export interface CatTotal {
  name: string;
  value: number;
  count: number;
  share: number;
}

export function categoryTotals(rows: Trx[], arus: Arus = "Pengeluaran"): CatTotal[] {
  const map = new Map<string, { value: number; count: number }>();
  let total = 0;
  for (const t of rows) {
    if (t.arus !== arus) continue;
    const current = map.get(t.kategori) ?? { value: 0, count: 0 };
    current.value += t.nominal;
    current.count += 1;
    map.set(t.kategori, current);
    total += t.nominal;
  }
  return Array.from(map.entries())
    .map(([name, v]) => ({
      name,
      value: v.value,
      count: v.count,
      share: total > 0 ? (v.value / total) * 100 : 0,
    }))
    .sort((a, b) => b.value - a.value);
}

export interface NeedsWantsResult {
  kebutuhan: number;
  keinginan: number;
  total: number;
  byCat: { name: string; value: number; type: NeedWant }[];
}

export function needsWantsTotals(
  rows: Trx[],
  mapping: Record<string, NeedWant>,
): NeedsWantsResult {
  const categories = categoryTotals(rows, "Pengeluaran");
  let kebutuhan = 0;
  let keinginan = 0;
  const byCat = categories.map((c) => {
    const type = mapping[c.name] ?? "Kebutuhan";
    if (type === "Kebutuhan") kebutuhan += c.value;
    else keinginan += c.value;
    return { name: c.name, value: c.value, type };
  });
  return { kebutuhan, keinginan, total: kebutuhan + keinginan, byCat };
}

export interface DailyPoint {
  day: number;
  iso: string;
  masuk: number;
  keluar: number;
  net: number;
  count: number;
  status: "Surplus" | "Defisit" | "Seimbang";
}

export function dailySeries(rows: Trx[], month: string): DailyPoint[] {
  const days = lastDayOf(month);
  const result: DailyPoint[] = [];
  for (let day = 1; day <= days; day++) {
    const iso = `${month}-${String(day).padStart(2, "0")}`;
    const todays = rows.filter((t) => t.tanggal === iso);
    const masuk = sumBy(todays, (t) => t.arus === "Pemasukan");
    const keluar = sumBy(todays, (t) => t.arus === "Pengeluaran");
    const net = masuk - keluar;
    result.push({
      day,
      iso,
      masuk,
      keluar,
      net,
      count: todays.filter((t) => t.arus === "Pemasukan" || t.arus === "Pengeluaran")
        .length,
      status: net > 0 ? "Surplus" : net < 0 ? "Defisit" : "Seimbang",
    });
  }
  return result;
}

export function cumulativeSeries(daily: DailyPoint[]) {
  let cumMasuk = 0;
  let cumKeluar = 0;
  return daily.map((d) => {
    cumMasuk += d.masuk;
    cumKeluar += d.keluar;
    return {
      ...d,
      cumMasuk,
      cumKeluar,
      cumNet: cumMasuk - cumKeluar,
    };
  });
}

export interface SavingsSummary {
  totalTarget: number;
  totalAllocated: number;
  progress: number;
  remaining: number;
  goals: number;
  activeGoals: number;
}

export function savingsSummary(state: AppState, asOf: string): SavingsSummary {
  const totalTarget = state.targets.reduce((a, t) => a + t.target, 0);
  const totalAllocated = state.targets.reduce(
    (acc, t) =>
      acc +
      t.alokasi
        .filter((a) => a.tanggal <= asOf)
        .reduce((sum, a) => sum + a.nominal, 0),
    0,
  );
  return {
    totalTarget,
    totalAllocated,
    progress: totalTarget > 0 ? (totalAllocated / totalTarget) * 100 : 0,
    remaining: Math.max(0, totalTarget - totalAllocated),
    goals: state.targets.length,
    activeGoals: state.targets.filter((t) => t.alokasi.some((a) => a.tanggal <= asOf))
      .length,
  };
}

export interface MonthSummary {
  month: string;
  income: number;
  expense: number;
  net: number;
  count: number;
}

export function monthlySummaries(trx: Trx[]): MonthSummary[] {
  return monthsOf(trx)
    .slice()
    .sort()
    .map((month) => {
      const s = summarizeMonth(trx, month);
      return {
        month,
        income: s.income,
        expense: s.expense,
        net: s.net,
        count: s.count,
      };
    });
}

/**
 * Bulan terakhir yang benar-benar berisi data asli. Saldo acuan rekening
 * diambil dari bulan ini, sehingga baris pendukung di luar bulan asli tidak
 * mengubah hasil rekonsiliasi Oktober.
 */
export function bulanReferensi(trx: Trx[]): string {
  const bulan = trx
    .filter((t) => t.sumber !== "pendukung")
    .map((t) => t.tanggal.slice(0, 7))
    .sort();
  return bulan[bulan.length - 1] ?? "";
}

export function averageMonthlyNet(trx: Trx[]): number {
  const summaries = monthlySummaries(trx);
  if (!summaries.length) return 0;
  return summaries.reduce((a, s) => a + s.net, 0) / summaries.length;
}

export function duplicateKey(t: Pick<Trx, "tanggal" | "tipe" | "nominal" | "keterangan" | "metode">): string {
  return [t.tanggal, t.tipe, t.nominal, t.metode, t.keterangan.trim().toLowerCase()].join("|");
}

export function findDuplicates(trx: Trx[]): Trx[][] {
  const map = new Map<string, Trx[]>();
  for (const t of trx) {
    const key = duplicateKey(t);
    const arr = map.get(key) ?? [];
    arr.push(t);
    map.set(key, arr);
  }
  return Array.from(map.values()).filter((arr) => arr.length > 1);
}
