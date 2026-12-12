import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  RefreshCw,
  Scale,
  Target,
  TrendingDown,
  Wallet,
} from "lucide-react";
import { useStore } from "../lib/store";
import { optimize } from "../lib/optimize";
import { adaptivePlan } from "../lib/budget";
import { endOfMonth, summarizeMonth, totalSaldo } from "../lib/calc";
import { monthLabel, percent, rupiah } from "../lib/format";
import { DEFAULT_OPTIMIZE_CONFIG } from "../types";
import {
  Badge,
  Btn,
  Card,
  InfoNote,
  Input,
  SectionHeader,
  StatCard,
  cn,
} from "../components/ui";

const DEFAULT_TARGET_PCT = 20;
const DEFAULT_WANT_CAP_PCT = 50;

const ADAPTIVE_COLOR: Record<string, string> = {
  emerald: "#6f7b3a",
  amber: "#c9a227",
  violet: "#355a75",
  rose: "#7b2434",
};

/**
 * Membagi 100% ke beberapa pos dengan satu angka desimal. Sisa pembulatan
 * diberikan ke pos dengan pecahan terbesar agar total selalu tepat 100%.
 */
function sharePcts(values: number[], total: number): number[] {
  if (total <= 0) return values.map(() => 0);
  const raw = values.map((value) => (value / total) * 1000);
  const parts = raw.map((value) => Math.floor(value));
  let remainder = 1000 - parts.reduce((acc, value) => acc + value, 0);
  const order = raw
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (let i = 0; remainder > 0; i += 1, remainder -= 1) {
    parts[order[i % order.length].index] += 1;
  }
  return parts.map((value) => value / 10);
}

export function Adaptability() {
  const { state, month } = useStore();
  const config = state.optimize ?? DEFAULT_OPTIMIZE_CONFIG;
  // Asumsi awal dibaca dari Optimasi (read-only). Pengguna masih bisa mengubah
  // nilai uji di halaman ini tanpa menulis balik ke konfigurasi Optimasi.
  const [targetPct, setTargetPct] = useState(config.targetPct ?? DEFAULT_TARGET_PCT);
  const [wantCapPct, setWantCapPct] = useState(config.wantCapPct ?? DEFAULT_WANT_CAP_PCT);
  const [shockInput, setShockInput] = useState("");

  const summary = useMemo(() => summarizeMonth(state.trx, month), [state.trx, month]);
  const result = useMemo(
    () =>
      optimize({
        income: summary.income,
        expenseRows: summary.rows,
        mapping: state.needWant,
        targetPct,
        wantCapPct,
        incomeDeltaPct: 0,
      }),
    [summary, state.needWant, targetPct, wantCapPct],
  );

  const shock = Number(shockInput.replace(/[^\d]/g, "")) || 0;
  const adaptive = useMemo(() => adaptivePlan(shock, result), [shock, result]);

  const asOf = month ? endOfMonth(month) : "";
  const saldo = useMemo(() => totalSaldo(state, asOf), [state, asOf]);

  // Nilai pratinjau memakai satu basis bilangan bulat supaya
  // pemasukan = pengeluaran + tabungan tetap konsisten.
  const baseIncome = Math.round(result.income);
  const baseExpense = Math.max(0, Math.round(result.expenseAfter));
  const baseSavings = baseIncome - baseExpense;
  const baseRatio = baseIncome > 0 ? (baseExpense / baseIncome) * 100 : 0;
  const shockValue = Math.round(adaptive.shock);
  const wantsUsed = adaptive.steps.find((s) => s.id === "wants")?.amount ?? 0;
  const savingsUsed = adaptive.steps.find((s) => s.id === "savings")?.amount ?? 0;
  const needsValue = Math.round(result.needsTotal);
  // Sisa anggaran keinginan setelah potongan optimasi, lalu sebagian bisa
  // dialihkan untuk menutup biaya tak terduga.
  const wantsValue = Math.max(0, baseExpense - needsValue);
  const wantsRemaining = Math.max(0, wantsValue - wantsUsed);
  // Tabungan menjadi penyeimbang: pemasukan = kebutuhan + keinginan +
  // biaya tak terduga + tabungan. Defisit muncul sebagai tabungan negatif.
  const adaptedSavings = baseIncome - needsValue - wantsRemaining - shockValue;
  const adaptedExpense = baseIncome - adaptedSavings;
  const adaptedRatio = baseIncome > 0 ? (adaptedExpense / baseIncome) * 100 : 0;
  const estimatedBalance = saldo - shockValue;
  const targetAfter = Math.max(0, Math.round(result.targetSavings) - savingsUsed);

  const allocation = [
    {
      id: "needs",
      label: "Kebutuhan pokok",
      amount: needsValue,
      color: ADAPTIVE_COLOR.emerald,
      note: "Dikunci, tidak dipotong.",
    },
    {
      id: "wants",
      label: "Keinginan tersisa",
      amount: wantsRemaining,
      color: ADAPTIVE_COLOR.amber,
      note:
        wantsUsed > 0
          ? `${rupiah(wantsUsed)} dialihkan ke biaya tak terduga.`
          : "Setelah potongan optimasi.",
    },
    {
      id: "shock",
      label: "Pengeluaran tak terduga",
      amount: shockValue,
      color: ADAPTIVE_COLOR.rose,
      note: "Pos biaya yang diisi pada skenario ini.",
    },
    {
      id: "savings",
      label: "Tabungan bersih",
      amount: adaptedSavings,
      color: ADAPTIVE_COLOR.violet,
      note:
        adaptedSavings < 0
          ? `Defisit ${rupiah(Math.abs(adaptedSavings))}; perlu tambahan dana.`
          : adaptedSavings < Math.round(result.targetSavings)
            ? `Di bawah target ${rupiah(result.targetSavings)}.`
            : `Memenuhi target ${rupiah(result.targetSavings)}.`,
    },
  ];
  const allocationPcts = sharePcts(
    allocation.map((row) => row.amount),
    baseIncome,
  );

  const beforeAfter: {
    label: string;
    before: string;
    after: string;
    delta: string;
    tone: "emerald" | "rose" | "slate";
  }[] = [
    {
      label: "Pemasukan bulanan",
      before: rupiah(baseIncome),
      after: rupiah(baseIncome),
      delta: "tetap",
      tone: "slate",
    },
    {
      label: "Pengeluaran bulan ini",
      before: rupiah(baseExpense),
      after: rupiah(adaptedExpense),
      delta: `${adaptedExpense >= baseExpense ? "+" : "−"}${rupiah(
        Math.abs(adaptedExpense - baseExpense),
      )}`,
      tone: adaptedExpense > baseExpense ? "rose" : "emerald",
    },
    {
      label: "Tabungan bersih",
      before: rupiah(baseSavings),
      after: rupiah(adaptedSavings),
      delta: `${adaptedSavings >= baseSavings ? "+" : "−"}${rupiah(
        Math.abs(adaptedSavings - baseSavings),
      )}`,
      tone: adaptedSavings < baseSavings ? "rose" : "emerald",
    },
    {
      label: "Rasio pengeluaran",
      before: percent(baseRatio),
      after: percent(adaptedRatio),
      delta: `${adaptedRatio >= baseRatio ? "+" : "−"}${percent(
        Math.abs(adaptedRatio - baseRatio),
      )}`,
      tone: adaptedRatio > baseRatio ? "rose" : "emerald",
    },
  ];

  return (
    <div className="page-enter space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-zine text-[10px] font-bold uppercase tracking-[0.18em] text-burnt-700">
            Model ketiga · Adaptability
          </p>
          <h2 className="font-editorial mt-1 text-2xl font-bold tracking-tight text-ink-900">
            Rencana saat pengeluaran tak terduga
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Basis data {month ? monthLabel(month) : "—"} · {summary.count} transaksi operasional
          </p>
        </div>
        <Badge
          tone={
            adaptive.status === "tertutup"
              ? "emerald"
              : adaptive.status === "sebagian"
                ? "amber"
                : "slate"
          }
        >
          {adaptive.status === "tertutup"
            ? "Tertutup"
            : adaptive.status === "sebagian"
              ? "Sebagian tertutup"
              : "Belum diuji"}
        </Badge>
      </div>

      <InfoNote tone="slate" icon={Info} title="Halaman terpisah dari Optimasi">
        Optimasi menyusun anggaran bulanan. Halaman Adaptability memakai hasil anggaran itu
        sebagai titik awal, lalu menunjukkan urutan dana yang dipakai bila muncul biaya
        mendadak. Tidak ada transaksi yang diubah.
      </InfoNote>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Pemasukan bulan ini"
          value={rupiah(result.income)}
          sub="Dasar perhitungan"
          icon={Wallet}
          tone="violet"
        />
        <StatCard
          label="Pengeluaran aktual"
          value={rupiah(result.expenseBefore)}
          sub={`Rasio ${percent(result.ratioBefore)}`}
          icon={TrendingDown}
          tone="rose"
        />
        <StatCard
          label="Surplus setelah optimasi"
          value={rupiah(Math.max(0, result.savingsAfter))}
          sub={`Target tabungan ${rupiah(result.targetSavings)}`}
          icon={Target}
          tone="emerald"
        />
        <StatCard
          label="Dana siaga"
          value={rupiah(adaptive.surplusAvailable + adaptive.wantsAvailable)}
          sub="Surplus + sisa keinginan"
          icon={Scale}
          tone="sky"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <Card className="p-4 sm:p-5">
          <SectionHeader
            icon={RefreshCw}
            title="Skenario"
            desc="Tentukan biaya mendadak dan asumsi anggaran."
          />

          <label className="mt-4 block">
            <span className="font-zine mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-slate-600">
              Nominal pengeluaran tak terduga
            </span>
            <Input
              inputMode="numeric"
              value={shockInput}
              onChange={(e) => setShockInput(e.target.value)}
              placeholder="Contoh: 500000"
            />
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            {[100000, 500000, 1000000].map((value) => (
              <Btn
                key={value}
                size="sm"
                variant="secondary"
                onClick={() => setShockInput(String(value))}
              >
                {rupiah(value)}
              </Btn>
            ))}
            {shockInput && (
              <Btn size="sm" variant="ghost" onClick={() => setShockInput("")}>
                Hapus
              </Btn>
            )}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2">
            <label className="block">
              <span className="font-zine mb-1.5 block text-[10px] font-bold uppercase tracking-[0.08em] text-slate-600">
                Target tabungan
              </span>
              <div className="flex items-center gap-1.5">
                <Input
                  type="number"
                  min={0}
                  max={60}
                  value={targetPct}
                  onChange={(e) =>
                    setTargetPct(Math.max(0, Math.min(60, Number(e.target.value) || 0)))
                  }
                  className="h-9 px-2 text-xs"
                />
                <span className="text-[11px] text-slate-400">%</span>
              </div>
            </label>
            <label className="block">
              <span className="font-zine mb-1.5 block text-[10px] font-bold uppercase tracking-[0.08em] text-slate-600">
                Batas potong
              </span>
              <div className="flex items-center gap-1.5">
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={wantCapPct}
                  onChange={(e) =>
                    setWantCapPct(Math.max(0, Math.min(100, Number(e.target.value) || 0)))
                  }
                  className="h-9 px-2 text-xs"
                />
                <span className="text-[11px] text-slate-400">%</span>
              </div>
            </label>
          </div>

          <div className="mt-4 rounded border border-ink-900/10 bg-bone-100/60 p-3">
            <p className="font-zine text-[10px] font-bold uppercase tracking-[0.1em] text-slate-500">
              Dana yang bisa dipakai
            </p>
            <div className="mt-2 space-y-1.5 text-[11.5px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">1. Surplus bulan ini</span>
                <span className="num font-semibold text-olive-600">
                  {rupiah(adaptive.surplusAvailable)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">2. Sisa keinginan</span>
                <span className="num font-semibold text-mustard-500">
                  {rupiah(adaptive.wantsAvailable)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">3. Target tabungan</span>
                <span className="num font-semibold text-navy-600">
                  {rupiah(adaptive.savingsAvailable)}
                </span>
              </div>
            </div>
          </div>

          <Btn
            variant="secondary"
            className="mt-4 w-full"
            onClick={() => {
              setTargetPct(DEFAULT_TARGET_PCT);
              setWantCapPct(DEFAULT_WANT_CAP_PCT);
              setShockInput("");
            }}
          >
            Reset skenario
          </Btn>
        </Card>

        <Card className="p-4 sm:p-5">
          <SectionHeader
            icon={Scale}
            title="Urutan penggunaan dana"
            desc="Surplus dipakai lebih dulu, lalu keinginan, lalu tabungan, baru mencari tambahan dana."
          />

          {adaptive.status === "kosong" ? (
            <div className="mt-4 grid min-h-[320px] place-items-center rounded border border-dashed border-ink-900/20 bg-bone-100/40 px-4 text-center">
              <div>
                <AlertTriangle className="mx-auto h-6 w-6 text-slate-400" />
                <p className="font-editorial mt-2 text-sm font-bold text-ink-900">
                  Belum ada nominal uji
                </p>
                <p className="mt-1 max-w-sm text-xs text-slate-500">
                  Masukkan nominal pengeluaran tak terduga di panel kiri untuk melihat
                  rencana dana langkah demi langkah.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="mt-4 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="font-zine text-[10px] font-bold uppercase tracking-[0.1em] text-slate-500">
                    Kebutuhan dana
                  </p>
                  <p className="num mt-1 text-2xl font-semibold text-ink-900">
                    {rupiah(adaptive.shock)}
                  </p>
                </div>
                <p className="text-[11px] text-slate-500">
                  Tertutup {rupiah(adaptive.covered)} · belum {rupiah(adaptive.uncovered)}
                </p>
              </div>

              <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-bone-200">
                {adaptive.steps.map((step) => (
                  <div
                    key={step.id}
                    style={{
                      width: `${(step.amount / adaptive.shock) * 100}%`,
                      backgroundColor: ADAPTIVE_COLOR[step.tone],
                    }}
                    title={`${step.label}: ${rupiah(step.amount)}`}
                  />
                ))}
              </div>

              <div className="mt-4 space-y-2">
                {adaptive.steps.map((step, index) => (
                  <div
                    key={step.id}
                    className="flex gap-3 rounded border border-ink-900/10 bg-bone-100/60 p-3"
                  >
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded bg-ink-900 font-zine text-[11px] font-bold text-bone-50">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-ink-900">{step.label}</p>
                        <p className="num text-sm font-semibold text-ink-900">
                          {rupiah(step.amount)}
                        </p>
                      </div>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                        {step.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div
                className={cn(
                  "mt-4 rounded border px-3.5 py-3 text-xs leading-relaxed",
                  adaptive.uncovered === 0
                    ? "border-olive-600/30 bg-olive-600/10 text-olive-700"
                    : "border-burgundy-700/30 bg-burgundy-700/10 text-burgundy-700",
                )}
              >
                <div className="flex gap-2">
                  {adaptive.uncovered === 0 ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  )}
                  <div>
                    {adaptive.uncovered === 0 ? (
                      <>
                        <strong>Tertutup tanpa utang baru.</strong> Kebutuhan dana selesai
                        sebelum tahap tambahan pemasukan.
                      </>
                    ) : (
                      <>
                        <strong>Masih kurang {rupiah(adaptive.uncovered)}.</strong> Setelah
                        surplus, keinginan, dan tabungan dipakai, perlu tambahan pemasukan
                        atau dana darurat dengan batas waktu yang jelas.
                      </>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </Card>
      </div>

      {/* Tambahan: pratinjau perbandingan rencana Optimasi sebelum & sesudah. */}
      {adaptive.status !== "kosong" && (
        <Card className="p-4 sm:p-5">
          <SectionHeader
            icon={Scale}
            title="Preview Adaptasi Optimasi"
            desc="Pembagian persentase anggaran setelah biaya tak terduga ditutup, lalu perbandingan nominal sebelum–sesudah."
            action={
              <Badge tone={adaptive.uncovered === 0 ? "emerald" : "rose"}>
                {adaptive.uncovered === 0 ? "Tertutup" : "Sebagian tertutup"}
              </Badge>
            }
          />

          <div className="mt-4 rounded-xl border border-ink-900/10 bg-paper-50 p-3.5 sm:p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-zine text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">
                  Pembagian anggaran optimasi
                </p>
                <p className="mt-0.5 max-w-xl text-[11.5px] leading-relaxed text-slate-500">
                  Persentase dari pemasukan {rupiah(baseIncome)}. Anggaran optimasi
                  membagi pemasukan ke kebutuhan pokok, keinginan, biaya tak terduga,
                  dan tabungan; biaya tak terduga dihitung sebagai pos tersendiri.
                </p>
              </div>
              <Badge
                tone={
                  baseIncome <= 0
                    ? "slate"
                    : adaptedSavings >= 0
                      ? "emerald"
                      : "rose"
                }
              >
                {baseIncome <= 0
                  ? "Tanpa pemasukan"
                  : adaptedSavings >= 0
                    ? "Total 100%"
                    : "Defisit"}
              </Badge>
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {allocation.map((row, index) => {
                const pct = allocationPcts[index] ?? 0;
                const negative = row.amount < 0;
                return (
                  <div
                    key={row.id}
                    className="rounded-lg border border-ink-900/10 bg-bone-100/50 p-2.5"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[11px] font-semibold text-ink-900">
                        {row.label}
                      </span>
                      <span
                        className={cn(
                          "num text-sm font-bold",
                          negative ? "text-burgundy-700" : "text-ink-900",
                        )}
                      >
                        {percent(pct, 1)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-bone-200">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(100, Math.abs(pct))}%`,
                          backgroundColor: negative
                            ? ADAPTIVE_COLOR.rose
                            : row.color,
                        }}
                      />
                    </div>
                    <div className="mt-1 flex items-start justify-between gap-2">
                      <span className="text-[9.5px] leading-tight text-slate-500">
                        {row.note}
                      </span>
                      <span
                        className={cn(
                          "num shrink-0 text-[10.5px] font-semibold",
                          negative ? "text-burgundy-700" : "text-slate-700",
                        )}
                      >
                        {rupiah(row.amount)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="mt-2 text-[9.5px] leading-relaxed text-slate-400">
              Total keempat pos = 100% dari pemasukan.{" "}
              {adaptedSavings < 0
                ? `Defisit ${rupiah(
                    Math.abs(adaptedSavings),
                  )} berarti biaya tak terduga belum tertutup penuh dari dana yang tersedia.`
                : "Tabungan menyesuaikan setelah biaya tak terduga ditutup."}
            </p>
          </div>

          <div className="mt-5">
            <p className="font-zine text-[10px] font-bold uppercase tracking-[0.1em] text-slate-500">
              Perbandingan sebelum–sesudah
            </p>
          </div>

          <div className="mt-2 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="overflow-hidden rounded-xl border border-ink-900/10">
              <div className="grid grid-cols-[1fr_auto_auto] items-center gap-2 bg-bone-100/70 px-3 py-2 text-[9px] font-bold uppercase tracking-[0.1em] text-slate-500">
                <span>Pos</span>
                <span className="w-20 text-right">Sebelum</span>
                <span className="w-24 text-right">Sesudah</span>
              </div>
              {beforeAfter.map((row) => (
                <div
                  key={row.label}
                  className="grid grid-cols-[1fr_auto_auto] items-center gap-2 border-t border-ink-900/8 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[11.5px] text-slate-600">{row.label}</p>
                    <p
                      className={cn(
                        "num mt-0.5 text-[10px] font-semibold",
                        row.tone === "rose"
                          ? "text-burgundy-700"
                          : row.tone === "emerald"
                            ? "text-olive-700"
                            : "text-slate-400",
                      )}
                    >
                      {row.delta}
                    </p>
                  </div>
                  <span className="num w-20 text-right text-[12px] text-slate-500">
                    {row.before}
                  </span>
                  <span className="num w-24 text-right text-[12.5px] font-semibold text-ink-900">
                    {row.after}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <div className="rounded-xl border border-ink-900/10 bg-paper-50 p-3">
                <p className="text-[9px] font-bold uppercase tracking-[0.1em] text-slate-400">
                  Penyesuaian target tabungan
                </p>
                <p className="num mt-1 text-sm font-semibold text-ink-900">
                  {rupiah(result.targetSavings)} → {rupiah(targetAfter)}
                </p>
                <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                  {savingsUsed > 0
                    ? `${rupiah(savingsUsed)} setoran ditunda sementara, bukan dihapus dari target.`
                    : "Target tabungan tidak perlu ditunda pada skenario ini."}
                </p>
              </div>
              <div
                className={cn(
                  "rounded-xl border p-3",
                  estimatedBalance >= 0
                    ? "border-ink-900/10 bg-paper-50"
                    : "border-burgundy-700/25 bg-burgundy-700/[0.06]",
                )}
              >
                <p className="text-[9px] font-bold uppercase tracking-[0.1em] text-slate-400">
                  Perkiraan saldo akhir
                </p>
                <p
                  className={cn(
                    "num mt-1 text-sm font-semibold",
                    estimatedBalance >= 0 ? "text-ink-900" : "text-burgundy-700",
                  )}
                >
                  {rupiah(estimatedBalance)}
                </p>
                <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                  Saldo aktual {rupiah(saldo)} − simulasi {rupiah(shockValue)}.
                </p>
              </div>
              <InfoNote
                tone={adaptive.uncovered === 0 ? "emerald" : "rose"}
                icon={adaptive.uncovered === 0 ? CheckCircle2 : AlertTriangle}
              >
                {adaptive.uncovered === 0 ? (
                  <>
                    Tertutup penuh dari dana yang tersedia. Tabungan bersih menjadi{" "}
                    <strong>{rupiah(adaptedSavings)}</strong>.
                  </>
                ) : (
                  <>
                    Masih kurang <strong>{rupiah(adaptive.uncovered)}</strong>. Simulasi ini
                    hanya pratinjau dan tidak membuat transaksi atau utang.
                  </>
                )}
              </InfoNote>
            </div>
          </div>
        </Card>
      )}

      <Card className="p-4 sm:p-5">
        <SectionHeader
          icon={Info}
          title="Cara kerja Adaptability"
          desc="Aturan pengambilan keputusan yang bisa dijelaskan dan diuji ulang."
        />
        <div className="mt-4 grid gap-3 text-[11.5px] leading-relaxed text-slate-600 sm:grid-cols-2">
          <div className="rounded border border-ink-900/10 bg-bone-100/50 p-3">
            <p className="font-semibold text-ink-900">1. Pakai surplus</p>
            <p className="mt-1">
              Sisa pemasukan setelah seluruh pengeluaran dan target tabungan dipakai lebih
              dulu.
            </p>
          </div>
          <div className="rounded border border-ink-900/10 bg-bone-100/50 p-3">
            <p className="font-semibold text-ink-900">2. Tunda keinginan</p>
            <p className="mt-1">
              Pengeluaran nonpokok yang masih tersisa dikurangi, bukan kebutuhan pokok.
            </p>
          </div>
          <div className="rounded border border-ink-900/10 bg-bone-100/50 p-3">
            <p className="font-semibold text-ink-900">3. Tunda tabungan</p>
            <p className="mt-1">
              Setoran target tabungan ditunda sementara. Nilainya tidak dihapus dari target.
            </p>
          </div>
          <div className="rounded border border-ink-900/10 bg-bone-100/50 p-3">
            <p className="font-semibold text-ink-900">4. Cari tambahan dana</p>
            <p className="mt-1">
              Jika tiga tahap sebelumnya belum cukup, sisa kekurangan harus ditutup dengan
              pemasukan tambahan atau dana darurat.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
