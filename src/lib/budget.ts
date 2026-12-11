import type { OptimizeResult } from "./optimize";

export interface ShareInput {
  name: string;
  value: number;
}

/**
 * Membagi total persen ke beberapa kategori memakai sisa terbesar
 * (largest remainder), supaya pembulatan tidak membuat total berubah.
 */
export function allocateShares(items: ShareInput[], totalPct: number): Record<string, number> {
  if (!items.length) return {};
  const target = Math.max(0, Math.round(totalPct));
  const total = items.reduce((acc, item) => acc + Math.max(0, item.value), 0);
  const raw = items.map((item) =>
    total > 0 ? (Math.max(0, item.value) / total) * target : target / items.length,
  );
  const floors = raw.map((value) => Math.floor(value));
  const used = floors.reduce((acc, value) => acc + value, 0);
  const remainder = Math.max(0, target - used);
  const order = raw
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (let i = 0; i < remainder; i += 1) {
    floors[order[i % order.length].index] += 1;
  }
  return Object.fromEntries(items.map((item, index) => [item.name, floors[index]]));
}

export function equalShares(names: string[], totalPct: number): Record<string, number> {
  return allocateShares(
    names.map((name) => ({ name, value: 1 })),
    totalPct,
  );
}

export function rescaleShares(shares: Record<string, number>, totalPct: number): Record<string, number> {
  return allocateShares(
    Object.entries(shares).map(([name, value]) => ({ name, value })),
    totalPct,
  );
}

export type AdaptiveTone = "emerald" | "amber" | "violet" | "rose";

export interface AdaptiveStep {
  id: "surplus" | "wants" | "savings" | "extra";
  label: string;
  amount: number;
  detail: string;
  tone: AdaptiveTone;
}

export interface AdaptivePlan {
  shock: number;
  surplusAvailable: number;
  wantsAvailable: number;
  savingsAvailable: number;
  steps: AdaptiveStep[];
  covered: number;
  uncovered: number;
  status: "kosong" | "tertutup" | "sebagian";
}

/**
 * Urutan dana darurat: surplus di atas target → keinginan yang bisa ditunda →
 * target tabungan → tambahan pemasukan. Surplus dan tabungan tidak dihitung
 * dua kali: dana yang benar-benar tersedia dibatasi oleh surplus aktual
 * (`savingsAfter`), lalu dipilah menjadi kelebihan di atas target dan target
 * itu sendiri. Angka dibulatkan agar mudah dibaca.
 */
export function adaptivePlan(shock: number, result: OptimizeResult): AdaptivePlan {
  const need = Math.max(0, Math.round(shock));
  const savingsAfter = Math.max(0, Math.round(result.savingsAfter));
  const targetSavings = Math.max(0, Math.round(result.targetSavings));

  // Hanya kelebihan di atas target yang benar-benar "bebas".
  const surplusAvailable = Math.max(0, savingsAfter - targetSavings);
  const wantsAvailable = Math.max(
    0,
    Math.round(
      result.rows
        .filter((row) => row.type === "Keinginan")
        .reduce((acc, row) => acc + row.after, 0),
    ),
  );
  // Bagian tabungan yang boleh ditunda tidak boleh melebihi tabungan aktual,
  // supaya surplus + tabungan <= savingsAfter (tidak dobel).
  const savingsAvailable = Math.min(targetSavings, savingsAfter);

  let sisa = need;
  const steps: AdaptiveStep[] = [];
  const ambil = (
    id: AdaptiveStep["id"],
    label: string,
    detail: string,
    tone: AdaptiveTone,
    tersedia: number,
  ) => {
    if (sisa <= 0 || tersedia <= 0) return;
    const amount = Math.min(sisa, tersedia);
    steps.push({ id, label, amount, detail, tone });
    sisa -= amount;
  };

  ambil(
    "surplus",
    "Pakai surplus di atas target",
    "Kelebihan tabungan di atas target bulan ini dipakai lebih dulu.",
    "emerald",
    surplusAvailable,
  );
  ambil(
    "wants",
    "Tunda keinginan tersisa",
    "Hiburan, jajan, atau pengeluaran nonpokok yang masih bisa dikurangi.",
    "amber",
    wantsAvailable,
  );
  ambil(
    "savings",
    "Tunda target tabungan",
    "Setoran tabungan bulan ini ditunda sementara, bukan dihapus.",
    "violet",
    savingsAvailable,
  );
  if (sisa > 0) {
    steps.push({
      id: "extra",
      label: "Cari tambahan dana",
      amount: sisa,
      detail: "Perlu pemasukan tambahan, dana darurat, atau pinjaman yang jelas tenornya.",
      tone: "rose",
    });
  }

  return {
    shock: need,
    surplusAvailable,
    wantsAvailable,
    savingsAvailable,
    steps,
    covered: need - sisa,
    uncovered: sisa,
    status: need === 0 ? "kosong" : sisa === 0 ? "tertutup" : "sebagian",
  };
}
