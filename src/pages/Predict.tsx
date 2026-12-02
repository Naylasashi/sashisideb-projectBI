import { useMemo } from "react";
import {
  Activity,
  AlertTriangle,
  Info,
  LineChart as LineChartIcon,
  Target,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useStore } from "../lib/store";
import {
  buildPredictionBundle,
  historySeries,
  MIN_MONTHS_FOR_LR,
  MIN_MONTHS_FOR_MA,
  type PredictionResult,
} from "../lib/predict";
import {
  axisRupiah,
  monthLabel,
  monthShort,
  percent,
  rupiah,
} from "../lib/format";
import { Badge, Card, SectionHeader, StatCard, cn } from "../components/ui";
import { ChartTooltip } from "../components/charts";

interface ChartRow {
  name: string;
  Aktual?: number;
  "Moving Average"?: number;
  "Regresi Linear"?: number;
}

function PredictionCard({
  result,
  model,
}: {
  result: PredictionResult | null;
  model: "ma" | "lr";
}) {
  if (!result) {
    return (
      <Card className="p-4 sm:p-5">
        <SectionHeader
          icon={AlertTriangle}
          title="Belum cukup data"
          desc={`Metode ini membutuhkan minimal ${
            model === "lr" ? MIN_MONTHS_FOR_LR : MIN_MONTHS_FOR_MA
          } bulan data.`}
        />
        <p className="mt-4 text-xs leading-relaxed text-slate-500">
          Tambahkan transaksi bulan berikutnya lewat menu Transaksi agar model bisa dihitung.
        </p>
      </Card>
    );
  }

  const Icon = result.model === "ma" ? Activity : LineChartIcon;

  return (
    <Card className="p-4 sm:p-5">
      <SectionHeader
        icon={Icon}
        title={result.label}
        desc={result.method}
        action={
          <Badge tone={result.model === "ma" ? "sky" : "violet"}>
            {result.model === "ma" ? "MA" : "OLS"}
          </Badge>
        }
      />

      <div className="mt-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
          Prediksi pengeluaran {monthLabel(result.targetMonth)}
        </p>
        <p className="num font-editorial mt-1 text-3xl font-bold text-ink-900">
          {rupiah(result.expense)}
        </p>
        <p className="mt-1 text-[11px] text-slate-500">
          {result.direction} {rupiah(Math.abs(result.deltaExpense))} (
          {percent(result.percentExpense, 2)}) dibanding bulan terakhir data.
        </p>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-ink-900/10 pt-3 text-[11px]">
        <div>
          <p className="text-slate-500">Pemasukan</p>
          <p className="num mt-0.5 font-semibold">{rupiah(result.income)}</p>
        </div>
        <div>
          <p className="text-slate-500">Sisa</p>
          <p
            className={cn(
              "num mt-0.5 font-semibold",
              result.net >= 0 ? "text-olive-600" : "text-burgundy-700",
            )}
          >
            {rupiah(result.net)}
          </p>
        </div>
        <div>
          <p className="text-slate-500">Dasar</p>
          <p className="num mt-0.5 font-semibold">{result.monthsUsed} bulan</p>
        </div>
      </div>

      <p className="mt-3 text-[10px] leading-relaxed text-slate-400">
        Basis: {result.basis.map(monthShort).join(" · ")}
      </p>
    </Card>
  );
}

export function Predict() {
  const { state } = useStore();
  const series = useMemo(() => historySeries(state.trx), [state.trx]);
  const bundle = useMemo(() => buildPredictionBundle(series, state.trx), [series, state.trx]);

  const targetLabel = bundle.targetMonth ? monthLabel(bundle.targetMonth) : "bulan berikutnya";

  const chartData = useMemo<ChartRow[]>(() => {
    const rows: ChartRow[] = series.map((s) => ({
      name: monthShort(s.month),
      Aktual: s.expense,
    }));
    if (!bundle.targetMonth) return rows;

    rows.push({
      name: monthShort(bundle.targetMonth),
      "Moving Average": bundle.ma?.expense,
      "Regresi Linear": bundle.lr?.expense,
    });
    return rows;
  }, [series, bundle]);

  const tableMonths = useMemo(() => {
    const rows = series.map((s) => ({ month: s.month, actual: s.expense as number | undefined }));
    if (bundle.targetMonth) {
      rows.push({ month: bundle.targetMonth, actual: undefined });
    }
    return rows;
  }, [series, bundle]);

  const range = bundle.training.length
    ? `${monthShort(bundle.training[0].month)} – ${monthShort(
        bundle.training[bundle.training.length - 1].month,
      )}`
    : "—";

  return (
    <div className="page-enter space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-zine text-[10px] font-bold uppercase tracking-[0.18em] text-burnt-700">
            Model prediksi
          </p>
          <h2 className="font-editorial mt-1 text-2xl font-bold tracking-tight text-ink-900">
            Prediksi pengeluaran {targetLabel}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Dua metode dihitung dari data yang sama sebagai estimasi. Hasil belum
            dibandingkan dengan aktual karena bulan target belum selesai.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="slate">{range}</Badge>
          <Badge tone="amber">Prediksi murni</Badge>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Bulan target"
          value={targetLabel}
          sub="Bulan yang diprediksi"
          icon={Target}
          tone="indigo"
        />
        <StatCard
          label="Data latih"
          value={`${bundle.training.length} bulan`}
          sub={range}
          icon={Activity}
          tone="sky"
        />
        <StatCard
          label="Metode"
          value="MA & Regresi"
          sub="Moving average dan regresi linear"
          icon={LineChartIcon}
          tone="violet"
        />
        <StatCard
          label="Sifat hasil"
          value="Estimasi"
          sub="Bukan angka aktual"
          icon={Info}
          tone="slate"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <PredictionCard result={bundle.ma} model="ma" />
        <PredictionCard result={bundle.lr} model="lr" />
      </div>

      <Card className="p-4 sm:p-5">
        <SectionHeader
          icon={LineChartIcon}
          title="Riwayat pengeluaran dan hasil prediksi"
          desc={`Pengeluaran aktual bulan yang sudah tercatat, ditambah estimasi dua model untuk ${targetLabel}.`}
          action={
            <div className="flex flex-wrap gap-2">
              <Badge tone="sky">Aktual</Badge>
              <Badge tone="amber">Moving average</Badge>
              <Badge tone="violet">Regresi linear</Badge>
            </div>
          }
        />
        <div className="mt-4 h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#e8ddc9" />
              <XAxis
                dataKey="name"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 10, fill: "#64748b" }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={56}
                tick={{ fontSize: 10, fill: "#64748b" }}
                tickFormatter={axisRupiah}
              />
              <Tooltip content={<ChartTooltip />} />
              <Legend
                iconType="circle"
                iconSize={7}
                wrapperStyle={{ fontSize: 11, color: "#475569" }}
              />
              <Bar
                dataKey="Aktual"
                fill="#5b7f96"
                radius={[3, 3, 0, 0]}
                maxBarSize={38}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="Moving Average"
                stroke="#c15a2b"
                strokeWidth={2.5}
                dot={{ r: 3 }}
                connectNulls
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="Regresi Linear"
                stroke="#7b2434"
                strokeWidth={2.5}
                dot={{ r: 3 }}
                connectNulls
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <Card className="p-4 sm:p-5">
          <SectionHeader
            icon={Activity}
            title="Rincian angka per bulan"
            desc="Pengeluaran aktual bulan yang sudah tercatat dan estimasi pada bulan target."
          />
          <div className="scroll-thin mt-4 overflow-x-auto rounded border border-ink-900/10">
            <table className="w-full min-w-[560px] text-left text-[12.5px]">
              <thead className="bg-bone-100 text-[10px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">Bulan</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Aktual</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Moving Average</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Regresi Linear</th>
                </tr>
              </thead>
              <tbody>
                {tableMonths.map((row) => {
                  const isTarget = row.month === bundle.targetMonth;
                  return (
                    <tr
                      key={row.month}
                      className={cn(
                        "border-t border-ink-900/10",
                        isTarget && "bg-burnt-500/10",
                      )}
                    >
                      <td className="px-3 py-2.5 font-medium text-ink-900">
                        {monthShort(row.month)}
                        {isTarget && (
                          <span className="ml-2 text-[10px] font-normal text-burnt-700">
                            target
                          </span>
                        )}
                      </td>
                      <td className="num px-3 py-2.5 text-right">
                        {row.actual === undefined ? "—" : rupiah(row.actual)}
                      </td>
                      <td className="num px-3 py-2.5 text-right text-slate-600">
                        {isTarget && bundle.ma ? rupiah(bundle.ma.expense) : "—"}
                      </td>
                      <td className="num px-3 py-2.5 text-right text-slate-600">
                        {isTarget && bundle.lr ? rupiah(bundle.lr.expense) : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="p-4 sm:p-5">
          <SectionHeader
            icon={Info}
            title="Cara kerja kedua metode"
            desc="Transparan dan bisa dihitung ulang dari data bulanan."
          />
          <div className="mt-4 space-y-3 text-[11.5px] leading-relaxed text-slate-600">
            <div className="rounded border border-ink-900/10 bg-bone-100/50 p-3">
              <p className="flex items-center gap-1.5 font-semibold text-ink-900">
                <Activity className="h-3.5 w-3.5 text-burnt-600" />
                Moving average
              </p>
              <p className="mt-1">
                Rata-rata pengeluaran {MIN_MONTHS_FOR_MA}–3 bulan terakhir. Cocok untuk data
                yang stabil, tetapi lambat mengikuti perubahan tren.
              </p>
            </div>
            <div className="rounded border border-ink-900/10 bg-bone-100/50 p-3">
              <p className="flex items-center gap-1.5 font-semibold text-ink-900">
                <LineChartIcon className="h-3.5 w-3.5 text-burgundy-700" />
                Regresi linear
              </p>
              <p className="mt-1">
                Garis tren kuadrat terkecil dari seluruh bulan latih, diteruskan satu bulan
                ke depan. Membutuhkan minimal {MIN_MONTHS_FOR_LR} bulan dan menangkap arah
                naik/turun.
              </p>
            </div>
            <div className="rounded border border-ink-900/10 bg-bone-100/50 p-3">
              <p className="flex items-center gap-1.5 font-semibold text-ink-900">
                <TrendingUp className="h-3.5 w-3.5 text-olive-600" />
                Cara membaca hasil
              </p>
              <p className="mt-1">
                Kedua angka adalah estimasi, bukan transaksi. Hasil belum dinilai mana
                yang lebih akurat karena bulan target belum selesai dan belum punya
                data aktual.
              </p>
            </div>
            <div className="rounded border border-ink-900/10 bg-bone-100/50 p-3">
              <p className="flex items-center gap-1.5 font-semibold text-ink-900">
                <TrendingDown className="h-3.5 w-3.5 text-navy-600" />
                Batasan
              </p>
              <p className="mt-1">
                Data bulanan yang sedikit membuat hasil sensitif terhadap outlier. Model tidak
                mengetahui musim, tagihan sekali waktu, atau perubahan kebiasaan.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
