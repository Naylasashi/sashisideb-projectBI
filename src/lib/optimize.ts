import type { NeedWant, Trx } from "../types";
import { categoryTotals } from "./calc";

export interface OptimizeInput {
  income: number;
  expenseRows: Trx[];
  mapping: Record<string, NeedWant>;
  targetPct: number;
  wantCapPct: number;
  incomeDeltaPct: number;
}

export interface OptimizeRow {
  kategori: string;
  type: NeedWant;
  before: number;
  after: number;
  cut: number;
  cutPct: number;
}

export interface OptimizeResult {
  incomeBase: number;
  income: number;
  expenseBefore: number;
  expenseAfter: number;
  needsTotal: number;
  wantsTotal: number;
  targetSavings: number;
  savingsBefore: number;
  savingsAfter: number;
  cutNeeded: number;
  maxCut: number;
  maxSavings: number;
  feasible: boolean;
  cutRate: number;
  rows: OptimizeRow[];
  ratioBefore: number;
  ratioAfter: number;
  shortfall: number;
}

/**
 * Model optimasi alokasi pengeluaran.
 *
 * Variabel keputusan : alokasi tiap kategori pengeluaran setelah optimasi.
 * Fungsi tujuan      : memaksimasi tabungan = pemasukan - total pengeluaran.
 * Kendala            :
 *   1. Total pengeluaran <= pemasukan - target tabungan.
 *   2. Kategori "Kebutuhan" tidak boleh dipotong (potongan = 0).
 *   3. Potongan tiap kategori "Keinginan" <= batas potong yang dipilih.
 *   4. Alokasi tiap kategori >= 0.
 *
 * Penyelesaian       : pemotongan proporsional seragam (uniform cut rate)
 *                      pada kategori Keinginan, dicari dengan binary search
 *                      sampai total potongan memenuhi kebutuhan. Karena
 *                      fungsi potongan monoton dan dibatasi (cap), solusi ini
 *                      adalah solusi feasible dengan beban potong paling merata.
 */
export function optimize(input: OptimizeInput): OptimizeResult {
  const incomeBase = input.income;
  const income = Math.max(0, incomeBase * (1 + input.incomeDeltaPct / 100));
  const cap = Math.max(0, Math.min(100, input.wantCapPct)) / 100;
  const targetPct = Math.max(0, Math.min(100, input.targetPct)) / 100;

  const categories = categoryTotals(input.expenseRows, "Pengeluaran").map((c) => ({
    ...c,
    type: (input.mapping[c.name] ?? "Kebutuhan") as NeedWant,
  }));

  const needsTotal = categories
    .filter((c) => c.type === "Kebutuhan")
    .reduce((a, c) => a + c.value, 0);
  const wantsTotal = categories
    .filter((c) => c.type === "Keinginan")
    .reduce((a, c) => a + c.value, 0);
  const expenseBefore = needsTotal + wantsTotal;

  const targetSavings = income * targetPct;
  const requiredExpense = income - targetSavings;
  const cutNeeded = Math.max(0, expenseBefore - requiredExpense);

  const maxCut = wantsTotal * cap;
  const maxSavings = income - (expenseBefore - maxCut);

  const cutAt = (rate: number) =>
    categories
      .filter((c) => c.type === "Keinginan")
      .reduce((acc, c) => acc + Math.min(c.value * rate, c.value * cap), 0);

  let cutRate = 0;
  const maxPossible = cutAt(cap);
  if (cutNeeded > 0 && maxPossible > 0) {
    if (cutNeeded >= maxPossible) {
      cutRate = cap;
    } else {
      let low = 0;
      let high = cap;
      for (let i = 0; i < 80; i++) {
        const mid = (low + high) / 2;
        if (cutAt(mid) < cutNeeded) low = mid;
        else high = mid;
      }
      cutRate = (low + high) / 2;
    }
  }

  const rows: OptimizeRow[] = categories
    .map((c) => {
      const cut =
        c.type === "Keinginan"
          ? Math.min(c.value * cutRate, c.value * cap)
          : 0;
      return {
        kategori: c.name,
        type: c.type,
        before: c.value,
        after: c.value - cut,
        cut,
        cutPct: c.value > 0 ? (cut / c.value) * 100 : 0,
      };
    })
    .sort((a, b) => b.before - a.before);

  const expenseAfter = rows.reduce((a, r) => a + r.after, 0);
  const savingsAfter = income - expenseAfter;
  const feasible = cutNeeded <= maxPossible + 0.5;

  return {
    incomeBase,
    income,
    expenseBefore,
    expenseAfter,
    needsTotal,
    wantsTotal,
    targetSavings,
    savingsBefore: income - expenseBefore,
    savingsAfter,
    cutNeeded,
    maxCut,
    maxSavings,
    feasible,
    cutRate: cutRate * 100,
    rows,
    ratioBefore: income > 0 ? (expenseBefore / income) * 100 : 0,
    ratioAfter: income > 0 ? (expenseAfter / income) * 100 : 0,
    shortfall: Math.max(0, targetSavings - savingsAfter),
  };
}
