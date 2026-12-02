import type { Trx } from "../types";
import {
  categoryTotals,
  monthRows,
  monthlySummaries,
  type MonthSummary,
} from "./calc";

export type PredictionModelId = "ma" | "lr";
export type PredictionDirection = "NAIK" | "TURUN" | "STABIL";

export interface PredictionResult {
  model: PredictionModelId;
  label: string;
  method: string;
  monthsUsed: number;
  targetMonth: string;
  income: number;
  expense: number;
  net: number;
  categories: { kategori: string; value: number }[];
  direction: PredictionDirection;
  deltaExpense: number;
  percentExpense: number;
  basis: string[];
}

export interface AccuracyRow {
  model: PredictionModelId;
  label: string;
  predicted: number;
  actual: number;
  error: number;
  errorPct: number;
}

export interface PredictionBundle {
  targetMonth: string;
  training: MonthSummary[];
  actual: MonthSummary | null;
  ma: PredictionResult | null;
  lr: PredictionResult | null;
  accuracy: AccuracyRow[];
  winner: PredictionModelId | null;
}

export const MIN_MONTHS_FOR_MA = 2;
export const MIN_MONTHS_FOR_LR = 3;
export const MIN_MONTHS_FOR_PREDICTION = MIN_MONTHS_FOR_LR;

const MAX_MA_WINDOW = 3;

function average(values: number[]): number {
  if (!values.length) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function hasData(month: MonthSummary): boolean {
  return month.count > 0 || month.income > 0 || month.expense > 0;
}

export function nextMonthOf(month: string): string {
  const [year, m] = month.split("-").map(Number);
  const date = new Date(year, m, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function directionOf(delta: number): PredictionDirection {
  if (delta > 0) return "NAIK";
  if (delta < 0) return "TURUN";
  return "STABIL";
}

function categoryAverage(window: MonthSummary[], trx: Trx[]) {
  const names = new Set<string>();
  for (const m of window) {
    for (const c of categoryTotals(monthRows(trx, m.month), "Pengeluaran")) {
      names.add(c.name);
    }
  }
  return Array.from(names)
    .map((kategori) => {
      const values = window.map((m) => {
        const found = categoryTotals(monthRows(trx, m.month), "Pengeluaran").find(
          (c) => c.name === kategori,
        );
        return found?.value ?? 0;
      });
      return { kategori, value: Math.round(average(values)) };
    })
    .sort((a, b) => b.value - a.value);
}

interface LinearFit {
  slope: number;
  intercept: number;
}

function linearFit(values: number[]): LinearFit {
  const n = values.length;
  if (n === 0) return { slope: 0, intercept: 0 };
  if (n === 1) return { slope: 0, intercept: values[0] };
  const xMean = (n - 1) / 2;
  const yMean = average(values);
  let numerator = 0;
  let denominator = 0;
  values.forEach((value, index) => {
    numerator += (index - xMean) * (value - yMean);
    denominator += (index - xMean) ** 2;
  });
  const slope = denominator === 0 ? 0 : numerator / denominator;
  return { slope, intercept: yMean - slope * xMean };
}

/** Nilai regresi pada satu langkah setelah data terakhir. */
function linearNext(values: number[]): number {
  const fit = linearFit(values);
  return fit.intercept + fit.slope * values.length;
}

function categoryRegression(training: MonthSummary[], trx: Trx[], targetExpense: number) {
  const names = new Set<string>();
  const totalsByMonth = training.map((m) => {
    const totals = categoryTotals(monthRows(trx, m.month), "Pengeluaran");
    totals.forEach((c) => names.add(c.name));
    return new Map(totals.map((c) => [c.name, c.value]));
  });

  const raw = Array.from(names)
    .map((kategori) => {
      const values = totalsByMonth.map((map) => map.get(kategori) ?? 0);
      return { kategori, value: Math.max(0, linearNext(values)) };
    })
    .sort((a, b) => b.value - a.value);

  const total = raw.reduce((acc, item) => acc + item.value, 0);
  if (total <= 0 || targetExpense <= 0) {
    return raw.map((item) => ({ ...item, value: Math.round(item.value) }));
  }
  return raw.map((item) => ({
    ...item,
    value: Math.round((item.value / total) * targetExpense),
  }));
}

export function movingAverageForecast(
  training: MonthSummary[],
  targetMonth: string,
  trx: Trx[],
): PredictionResult | null {
  if (training.length < MIN_MONTHS_FOR_MA) return null;
  const window = training.slice(-MAX_MA_WINDOW);
  const income = Math.round(average(window.map((s) => s.income)));
  const expense = Math.round(average(window.map((s) => s.expense)));
  const last = training[training.length - 1];
  const deltaExpense = expense - last.expense;

  return {
    model: "ma",
    label: `Moving Average ${window.length} bulan`,
    method:
      `Rata-rata ${window.length} bulan terakhir ` +
      `(${window.map((s) => s.month).join(", ")}) untuk ${targetMonth}.`,
    monthsUsed: window.length,
    targetMonth,
    income,
    expense,
    net: income - expense,
    categories: categoryAverage(window, trx),
    direction: directionOf(deltaExpense),
    deltaExpense,
    percentExpense: last.expense > 0 ? (Math.abs(deltaExpense) / last.expense) * 100 : 0,
    basis: window.map((s) => s.month),
  };
}

export function linearRegressionForecast(
  training: MonthSummary[],
  targetMonth: string,
  trx: Trx[],
): PredictionResult | null {
  if (training.length < MIN_MONTHS_FOR_LR) return null;
  const income = Math.max(0, Math.round(linearNext(training.map((s) => s.income))));
  const expense = Math.max(0, Math.round(linearNext(training.map((s) => s.expense))));
  const last = training[training.length - 1];
  const deltaExpense = expense - last.expense;

  return {
    model: "lr",
    label: "Regresi Linear",
    method:
      `Garis tren dari ${training.length} bulan ` +
      `(${training.map((s) => s.month).join(", ")}) diteruskan ke ${targetMonth}.`,
    monthsUsed: training.length,
    targetMonth,
    income,
    expense,
    net: income - expense,
    categories: categoryRegression(training, trx, expense),
    direction: directionOf(deltaExpense),
    deltaExpense,
    percentExpense: last.expense > 0 ? (Math.abs(deltaExpense) / last.expense) * 100 : 0,
    basis: training.map((s) => s.month),
  };
}

/**
 * Bila data terakhir adalah Desember, Desember dipakai sebagai bulan uji:
 * model dilatih dari bulan-bulan sebelumnya, lalu dibandingkan dengan aktual.
 * Selain itu, bulan target adalah bulan setelah data terakhir.
 */
export function buildPredictionBundle(series: MonthSummary[], trx: Trx[]): PredictionBundle {
  const usable = series.filter(hasData);
  if (!usable.length) {
    return {
      targetMonth: "",
      training: [],
      actual: null,
      ma: null,
      lr: null,
      accuracy: [],
      winner: null,
    };
  }

  const last = usable[usable.length - 1];
  const isDecember = last.month.endsWith("-12") && usable.length >= MIN_MONTHS_FOR_MA + 1;
  const targetMonth = isDecember ? last.month : nextMonthOf(last.month);
  const training = isDecember ? usable.slice(0, -1) : usable;
  const actual = usable.find((s) => s.month === targetMonth) ?? null;

  const ma = movingAverageForecast(training, targetMonth, trx);
  const lr = linearRegressionForecast(training, targetMonth, trx);

  const accuracy: AccuracyRow[] = [];
  if (actual) {
    for (const result of [ma, lr]) {
      if (!result) continue;
      const error = Math.abs(result.expense - actual.expense);
      accuracy.push({
        model: result.model,
        label: result.label,
        predicted: result.expense,
        actual: actual.expense,
        error,
        errorPct: actual.expense > 0 ? (error / actual.expense) * 100 : 0,
      });
    }
  }

  const winner = accuracy.length
    ? accuracy.reduce((best, row) => (row.error < best.error ? row : best)).model
    : null;

  return { targetMonth, training, actual, ma, lr, accuracy, winner };
}

export function historySeries(trx: Trx[]): MonthSummary[] {
  return monthlySummaries(trx);
}
