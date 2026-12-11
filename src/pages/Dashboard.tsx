import { useMemo } from "react";
import {
  Activity,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  ChevronRight,
  Landmark,
  PiggyBank,
  Scale,
  Smartphone,
  Target,
  Wallet,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useStore } from "../lib/store";
import {
  bulanAsliPertama,
  categoryTotals,
  cumulativeSeries,
  dailySeries,
  endOfMonth,
  needsWantsTotals,
  saldoPerAkun,
  savingsSummary,
  summarizeMonth,
  totalSaldoBefore,
} from "../lib/calc";
import {
  axisRupiah,
  compact,
  dateLabel,
  dayName,
  monthLabel,
  percent,
  rupiah,
  rupiahSigned,
} from "../lib/format";
import {
  Badge,
  Btn,
  Card,
  InfoNote,
  SectionHeader,
  StatCard,
  cn,
} from "../components/ui";
import { CategoryLegend, ChartTooltip, DonutChart } from "../components/charts";
import { TransactionTable } from "../components/TransactionTable";
import type { PageId } from "../components/Layout";

function ChartLegend({
  items,
}: {
  items: { name: string; color: string }[];
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {items.map((item) => (
        <span key={item.name} className="flex items-center gap-1.5 text-[11px] text-slate-500">
          <span className="h-2 w-2 rounded-full" style={{ background: item.color }} />
          {item.name}
        </span>
      ))}
    </div>
  );
}

export function Dashboard({
  onNavigate,
}: {
  onNavigate: (page: PageId, query?: string) => void;
}) {
  const { state, month, months, setNeedWant } = useStore();
  const activeMonth = month || months[0] || "";

  const summary = useMemo(
    () => summarizeMonth(state.trx, activeMonth),
    [state.trx, activeMonth],
  );
  // Jembatan rekonsiliasi hanya tampil untuk bulan yang sudah punya saldo awal
  // tercatat, agar saldo awal + mutasi selalu sama dengan saldo akhir.
  const awalData = useMemo(() => bulanAsliPertama(state.trx), [state.trx]);
  const showBridge = Boolean(awalData) && Boolean(activeMonth) && activeMonth >= awalData;
  const asOf = activeMonth ? endOfMonth(activeMonth) : "";
  const saldo = useMemo(() => saldoPerAkun(state, asOf), [state, asOf]);
  const totalSaldo = saldo.mandiri + saldo.gopay + saldo.seabank;
  const saldoAwalBulan = useMemo(
    () => totalSaldoBefore(state, activeMonth),
    [state, activeMonth],
  );
  const transferNet = summary.transferIn - summary.transferOut;
  const titipanNet = summary.titipanIn - summary.titipanOut;
  const adjNet = summary.adjIn - summary.adjOut;
  const bridgeClosing = saldoAwalBulan + summary.income - summary.expense + transferNet + titipanNet + adjNet;
  const savings = useMemo(() => savingsSummary(state, asOf), [state, asOf]);

  const incomeCats = useMemo(
    () => categoryTotals(summary.rows, "Pemasukan"),
    [summary.rows],
  );
  const expenseCats = useMemo(
    () => categoryTotals(summary.rows, "Pengeluaran"),
    [summary.rows],
  );
  const nw = useMemo(
    () => needsWantsTotals(summary.rows, state.needWant),
    [summary.rows, state.needWant],
  );
  const daily = useMemo(
    () => dailySeries(summary.rows, activeMonth),
    [summary.rows, activeMonth],
  );
  const cumulative = useMemo(() => cumulativeSeries(daily), [daily]);
  const activeDays = daily.filter((d) => d.count > 0);

  if (!activeMonth) {
    return (
      <Card className="p-10 text-center">
        <p className="text-sm font-semibold text-slate-800">Belum ada data</p>
        <p className="mt-1 text-xs text-slate-500">
          Impor transaksi bulan pertama di halaman Transaksi.
        </p>
        <Btn className="mt-4" variant="primary" onClick={() => onNavigate("transaksi")}>
          Buka Transaksi
        </Btn>
      </Card>
    );
  }

  return (
    <div className="page-enter space-y-4">
      {/* Ringkasan bulan */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-600">
            Ringkasan bulan
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-[28px]">
            {monthLabel(activeMonth)}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {summary.count} transaksi operasional · saldo per {dateLabel(asOf)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={summary.net >= 0 ? "emerald" : "rose"}>
            {summary.net >= 0 ? "Surplus" : "Defisit"} {rupiah(Math.abs(summary.net))}
          </Badge>
          <Badge tone="slate">Rasio {percent(summary.ratio)}</Badge>
          <Btn size="sm" variant="secondary" onClick={() => onNavigate("transaksi")}>
            Import / kelola
            <ChevronRight className="h-3.5 w-3.5" />
          </Btn>
        </div>
      </div>

      {/* KPI */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Pemasukan"
          value={rupiah(summary.income)}
          sub={`${summary.rows.filter((t) => t.arus === "Pemasukan").length} transaksi masuk`}
          icon={ArrowDownLeft}
          tone="emerald"
        />
        <StatCard
          label="Total Pengeluaran"
          value={rupiah(summary.expense)}
          sub={`${percent(summary.ratio)} dari pemasukan`}
          icon={ArrowUpRight}
          tone="rose"
        />
        <StatCard
          label="Saldo GoPay"
          value={rupiah(saldo.gopay)}
          sub="Dihitung dari mutasi tercatat"
          icon={Smartphone}
          tone="sky"
        />
        <StatCard
          label="Saldo Bank Mandiri"
          value={rupiah(saldo.mandiri)}
          sub="Mengikuti rekening koran"
          icon={Landmark}
          tone="indigo"
        />
        <StatCard
          label="Saldo SeaBank"
          value={rupiah(saldo.seabank)}
          sub="Saldo acuan terkonfirmasi"
          icon={Landmark}
          tone="teal"
        />
        <StatCard
          label="Total Saldo"
          value={rupiah(totalSaldo)}
          sub={`${state.akun.length} akun · per ${dateLabel(asOf)}`}
          icon={Wallet}
          highlight
        />
        <StatCard
          label="Total Tabungan"
          value={rupiah(savings.totalAllocated)}
          sub={`${savings.goals} target · alokasi nyata`}
          icon={PiggyBank}
          tone="violet"
          footer={
            <button
              onClick={() => onNavigate("tabungan")}
              className="text-[11px] font-semibold text-violet-600 hover:text-violet-700"
            >
              Kelola target →
            </button>
          }
        />
        <StatCard
          label="Progress Target Tabungan"
          value={
            savings.totalTarget > 0
              ? `${savings.progress.toLocaleString("id-ID", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}%`
              : "—"
          }
          sub={
            savings.totalTarget > 0
              ? `${rupiah(savings.totalAllocated)} dari ${rupiah(savings.totalTarget)}`
              : "Belum ada target tabungan"
          }
          icon={Target}
          tone="amber"
          progress={savings.totalTarget > 0 ? savings.progress : 0}
          progressTone="amber"
        />
      </div>

      {/* Jembatan rekonsiliasi saldo */}
      {showBridge && (
      <Card className="p-4 sm:p-5">
        <SectionHeader
          icon={Scale}
          title="Jembatan saldo bulan ini"
          desc={`Saldo awal ${monthLabel(activeMonth)} + seluruh mutasi = saldo akhir ${dateLabel(asOf)}.`}
          action={
            <Badge tone={Math.abs(bridgeClosing - totalSaldo) < 1 ? "emerald" : "rose"}>
              {Math.abs(bridgeClosing - totalSaldo) < 1 ? "Cocok" : "Selisih"}
            </Badge>
          }
        />
        <div className="mt-4 grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="space-y-1.5 text-[12px]">
            {[
              ["Saldo awal bulan", saldoAwalBulan, "text-slate-700"],
              ["+ Pemasukan", summary.income, "text-emerald-600"],
              ["− Pengeluaran", -summary.expense, "text-rose-600"],
              ["+ Transfer internal (masuk − keluar)", transferNet, "text-slate-700"],
              ["+ Dana titipan (masuk − keluar)", titipanNet, "text-amber-700"],
              ...(adjNet !== 0
                ? [["+ Penyesuaian (masuk − keluar)", adjNet, "text-violet-700"]] as const
                : []),
            ].map(([label, value, tone]) => (
              <div
                key={String(label)}
                className="flex items-center justify-between gap-3 border-b border-slate-100 pb-1.5"
              >
                <span className="text-slate-600">{String(label)}</span>
                <span className={cn("num font-medium", tone as string)}>
                  {Number(value) < 0 ? "−" : "+"}
                  {rupiah(Math.abs(Number(value)))}
                </span>
              </div>
            ))}
            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="font-semibold text-slate-800">= Saldo akhir (hitung)</span>
              <span className="num font-semibold text-slate-900">{rupiah(bridgeClosing)}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-600">Saldo akhir (aplikasi)</span>
              <span className="num font-semibold text-slate-900">{rupiah(totalSaldo)}</span>
            </div>
          </div>
          <div className="space-y-2">
            <InfoNote tone={transferNet === 0 ? "slate" : "amber"} icon={Scale}>
              {transferNet === 0 ? (
                "Transfer internal seimbang, sehingga tidak menggeser saldo total."
              ) : (
                <>
                  Transfer internal bersih{" "}
                  <strong>{transferNet > 0 ? "+" : "−"}{rupiah(Math.abs(transferNet))}</strong>{" "}
                  berasal dari transfer masuk yang belum punya catatan keluar di data. Nilai ini
                  menjelaskan kenaikan saldo tanpa menambah pemasukan.
                </>
              )}
            </InfoNote>
          </div>
        </div>
      </Card>
      )}

      {/* Kartu harian */}
      <Card className="p-4 sm:p-5">
        <SectionHeader
          icon={Activity}
          title="Arus kas harian"
          desc="Kartu per hari berisi selisih pemasukan dan pengeluaran operasional."
          action={<Badge tone="slate">{activeDays.length} hari aktif</Badge>}
        />
        <div className="scroll-thin mt-4 flex gap-2.5 overflow-x-auto pb-2">
          {activeDays.length === 0 && (
            <p className="py-6 text-xs text-slate-400">
              Belum ada transaksi operasional pada bulan ini.
            </p>
          )}
          {activeDays.map((d) => (
            <button
              key={d.iso}
              onClick={() => onNavigate("transaksi", `tanggal=${d.iso}`)}
              className={cn(
                "card-hover group w-[144px] shrink-0 rounded-xl border p-3 text-left",
                d.status === "Surplus"
                  ? "border-emerald-100 bg-emerald-50/40"
                  : d.status === "Defisit"
                    ? "border-rose-100 bg-rose-50/40"
                    : "border-slate-200 bg-white",
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {d.day} · {dayName(d.iso).slice(0, 3)}
                </span>
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    d.status === "Surplus"
                      ? "bg-emerald-500"
                      : d.status === "Defisit"
                        ? "bg-rose-500"
                        : "bg-slate-300",
                  )}
                />
              </div>
              <p
                className={cn(
                  "num mt-1.5 text-[15px] font-semibold",
                  d.net > 0
                    ? "text-emerald-700"
                    : d.net < 0
                      ? "text-rose-700"
                      : "text-slate-500",
                )}
              >
                {d.net === 0 ? "Rp0" : rupiahSigned(d.net)}
              </p>
              <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
                <span>↓ {compact(d.masuk)}</span>
                <span>↑ {compact(d.keluar)}</span>
              </div>
              <span
                className={cn(
                  "mt-2 inline-block rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide",
                  d.status === "Surplus"
                    ? "bg-emerald-100 text-emerald-700"
                    : d.status === "Defisit"
                      ? "bg-rose-100 text-rose-700"
                      : "bg-slate-100 text-slate-500",
                )}
              >
                {d.status}
              </span>
            </button>
          ))}
        </div>
        <p className="mt-1 text-[10px] text-slate-400">
          Transfer internal dan dana titipan tidak dihitung sebagai pemasukan/pengeluaran.
        </p>
      </Card>

      {/* Donut */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4 sm:p-5">
          <SectionHeader
            icon={ArrowDownLeft}
            title="Pemasukan per kategori"
            desc={`${incomeCats.length} kategori penerimaan`}
          />
          <div className="mt-2 grid items-center gap-2 sm:grid-cols-[190px_1fr]">
            <DonutChart data={incomeCats} total={summary.income} />
            <CategoryLegend items={incomeCats} />
          </div>
        </Card>
        <Card className="p-4 sm:p-5">
          <SectionHeader
            icon={ArrowUpRight}
            title="Pengeluaran per kategori"
            desc={`${expenseCats.length} kategori pengeluaran`}
          />
          <div className="mt-2 grid items-center gap-2 sm:grid-cols-[190px_1fr]">
            <DonutChart data={expenseCats} total={summary.expense} />
            <CategoryLegend items={expenseCats} />
          </div>
        </Card>
      </div>

      {/* Needs vs Wants */}
      <Card className="p-4 sm:p-5">
        <SectionHeader
          icon={Scale}
          title="Kebutuhan vs Keinginan"
          desc="Klasifikasi per kategori. Perubahan langsung dipakai model optimasi."
          action={<Badge tone="slate">Bisa diubah</Badge>}
        />
        <div className="mt-4 grid gap-5 lg:grid-cols-[0.95fr_1.15fr]">
          <div>
            <div className="flex h-3 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full bg-emerald-500"
                style={{
                  width: `${nw.total > 0 ? (nw.kebutuhan / nw.total) * 100 : 0}%`,
                }}
              />
              <div
                className="h-full bg-amber-400"
                style={{
                  width: `${nw.total > 0 ? (nw.keinginan / nw.total) * 100 : 0}%`,
                }}
              />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                  Kebutuhan
                </p>
                <p className="num mt-1 text-lg font-semibold text-slate-900">
                  {rupiah(nw.kebutuhan)}
                </p>
                <p className="text-[11px] text-slate-500">
                  {percent(nw.total > 0 ? (nw.kebutuhan / nw.total) * 100 : 0)} dari pengeluaran
                </p>
              </div>
              <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-700">
                  Keinginan
                </p>
                <p className="num mt-1 text-lg font-semibold text-slate-900">
                  {rupiah(nw.keinginan)}
                </p>
                <p className="text-[11px] text-slate-500">
                  {percent(nw.total > 0 ? (nw.keinginan / nw.total) * 100 : 0)} dari pengeluaran
                </p>
              </div>
            </div>
            <div className="mt-3">
              <InfoNote tone="slate">
                Kebutuhan pokok tidak dipotong oleh model optimasi. Yang bisa ditekan hanya
                kategori yang kamu tandai <strong>Keinginan</strong>.
              </InfoNote>
            </div>
          </div>

          <div className="space-y-0.5">
            {nw.byCat.map((c) => {
              const type = state.needWant[c.name] ?? "Kebutuhan";
              return (
                <div
                  key={c.name}
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-slate-50"
                >
                  <span
                    className={cn(
                      "h-2 w-2 shrink-0 rounded-full",
                      type === "Kebutuhan" ? "bg-emerald-500" : "bg-amber-400",
                    )}
                  />
                  <span className="min-w-0 flex-1 truncate text-xs text-slate-600">
                    {c.name}
                  </span>
                  <span className="num hidden text-[11px] text-slate-400 sm:block">
                    {rupiah(c.value)}
                  </span>
                  <div className="flex shrink-0 rounded-lg bg-slate-100 p-0.5">
                    {(["Kebutuhan", "Keinginan"] as const).map((opt) => (
                      <button
                        key={opt}
                        onClick={() => setNeedWant(c.name, opt)}
                        className={cn(
                          "rounded-md px-2 py-1 text-[10px] font-semibold transition-colors",
                          type === opt
                            ? opt === "Kebutuhan"
                              ? "bg-white text-emerald-700 shadow-sm"
                              : "bg-white text-amber-700 shadow-sm"
                            : "text-slate-400 hover:text-slate-600",
                        )}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Bar harian */}
      <Card className="p-4 sm:p-5">
        <SectionHeader
          icon={Activity}
          title="Pemasukan vs pengeluaran harian"
          desc="Tanggal berurutan 1–31, sumbu dalam Rupiah."
          action={
            <ChartLegend
              items={[
                { name: "Pemasukan", color: "#c15a2b" },
                { name: "Pengeluaran", color: "#7b2434" },
              ]}
            />
          }
        />
        <div className="mt-4 h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={daily} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barGap={1}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#eef2f7" />
              <XAxis
                dataKey="day"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 10, fill: "#94a3b8" }}
                interval={1}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={52}
                tick={{ fontSize: 10, fill: "#94a3b8" }}
                tickFormatter={axisRupiah}
              />
              <Tooltip
                cursor={{ fill: "rgba(148,163,184,0.08)" }}
                content={<ChartTooltip labelPrefix="Tanggal" total />}
              />
              <Bar dataKey="masuk" name="Pemasukan" fill="#c15a2b" radius={[3, 3, 0, 0]} maxBarSize={10} isAnimationActive={false} />
              <Bar dataKey="keluar" name="Pengeluaran" fill="#7b2434" radius={[3, 3, 0, 0]} maxBarSize={10} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Kumulatif */}
      <Card className="p-4 sm:p-5">
        <SectionHeader
          icon={Activity}
          title="Kumulatif arus kas"
          desc="Pemasukan, pengeluaran, dan selisih berjalan sepanjang bulan."
          action={
            <ChartLegend
              items={[
                { name: "Pemasukan", color: "#a84820" },
                { name: "Pengeluaran", color: "#e11d48" },
                { name: "Selisih", color: "#4f46e5" },
              ]}
            />
          }
        />
        <div className="mt-4 h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={cumulative} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="gIncome" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#c15a2b" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="#c15a2b" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gExpense" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7b2434" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="#7b2434" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#eef2f7" />
              <XAxis
                dataKey="day"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 10, fill: "#94a3b8" }}
                interval={1}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={52}
                tick={{ fontSize: 10, fill: "#94a3b8" }}
                tickFormatter={axisRupiah}
              />
              <Tooltip content={<ChartTooltip labelPrefix="Tanggal" total />} />
              <Area
                type="monotone"
                dataKey="cumMasuk"
                name="Pemasukan kumulatif"
                stroke="#a84820"
                strokeWidth={2}
                fill="url(#gIncome)"
                dot={false}
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="cumKeluar"
                name="Pengeluaran kumulatif"
                stroke="#e11d48"
                strokeWidth={2}
                fill="url(#gExpense)"
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="cumNet"
                name="Selisih kumulatif"
                stroke="#4f46e5"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Tabel transaksi */}
      <Card className="p-4 sm:p-5">
        <SectionHeader
          icon={ArrowLeftRight}
          title="Transaksi"
          desc={`${summary.rows.length} baris pada ${monthLabel(activeMonth)} · cari, filter, dan urutkan.`}
          action={
            <Btn size="sm" variant="secondary" onClick={() => onNavigate("transaksi")}>
              Kelola
              <ChevronRight className="h-3.5 w-3.5" />
            </Btn>
          }
        />
        <div className="mt-4">
          <TransactionTable rows={summary.rows} compact />
        </div>
      </Card>
    </div>
  );
}
