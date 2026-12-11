import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Scale,
  SlidersHorizontal,
  Target,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useStore } from "../lib/store";
import { optimize } from "../lib/optimize";
import { allocateShares, equalShares, rescaleShares } from "../lib/budget";
import { summarizeMonth } from "../lib/calc";
import { axisRupiah, monthLabel, percent, rupiah } from "../lib/format";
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
import { ChartTooltip } from "../components/charts";

function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  suffix,
  hint,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  suffix?: string;
  hint?: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {label}
        </span>
        <span className="num rounded-lg bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-white">
          {value}
          {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-emerald-600"
      />
      {hint && <p className="mt-1 text-[10px] text-slate-400">{hint}</p>}
    </div>
  );
}

const DEFAULT_TARGET_PCT = 20;
const DEFAULT_WANT_CAP_PCT = 50;

export function Optimize() {
  const { state, month, setOptimizeConfig } = useStore();
  const [targetPct, setTargetPct] = useState(
    () => state.optimize?.targetPct ?? DEFAULT_TARGET_PCT,
  );
  const [wantCapPct, setWantCapPct] = useState(
    () => state.optimize?.wantCapPct ?? DEFAULT_WANT_CAP_PCT,
  );
  const [incomeDeltaPct, setIncomeDeltaPct] = useState(
    () => state.optimize?.incomeDeltaPct ?? 0,
  );
  const [budgetPcts, setBudgetPcts] = useState<Record<string, number> | null>(null);

  // Simpan pengaturan agar Adaptability memakai basis optimasi yang sama.
  useEffect(() => {
    setOptimizeConfig({ targetPct, wantCapPct, incomeDeltaPct });
  }, [targetPct, wantCapPct, incomeDeltaPct, setOptimizeConfig]);

  const summary = useMemo(() => summarizeMonth(state.trx, month), [state.trx, month]);

  const result = useMemo(
    () =>
      optimize({
        income: summary.income,
        expenseRows: summary.rows,
        mapping: state.needWant,
        targetPct,
        wantCapPct,
        incomeDeltaPct,
      }),
    [summary, state.needWant, targetPct, wantCapPct, incomeDeltaPct],
  );

  const spendPct = Math.max(0, 100 - targetPct);
  const defaultBudget = useMemo(
    () =>
      allocateShares(
        result.rows.map((r) => ({ name: r.kategori, value: r.before })),
        spendPct,
      ),
    [result.rows, spendPct],
  );
  const budgetMap = useMemo(() => {
    if (!budgetPcts) return defaultBudget;
    return Object.fromEntries(
      result.rows.map((r) => [
        r.kategori,
        budgetPcts[r.kategori] ?? defaultBudget[r.kategori] ?? 0,
      ]),
    );
  }, [budgetPcts, defaultBudget, result.rows]);

  const budgetRows = useMemo(
    () =>
      result.rows.map((r) => {
        const pct = budgetMap[r.kategori] ?? 0;
        const amount = (result.income * pct) / 100;
        return {
          kategori: r.kategori,
          pct,
          amount,
          actual: r.before,
          difference: r.before - amount,
          optimized: r.after,
        };
      }),
    [budgetMap, result.income, result.rows],
  );

  const allocatedSpendPct = budgetRows.reduce((a, r) => a + r.pct, 0);
  const unallocatedPct = spendPct - allocatedSpendPct;
  const budgetTotal = budgetRows.reduce((a, r) => a + r.amount, 0);

  const chartData = result.rows.map((r) => ({
    name: r.kategori,
    Anggaran: Math.round(((budgetMap[r.kategori] ?? 0) * result.income) / 100),
    Sebelum: r.before,
    Sesudah: Math.round(r.after),
  }));

  const changeTargetPct = (value: number) => {
    const nextSpendPct = 100 - value;
    setBudgetPcts((prev) => rescaleShares(prev ?? defaultBudget, nextSpendPct));
    setTargetPct(value);
  };

  const setBudgetPct = (kategori: string, value: number) => {
    setBudgetPcts({
      ...budgetMap,
      [kategori]: Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0)),
    });
  };

  const hasData = result.expenseBefore > 0 || summary.income > 0;
  const needsShare =
    result.expenseBefore > 0 ? (result.needsTotal / result.expenseBefore) * 100 : 0;
  const wantsShare =
    result.expenseBefore > 0 ? (result.wantsTotal / result.expenseBefore) * 100 : 0;

  return (
    <div className="page-enter space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-600">
            Model optimasi
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            Optimasi alokasi pengeluaran
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Basis data: {month ? monthLabel(month) : "—"} · {summary.count} transaksi operasional
          </p>
        </div>
        <Badge tone={result.feasible ? "emerald" : "amber"}>
          {result.feasible ? "Target dapat dicapai" : "Target belum tercapai"}
        </Badge>
      </div>

      {!hasData && (
        <InfoNote tone="amber" icon={AlertTriangle}>
          Belum ada pemasukan/pengeluaran operasional pada bulan ini, sehingga model tidak punya
          bahan untuk dioptimasi.
        </InfoNote>
      )}

      <Card className="p-4 sm:p-5">
        <SectionHeader
          icon={Wallet}
          title="Anggaran dulu, baru sesuaikan"
          desc="Tentukan porsi pemasukan per kategori. Rupiahnya dihitung otomatis, lalu dibandingkan dengan pengeluaran aktual dan hasil optimasi."
          action={
            <Badge tone={Math.abs(unallocatedPct) < 0.5 ? "emerald" : "amber"}>
              {percent(allocatedSpendPct, 0)} / {percent(spendPct, 0)}
            </Badge>
          }
        />

        <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {budgetRows.map((row) => (
            <div key={row.kategori} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-semibold text-slate-800">{row.kategori}</p>
                <span
                  className={cn(
                    "shrink-0 rounded-md px-1.5 py-0.5 text-[9px] font-semibold uppercase",
                    row.difference > 0
                      ? "bg-rose-50 text-rose-600"
                      : row.difference < 0
                        ? "bg-emerald-50 text-emerald-600"
                        : "bg-slate-100 text-slate-500",
                  )}
                >
                  {row.difference > 0 ? "Lebih" : row.difference < 0 ? "Sisa" : "Pas"}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-1.5">
                <Input
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  value={row.pct}
                  onChange={(e) => setBudgetPct(row.kategori, Number(e.target.value))}
                  className="h-9 w-[68px] px-2 text-xs"
                  aria-label={`Persentase anggaran ${row.kategori}`}
                />
                <span className="text-[11px] text-slate-400">%</span>
                <span className="num ml-auto text-sm font-semibold text-slate-900">
                  {rupiah(row.amount)}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-slate-500">
                <span className="truncate">Aktual {rupiah(row.actual)}</span>
                <span
                  className={cn(
                    "num shrink-0 font-semibold",
                    row.difference > 0 ? "text-rose-500" : "text-emerald-600",
                  )}
                >
                  {row.difference > 0 ? `+${rupiah(row.difference)}` : rupiah(row.difference)}
                </span>
              </div>
            </div>
          ))}
          {budgetRows.length === 0 && (
            <p className="text-xs text-slate-400 sm:col-span-2 xl:col-span-4">
              Belum ada kategori pengeluaran pada bulan ini.
            </p>
          )}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <StatCard
            label="Porsi tabungan"
            value={rupiah(result.targetSavings)}
            sub={`${percent(targetPct, 0)} dari pemasukan ${rupiah(result.income)}`}
            icon={Target}
            tone="violet"
          />
          <StatCard
            label="Anggaran pengeluaran"
            value={rupiah(budgetTotal)}
            sub={`${percent(allocatedSpendPct, 0)} dari pemasukan`}
            icon={Wallet}
            tone="teal"
          />
          <StatCard
            label="Belum dialokasikan"
            value={percent(Math.abs(unallocatedPct), 0)}
            sub={
              unallocatedPct >= 0
                ? `${rupiah((result.income * unallocatedPct) / 100)} masih bisa dibagi`
                : `${rupiah((result.income * Math.abs(unallocatedPct)) / 100)} melebihi porsi`
            }
            icon={Scale}
            tone={Math.abs(unallocatedPct) < 0.5 ? "emerald" : unallocatedPct > 0 ? "amber" : "rose"}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Btn
            size="sm"
            variant="secondary"
            onClick={() =>
              setBudgetPcts(
                allocateShares(
                  result.rows.map((r) => ({ name: r.kategori, value: r.before })),
                  spendPct,
                ),
              )
            }
          >
            Pakai porsi aktual
          </Btn>
          <Btn
            size="sm"
            variant="secondary"
            onClick={() => setBudgetPcts(equalShares(result.rows.map((r) => r.kategori), spendPct))}
          >
            Bagi rata
          </Btn>
          {Math.abs(unallocatedPct) >= 0.5 && (
            <Btn
              size="sm"
              variant="primary"
              onClick={() =>
                setBudgetPcts(
                  allocateShares(
                    result.rows.map((r) => ({ name: r.kategori, value: r.before })),
                    spendPct,
                  ),
                )
              }
            >
              Seimbangkan ke {percent(spendPct, 0)}
            </Btn>
          )}
        </div>

        <div className="mt-3">
          <InfoNote tone={Math.abs(unallocatedPct) < 0.5 ? "slate" : "amber"}>
            Porsi tabungan {percent(targetPct, 0)} disisihkan lebih dulu, sehingga porsi yang bisa
            dianggarkan untuk pengeluaran {percent(spendPct, 0)}. Total kategori saat ini{" "}
            {percent(allocatedSpendPct, 0)}
            {Math.abs(unallocatedPct) < 0.5
              ? " — sudah pas."
              : unallocatedPct > 0
                ? ` — masih ada ${percent(unallocatedPct, 0)} belum dibagi.`
                : ` — lebih ${percent(Math.abs(unallocatedPct), 0)} dari porsi.`}
          </InfoNote>
        </div>
      </Card>

      <div className="grid gap-4 xl:grid-cols-[340px_1fr]">
        <Card className="p-4 sm:p-5">
          <SectionHeader
            icon={SlidersHorizontal}
            title="Skenario"
            desc="Ubah parameter, hasil dihitung ulang langsung."
          />
          <div className="mt-4 space-y-5">
            <Slider
              label="Target tabungan"
              value={targetPct}
              min={0}
              max={60}
              suffix="%"
              onChange={changeTargetPct}
              hint={`${rupiah(result.targetSavings)} dari pemasukan ${rupiah(result.income)}`}
            />
            <Slider
              label="Batas potong per kategori keinginan"
              value={wantCapPct}
              min={0}
              max={100}
              suffix="%"
              onChange={setWantCapPct}
              hint="Batas maksimum pengurangan tiap kategori, bukan total."
            />
            <Slider
              label="Perubahan pemasukan"
              value={incomeDeltaPct}
              min={-40}
              max={40}
              suffix="%"
              onChange={setIncomeDeltaPct}
              hint="Uji coba what-if bila pemasukan naik/turun."
            />

            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Komposisi pengeluaran
              </p>
              <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-slate-200">
                <div className="h-full bg-emerald-500" style={{ width: `${needsShare}%` }} />
                <div className="h-full bg-amber-400" style={{ width: `${wantsShare}%` }} />
              </div>
              <div className="mt-2 space-y-1 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Kebutuhan (dikunci)</span>
                  <span className="num font-semibold text-slate-800">
                    {rupiah(result.needsTotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Keinginan (bisa dipotong)</span>
                  <span className="num font-semibold text-slate-800">
                    {rupiah(result.wantsTotal)}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                3 kategori pengeluaran terbesar
              </p>
              <div className="mt-2 space-y-1">
                {result.rows.slice(0, 3).map((r, i) => (
                  <div key={r.kategori} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="flex min-w-0 items-center gap-1.5 text-slate-600">
                      <span className="num text-slate-300">{i + 1}</span>
                      <span className="truncate">{r.kategori}</span>
                    </span>
                    <span className="num shrink-0 font-semibold text-slate-800">
                      {rupiah(r.before)}
                    </span>
                  </div>
                ))}
                {result.rows.length === 0 && (
                  <p className="text-[11px] text-slate-400">Belum ada pengeluaran.</p>
                )}
              </div>
            </div>

            <Btn
              variant="secondary"
              className="w-full"
              onClick={() => {
                setTargetPct(DEFAULT_TARGET_PCT);
                setWantCapPct(DEFAULT_WANT_CAP_PCT);
                setIncomeDeltaPct(0);
                setBudgetPcts(null);
              }}
            >
              Reset skenario
            </Btn>
          </div>
        </Card>

        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Pengeluaran Sebelum"
              value={rupiah(result.expenseBefore)}
              sub={`Rasio ${percent(result.ratioBefore)} dari pemasukan`}
              icon={TrendingDown}
              tone="rose"
            />
            <StatCard
              label="Pengeluaran Sesudah"
              value={rupiah(result.expenseAfter)}
              sub={`Rasio ${percent(result.ratioAfter)} dari pemasukan`}
              icon={Scale}
              tone="emerald"
            />
            <StatCard
              label="Tabungan Sebelum"
              value={rupiah(result.savingsBefore)}
              sub={
                result.savingsBefore >= 0
                  ? "Surplus aktual bulan ini"
                  : "Defisit aktual bulan ini"
              }
              icon={Wallet}
              tone={result.savingsBefore >= 0 ? "emerald" : "rose"}
            />
            <StatCard
              label="Tabungan Sesudah"
              value={rupiah(result.savingsAfter)}
              sub={
                result.feasible
                  ? `Potensi tabungan ${rupiah(Math.max(0, result.savingsAfter))}`
                  : `Maksimum tercapai ${rupiah(Math.max(0, result.maxSavings))}`
              }
              icon={Target}
              tone={result.feasible ? "violet" : "amber"}
              highlight
            />
          </div>

          <Card className="p-4 sm:p-5">
            <div
              className={cn(
                "rounded-xl border px-3.5 py-3 text-xs leading-relaxed",
                result.feasible
                  ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                  : "border-amber-200 bg-amber-50/70 text-amber-900",
              )}
            >
              <div className="flex gap-2.5">
                {result.feasible ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 opacity-80" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 opacity-80" />
                )}
                <div>
                  {result.cutNeeded <= 0 ? (
                    <>
                      <strong>Tanpa potongan.</strong> Pemasukan {rupiah(result.income)} sudah
                      menutup seluruh pengeluaran dan target tabungan {rupiah(result.targetSavings)}.
                    </>
                  ) : result.feasible ? (
                    <>
                      <strong>Target tercapai.</strong> Perlu memotong {rupiah(result.cutNeeded)}{" "}
                      dari kategori keinginan, yaitu {percent(result.cutRate)} dari tiap kategori
                      (dibatasi {wantCapPct}% per kategori). Tabungan menjadi{" "}
                      {rupiah(result.savingsAfter)}.
                    </>
                  ) : (
                    <>
                      <strong>Target belum tercapai.</strong> Butuh potongan{" "}
                      {rupiah(result.cutNeeded)}, sedangkan potongan maksimum pada batas{" "}
                      {wantCapPct}% hanya {rupiah(result.maxCut)}. Tabungan maksimum{" "}
                      {rupiah(result.maxSavings)} atau kurang {rupiah(result.shortfall)} dari
                      target.
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 h-[300px] w-full">
              {chartData.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-slate-400">
                  Belum ada kategori pengeluaran.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    layout="vertical"
                    margin={{ top: 4, right: 8, left: 4, bottom: 0 }}
                    barGap={2}
                  >
                    <CartesianGrid horizontal={false} strokeDasharray="3 3" stroke="#eef2f7" />
                    <XAxis
                      type="number"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fontSize: 10, fill: "#94a3b8" }}
                      tickFormatter={axisRupiah}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      tickLine={false}
                      axisLine={false}
                      width={92}
                      tick={{ fontSize: 10, fill: "#64748b" }}
                    />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(148,163,184,0.08)" }} />
                    <Legend
                      iconType="circle"
                      iconSize={7}
                      wrapperStyle={{ fontSize: 11, color: "#64748b" }}
                    />
                    <Bar
                      dataKey="Anggaran"
                      fill="#c15a2b"
                      radius={[0, 3, 3, 0]}
                      maxBarSize={11}
                      isAnimationActive={false}
                    />
                    <Bar
                      dataKey="Sebelum"
                      fill="#cbd5e1"
                      radius={[0, 3, 3, 0]}
                      maxBarSize={11}
                      isAnimationActive={false}
                    />
                    <Bar
                      dataKey="Sesudah"
                      fill="#5b7f96"
                      radius={[0, 3, 3, 0]}
                      maxBarSize={11}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>
        </div>
      </div>

      <Card className="p-4 sm:p-5">
        <SectionHeader
          icon={Wallet}
          title="Anggaran, aktual, dan alokasi sesudah optimasi"
          desc="Anggaran dari porsi yang kamu tentukan; kebutuhan tidak dipotong, keinginan dipotong merata sampai target terpenuhi."
          action={<Badge tone="slate">{result.rows.length} kategori</Badge>}
        />
        <div className="scroll-thin mt-4 overflow-x-auto rounded-xl border border-slate-100">
          <table className="w-full min-w-[820px] text-left text-[12.5px]">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-3 py-2.5 font-semibold">Kategori</th>
                <th className="px-3 py-2.5 font-semibold">Jenis</th>
                <th className="px-3 py-2.5 text-right font-semibold">Anggaran</th>
                <th className="px-3 py-2.5 text-right font-semibold">Aktual</th>
                <th className="px-3 py-2.5 text-right font-semibold">Vs Anggaran</th>
                <th className="px-3 py-2.5 text-right font-semibold">Potongan</th>
                <th className="px-3 py-2.5 text-right font-semibold">Sesudah</th>
                <th className="px-3 py-2.5 text-right font-semibold">% Potong</th>
              </tr>
            </thead>
            <tbody>
              {result.rows.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-3 py-8 text-center text-xs text-slate-400">
                    Belum ada pengeluaran pada bulan ini.
                  </td>
                </tr>
              )}
              {result.rows.map((r) => {
                const budget = budgetRows.find((b) => b.kategori === r.kategori);
                const selisih = r.before - (budget?.amount ?? 0);
                return (
                  <tr key={r.kategori} className="border-t border-slate-100 hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 font-medium text-slate-800">{r.kategori}</td>
                    <td className="px-3 py-2.5">
                      <Badge tone={r.type === "Kebutuhan" ? "emerald" : "amber"}>{r.type}</Badge>
                    </td>
                    <td className="num px-3 py-2.5 text-right text-indigo-600">
                      {rupiah(budget?.amount ?? 0)}
                    </td>
                    <td className="num px-3 py-2.5 text-right text-slate-600">
                      {rupiah(r.before)}
                    </td>
                    <td
                      className={cn(
                        "num px-3 py-2.5 text-right font-medium",
                        selisih > 0 ? "text-rose-600" : "text-emerald-600",
                      )}
                    >
                      {selisih > 0 ? `+${rupiah(selisih)}` : rupiah(selisih)}
                    </td>
                    <td
                      className={cn(
                        "num px-3 py-2.5 text-right font-medium",
                        r.cut > 0 ? "text-rose-600" : "text-slate-300",
                      )}
                    >
                      {r.cut > 0 ? `−${rupiah(r.cut)}` : "—"}
                    </td>
                    <td className="num px-3 py-2.5 text-right font-semibold text-slate-900">
                      {rupiah(r.after)}
                    </td>
                    <td className="num px-3 py-2.5 text-right text-slate-500">
                      {r.cut > 0 ? percent(r.cutPct) : "0%"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-slate-50/80">
              <tr className="text-[12.5px] font-semibold text-slate-800">
                <td className="px-3 py-2.5" colSpan={2}>
                  Total pengeluaran
                </td>
                <td className="num px-3 py-2.5 text-right text-indigo-600">{rupiah(budgetTotal)}</td>
                <td className="num px-3 py-2.5 text-right">{rupiah(result.expenseBefore)}</td>
                <td
                  className={cn(
                    "num px-3 py-2.5 text-right",
                    result.expenseBefore - budgetTotal > 0 ? "text-rose-600" : "text-emerald-600",
                  )}
                >
                  {result.expenseBefore - budgetTotal > 0
                    ? `+${rupiah(result.expenseBefore - budgetTotal)}`
                    : rupiah(result.expenseBefore - budgetTotal)}
                </td>
                <td className="num px-3 py-2.5 text-right text-rose-600">
                  −{rupiah(result.expenseBefore - result.expenseAfter)}
                </td>
                <td className="num px-3 py-2.5 text-right">{rupiah(result.expenseAfter)}</td>
                <td className="px-3 py-2.5" />
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>

      <Card className="p-4 sm:p-5">
        <SectionHeader
          icon={Info}
          title="Metode & asumsi model"
          desc="Model optimasi deterministik, bukan machine learning."
        />
        <div className="mt-4 grid gap-3 text-[11.5px] leading-relaxed text-slate-600 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
            <p className="flex items-center gap-1.5 font-semibold text-slate-800">
              <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
              Variabel keputusan
            </p>
            <p className="mt-1">
              Alokasi akhir tiap kategori pengeluaran setelah potongan (A<sub>k</sub> ≥ 0).
            </p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
            <p className="flex items-center gap-1.5 font-semibold text-slate-800">
              <Target className="h-3.5 w-3.5 text-violet-600" />
              Fungsi tujuan
            </p>
            <p className="mt-1">
              Memaksimasi tabungan = pemasukan − Σ alokasi pengeluaran. Setara dengan meminimasi
              total potongan yang diperlukan.
            </p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
            <p className="flex items-center gap-1.5 font-semibold text-slate-800">
              <Scale className="h-3.5 w-3.5 text-sky-600" />
              Kendala
            </p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              <li>Total pengeluaran ≤ pemasukan − target tabungan.</li>
              <li>Kategori kebutuhan tidak boleh dipotong.</li>
              <li>Potongan tiap kategori keinginan ≤ batas potong.</li>
              <li>Alokasi tiap kategori tidak negatif.</li>
            </ul>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
            <p className="flex items-center gap-1.5 font-semibold text-slate-800">
              <SlidersHorizontal className="h-3.5 w-3.5 text-amber-600" />
              Metode &amp; alasan
            </p>
            <p className="mt-1">
              Potongan proporsional seragam pada kategori keinginan, dicari dengan binary search
              sampai total potongan memenuhi kebutuhan. Dipilih agar beban potong merata, mudah
              dijelaskan, dan tidak menghapus kebutuhan pokok secara ekstrem. Kebutuhan dikunci
              100% karena memotong sewa/makan/transport berisiko.
            </p>
          </div>
        </div>
        <div className="mt-3">
          <InfoNote tone="slate">
            Model memakai data bulan terpilih. Klasifikasi Kebutuhan/Keinginan dapat diubah di
            Dashboard dan langsung memengaruhi hasil. Angka "sesudah" adalah hasil uji coba, bukan
            transaksi.
          </InfoNote>
        </div>
      </Card>
    </div>
  );
}
