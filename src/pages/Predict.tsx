import { useMemo } from "react";
import {
  Activity,
  AlertTriangle,
  Award,
  CheckCircle2,
  Info,
  LineChart as LineChartIcon,
  Target,
  TrendingDown,
  TrendingUp,
  Wallet,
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
import {
  Badge,
  Card,
  InfoNote,
  SectionHeader,
  StatCard,
  cn,
} from "../components/ui";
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
  winner,
  actualAvailable,
}: {
  result: PredictionResult | null;
  model: "ma" | "lr";
  winner: boolean;
  actualAvailable: boolean;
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
    <Card
      className={cn(
        "p-4 sm:p-5",
        winner && actualAvailable && "border-ink-900 bg-ink-900 text-bone-50",
      )}
    >
      <SectionHeader
        icon={Icon}
        title={result.label}
        desc={result.method}
        action={
          winner && actualAvailable ? (
            <Badge tone="emerald">
              <Award className="h-3 w-3" /> Paling akurat
            </Badge>
          ) : (
            <Badge tone={result.model === "ma" ? "sky" : "violet"}>
              {result.model === "ma" ? "MA" : "OLS"}
            </Badge>
          )
        }
      />

      <div className="mt-4">
        <p
          className={cn(
            "text-[10px] font-semibold uppercase tracking-[0.12em]",
            winner && actualAvailable ? "text-slate-400" : "text-slate-500",
          )}
        >
          Prediksi pengeluaran {monthLabel(result.targetMonth)}
        </p>
        <p
          className={cn(
            "num font-editorial mt-1 text-3xl font-bold",
            winner && actualAvailable ? "text-bone-50" : "text-ink-900",
          )}
        >
          {rupiah(result.expense)}
        </p>
        <p
          className={cn(
            "mt-1 text-[11px]",
            winner && actualAvailable ? "text-slate-400" : "text-slate-500",
          )}
        >
          {result.direction} {rupiah(Math.abs(result.deltaExpense))} (
          {percent(result.percentExpense, 2)}) dibanding bulan terakhir data.
        </p>
      </div>

      <div
        className={cn(
          "mt-4 grid grid-cols-3 gap-2 border-t pt-3 text-[11px]",
          winner && actualAvailable ? "border-bone-100/15" : "border-ink-900/10",
        )}
      >
        <div>
          <p className={winner && actualAvailable ? "text-slate-400" : "text-slate-500"}>
            Pemasukan
          </p>
          <p className="num mt-0.5 font-semibold">{rupiah(result.income)}</p>
        </div>
        <div>
          <p className={winner && actualAvailable ? "text-slate-400" : "text-slate-500"}>
            Sisa
          </p>
          <p
            className={cn(
              "num mt-0.5 font-semibold",
              result.net >= 0 ? "text-olive-600" : "text-burgundy-700",
              winner && actualAvailable && result.net >= 0 && "text-mustard-300",
              winner && actualAvailable && result.net < 0 && "text-burgundy-500",
            )}
          >
            {rupiah(result.net)}
          </p>
        </div>
        <div>
          <p className={winner && actualAvailable ? "text-slate-400" : "text-slate-500"}>
            Dasar
          </p>
          <p className="num mt-0.5 font-semibold">{result.monthsUsed} bulan</p>
        </div>
      </div>

      <p
        className={cn(
          "mt-3 text-[10px] leading-relaxed",
          winner && actualAvailable ? "text-slate-400" : "text-slate-400",
        )}
      >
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
  const actualLabel = bundle.actual ? monthLabel(bundle.actual.month) : targetLabel;

  const chartData = useMemo<ChartRow[]>(() => {
    const rows: ChartRow[] = series.map((s) => ({
      name: monthShort(s.month),
      Aktual: s.expense,
    }));
    const targetName = bundle.targetMonth ? monthShort(bundle.targetMonth) : "";
    if (!bundle.targetMonth) return rows;

    if (bundle.actual) {
      const row = rows.find((item) => item.name === targetName);
      if (row) {
        row["Moving Average"] = bundle.ma?.expense;
        row["Regresi Linear"] = bundle.lr?.expense;
      }
      return rows;
    }

    rows.push({
      name: targetName,
      "Moving Average": bundle.ma?.expense,
      "Regresi Linear": bundle.lr?.expense,
    });
    return rows;
  }, [series, bundle]);

  const tableMonths = useMemo(() => {
    const rows = series.map((s) => ({ month: s.month, actual: s.expense as number | undefined }));
    if (bundle.targetMonth && !bundle.actual) {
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
            Dua metode dihitung dari data yang sama, lalu dibandingkan dengan aktual{" "}
            {actualLabel}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="slate">{range}</Badge>
          <Badge tone={bundle.actual ? "emerald" : "amber"}>
            {bundle.actual ? `Aktual ${monthShort(bundle.actual.month)} tersedia` : "Menunggu aktual"}
          </Badge>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Bulan target"
          value={targetLabel}
          sub="Bulan yang dibandingkan"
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
          label={bundle.actual ? "Aktual pengeluaran" : "Status aktual"}
          value={bundle.actual ? rupiah(bundle.actual.expense) : "Belum ada"}
          sub={
            bundle.actual
              ? `Data ${monthLabel(bundle.actual.month)}`
              : `Impor transaksi ${targetLabel} untuk menguji akurasi`
          }
          icon={Wallet}
          tone={bundle.actual ? "emerald" : "amber"}
          highlight={Boolean(bundle.actual)}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <PredictionCard
          result={bundle.ma}
          model="ma"
          winner={bundle.winner === "ma"}
          actualAvailable={Boolean(bundle.actual)}
        />
        <PredictionCard
          result={bundle.lr}
          model="lr"
          winner={bundle.winner === "lr"}
          actualAvailable={Boolean(bundle.actual)}
        />
      </div>

      <Card className="p-4 sm:p-5">
        <SectionHeader
          icon={LineChartIcon}
          title="Grafik aktual dan hasil prediksi"
          desc={`Pengeluaran aktual per bulan, ditambah hasil dua model untuk ${targetLabel}.`}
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

      <Card className="p-4 sm:p-5">
        <SectionHeader
          icon={Award}
          title={`Uji akurasi terhadap aktual ${actualLabel}`}
          desc="Perbandingan langsung prediksi kedua metode dengan pengeluaran aktual pada bulan target."
          action={
            bundle.actual ? (
              <Badge tone="emerald">
                <CheckCircle2 className="h-3 w-3" /> Bisa dibandingkan
              </Badge>
            ) : (
              <Badge tone="amber">Menunggu data</Badge>
            )
          }
        />

        {bundle.actual ? (
          <>
            <div className="scroll-thin mt-4 overflow-x-auto rounded border border-ink-900/10">
              <table className="w-full min-w-[620px] text-left text-[12.5px]">
                <thead className="bg-bone-100 text-[10px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">Metode</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Prediksi</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Aktual</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Selisih</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Error</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {bundle.accuracy.map((row) => (
                    <tr
                      key={row.model}
                      className={cn(
                        "border-t border-ink-900/10",
                        row.model === bundle.winner && "bg-olive-600/10",
                      )}
                    >
                      <td className="px-3 py-2.5 font-medium text-ink-900">{row.label}</td>
                      <td className="num px-3 py-2.5 text-right">{rupiah(row.predicted)}</td>
                      <td className="num px-3 py-2.5 text-right">{rupiah(row.actual)}</td>
                      <td className="num px-3 py-2.5 text-right">{rupiah(row.error)}</td>
                      <td className="num px-3 py-2.5 text-right">{percent(row.errorPct, 2)}</td>
                      <td className="px-3 py-2.5 text-right">
                        {row.model === bundle.winner ? (
                          <Badge tone="emerald">
                            <Award className="h-3 w-3" /> Lebih akurat
                          </Badge>
                        ) : (
                          <span className="text-[11px] text-slate-400">Pembanding</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-slate-400">
              Metode dengan selisih absolut terkecil dinyatakan lebih akurat. Error dihitung
              dari |prediksi − aktual| dan persentasenya terhadap aktual.
            </p>
          </>
        ) : (
          <div className="mt-4">
            <InfoNote tone="slate" icon={Info} title={`Aktual ${targetLabel} belum tersedia`}>
              Setelah transaksi {targetLabel} dicatat atau diimpor lewat menu Transaksi,
              halaman ini otomatis menghitung selisih kedua metode terhadap pengeluaran
              aktual dan menandai metode yang lebih akurat. Tidak perlu mengubah pengaturan.
            </InfoNote>
          </div>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <Card className="p-4 sm:p-5">
          <SectionHeader
            icon={Activity}
            title="Rincian angka per bulan"
            desc="Data aktual dan hasil model pada bulan target."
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
                Kedua angka adalah estimasi, bukan transaksi. Setelah aktual Desember
                tersedia, tabel uji akurasi menentukan metode mana yang lebih dekat.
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
