import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  Coins,
  PiggyBank,
  Plus,
  Target,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { useStore } from "../lib/store";
import type { Target as TargetType } from "../types";
import { averageMonthlyNet, savingsSummary, totalSaldo } from "../lib/calc";
import { goalForecast } from "../lib/goal";
import { dateLabel, monthLabel, percent, rupiah } from "../lib/format";
import {
  Badge,
  Btn,
  Card,
  EmptyState,
  Field,
  InfoNote,
  Input,
  Modal,
  Progress,
  SectionHeader,
  StatCard,
  Textarea,
} from "../components/ui";

function allocatedOf(target: TargetType): number {
  return target.alokasi.reduce((a, x) => a + x.nominal, 0);
}

export function Savings() {
  const { state, month, addTarget, removeTarget, addAlokasi, removeAlokasi } = useStore();
  const [showTarget, setShowTarget] = useState(false);
  const [targetForm, setTargetForm] = useState({ nama: "", target: "", deadline: "" });
  const [targetError, setTargetError] = useState("");

  const [allocTarget, setAllocTarget] = useState<TargetType | null>(null);
  const [allocMode, setAllocMode] = useState<"tambah" | "kurangi">("tambah");
  const [allocForm, setAllocForm] = useState({ nominal: "", catatan: "" });
  const [allocError, setAllocError] = useState("");

  const asOf = useMemo(() => {
    if (!month) return "";
    const [y, m] = month.split("-").map(Number);
    const last = new Date(y, m, 0).getDate();
    return `${month}-${String(last).padStart(2, "0")}`;
  }, [month]);

  const summary = useMemo(() => savingsSummary(state, asOf), [state, asOf]);
  const avgNet = useMemo(() => averageMonthlyNet(state.trx), [state.trx]);
  const saldo = useMemo(() => totalSaldo(state, asOf), [state, asOf]);

  const submitTarget = () => {
    const amount = Number(targetForm.target.replace(/[^\d]/g, ""));
    if (!targetForm.nama.trim()) {
      setTargetError("Nama target wajib diisi.");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setTargetError("Nominal target harus lebih dari 0.");
      return;
    }
    if (!targetForm.deadline) {
      setTargetError("Tanggal target wajib diisi.");
      return;
    }
    addTarget({
      nama: targetForm.nama.trim(),
      target: amount,
      deadline: targetForm.deadline,
    });
    setTargetForm({ nama: "", target: "", deadline: "" });
    setTargetError("");
    setShowTarget(false);
  };

  const openAlokasi = (target: TargetType, mode: "tambah" | "kurangi") => {
    setAllocTarget(target);
    setAllocMode(mode);
    setAllocForm({ nominal: "", catatan: "" });
    setAllocError("");
  };

  const submitAlokasi = () => {
    if (!allocTarget) return;
    const amount = Number(allocForm.nominal.replace(/[^\d]/g, ""));
    if (!Number.isFinite(amount) || amount <= 0) {
      setAllocError("Nominal harus lebih dari 0.");
      return;
    }
    const current = allocatedOf(allocTarget);
    if (allocMode === "kurangi" && amount > current) {
      setAllocError(
        `Nominal pengurangan melebihi alokasi tersimpan (${rupiah(current)}).`,
      );
      return;
    }
    addAlokasi(allocTarget.id, {
      nominal: allocMode === "tambah" ? amount : -amount,
      catatan:
        allocForm.catatan.trim() ||
        (allocMode === "tambah" ? "Alokasi tabungan" : "Penarikan alokasi"),
    });
    setAllocTarget(null);
  };

  return (
    <div className="page-enter space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-violet-600">
            Target tabungan
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            Kelola target &amp; alokasi
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Per {month ? dateLabel(asOf) : "—"} · hanya alokasi nyata yang dihitung
          </p>
        </div>
        <Btn
          variant="primary"
          size="sm"
          onClick={() => {
            setTargetError("");
            setShowTarget(true);
          }}
        >
          <Plus className="h-3.5 w-3.5" />
          Tambah target
        </Btn>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Tabungan"
          value={rupiah(summary.totalAllocated)}
          sub={`${summary.goals} target · ${summary.activeGoals} sudah dialokasikan`}
          icon={PiggyBank}
          tone="violet"
        />
        <StatCard
          label="Total Target"
          value={summary.totalTarget > 0 ? rupiah(summary.totalTarget) : "—"}
          sub={
            summary.totalTarget > 0
              ? `Sisa ${rupiah(summary.remaining)}`
              : "Belum ada target dibuat"
          }
          icon={Target}
          tone="amber"
        />
        <StatCard
          label="Progress Target"
          value={summary.totalTarget > 0 ? percent(summary.progress) : "—"}
          sub={
            summary.totalTarget > 0
              ? `${rupiah(summary.totalAllocated)} dari ${rupiah(summary.totalTarget)}`
              : "Progress muncul setelah target dibuat"
          }
          icon={TrendingUp}
          tone="emerald"
          progress={summary.totalTarget > 0 ? summary.progress : 0}
        />
        <StatCard
          label="Rata-rata Surplus Bulanan"
          value={rupiah(avgNet)}
          sub={
            avgNet > 0
              ? "Dasar perkiraan waktu pencapaian"
              : "Defisit / nol · estimasi waktu belum bisa dihitung"
          }
          icon={Coins}
          tone={avgNet > 0 ? "teal" : "rose"}
        />
      </div>

      <InfoNote tone="violet" icon={PiggyBank} title="Tabungan bukan transfer">
        Alokasi tabungan adalah komitmen yang kamu catat manual. Transfer antar rekening sendiri
        (mis. Mandiri → GoPay) hanya memindahkan saldo, bukan tabungan, jadi tidak dihitung sebagai
        alokasi. Saldo total saat ini {rupiah(saldo)} (per {month ? monthLabel(month) : "—"}).
      </InfoNote>

      {state.targets.length === 0 ? (
        <Card>
          <EmptyState
            icon={Target}
            title="Belum ada target tabungan"
            desc="Buat target pertamamu (mis. dana darurat, laptop, atau liburan). Nominal dan tanggal tidak diisi otomatis agar tidak mengarang angka."
            action={
              <Btn
                variant="primary"
                onClick={() => {
                  setTargetError("");
                  setShowTarget(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Buat target
              </Btn>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {state.targets.map((target) => {
            const allocated = allocatedOf(target);
            const remaining = Math.max(0, target.target - allocated);
            const pct = target.target > 0 ? (allocated / target.target) * 100 : 0;
            const forecast = goalForecast(remaining, target.deadline, asOf, avgNet);
            const done = remaining <= 0;
            return (
              <Card key={target.id} className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-[15px] font-semibold tracking-tight text-slate-900">
                        {target.nama}
                      </h3>
                      <Badge tone={done ? "emerald" : "slate"}>
                        {done ? "Tercapai" : `${percent(pct)}`}
                      </Badge>
                    </div>
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                      <CalendarDays className="h-3 w-3" />
                      Target {dateLabel(target.deadline)}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      if (
                        window.confirm(
                          `Hapus target "${target.nama}" beserta ${target.alokasi.length} alokasinya?`,
                        )
                      )
                        removeTarget(target.id);
                    }}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-300 transition-colors hover:bg-rose-50 hover:text-rose-500"
                    aria-label="Hapus target"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-4">
                  <div className="flex items-end justify-between gap-2">
                    <p className="num text-xl font-semibold text-slate-900">
                      {rupiah(allocated)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      dari {rupiah(target.target)}
                    </p>
                  </div>
                  <Progress value={pct} tone={done ? "emerald" : "violet"} className="mt-2" />
                </div>

                <div className="mt-3 rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50/80 via-white to-white p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-violet-700">
                      Rencana pencapaian target
                    </p>
                    <Badge tone={forecast.gapTone}>{forecast.deadlineDuration}</Badge>
                  </div>

                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    <div className="rounded-xl bg-white/80 p-3 ring-1 ring-slate-100">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Kekurangan
                      </p>
                      <p className="num mt-1 text-lg font-semibold text-slate-900">
                        {rupiah(forecast.remaining)}
                      </p>
                      <p className="mt-0.5 text-[10px] text-slate-500">
                        dari {rupiah(target.target)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/80 p-3 ring-1 ring-slate-100">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Perlu disisihkan
                      </p>
                      <p className="num mt-1 text-lg font-semibold text-indigo-600">
                        {forecast.monthlyNeeded === null
                          ? "Lewat tenggat"
                          : rupiah(forecast.monthlyNeeded)}
                      </p>
                      <p className="mt-0.5 text-[10px] text-slate-500">
                        per bulan ·{" "}
                        {forecast.dailyNeeded === null ? "—" : `${rupiah(forecast.dailyNeeded)}/hari`}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/80 p-3 ring-1 ring-slate-100">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Harus hemat lagi
                      </p>
                      <p className="num mt-1 text-lg font-semibold text-rose-600">
                        {forecast.extraMonthly === null
                          ? "—"
                          : forecast.extraMonthly <= 0
                            ? "Cukup"
                            : rupiah(forecast.extraMonthly)}
                      </p>
                      <p className="mt-0.5 text-[10px] text-slate-500">
                        per bulan dari surplus {rupiah(avgNet)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex items-start gap-2 rounded-xl bg-slate-900 px-3 py-2.5 text-white">
                    <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold">{forecast.etaText}</p>
                      <p className="mt-0.5 text-[10px] text-slate-300">{forecast.gapText}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Btn size="sm" variant="primary" onClick={() => openAlokasi(target, "tambah")}>
                    <Plus className="h-3.5 w-3.5" />
                    Alokasikan
                  </Btn>
                  <Btn
                    size="sm"
                    variant="secondary"
                    onClick={() => openAlokasi(target, "kurangi")}
                    disabled={allocated <= 0}
                  >
                    Kurangi
                  </Btn>
                  <span className="ml-auto text-[11px] text-slate-400">
                    {target.alokasi.length} catatan alokasi
                  </span>
                </div>

                {target.alokasi.length > 0 && (
                  <div className="scroll-thin mt-3 max-h-32 space-y-1 overflow-y-auto border-t border-slate-100 pt-2">
                    {[...target.alokasi]
                      .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
                      .map((a) => (
                        <div
                          key={a.id}
                          className="flex items-center gap-2 rounded-lg px-1 py-1 text-[11px] hover:bg-slate-50"
                        >
                          <span className="num w-[74px] shrink-0 text-slate-400">
                            {dateLabel(a.tanggal)}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-slate-500">
                            {a.catatan ?? "Alokasi"}
                          </span>
                          <span
                            className={`num shrink-0 font-semibold ${
                              a.nominal >= 0 ? "text-emerald-600" : "text-rose-600"
                            }`}
                          >
                            {a.nominal >= 0 ? "+" : "−"}
                            {rupiah(Math.abs(a.nominal))}
                          </span>
                          <button
                            onClick={() => removeAlokasi(target.id, a.id)}
                            className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-slate-300 hover:bg-rose-50 hover:text-rose-500"
                            aria-label="Hapus alokasi"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Card className="p-4 sm:p-5">
        <SectionHeader
          icon={Coins}
          title="Cara perhitungan"
          desc="Agar angka target bisa dipertanggungjawabkan."
        />
        <div className="mt-3 grid gap-3 text-[11px] leading-relaxed text-slate-600 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              t: "Alokasi nyata",
              d: "Hanya nominal yang kamu catat sebagai alokasi yang dihitung. Tidak ada tabungan otomatis dari saldo.",
            },
            {
              t: "Kekurangan",
              d: "Target dikurangi total alokasi. Tidak pernah negatif; kelebihan alokasi ditampilkan sebagai tercapai.",
            },
            {
              t: "Perlu per bulan",
              d: "Kekurangan dibagi sisa hari menuju tenggat, lalu ditampilkan juga per harinya. Dihitung dari tanggal acuan yang dipilih.",
            },
            {
              t: "Harus hemat",
              d: "Kebutuhan per bulan dikurangi rata-rata surplus. Jika masih ada selisih, itulah tambahan pengeluaran yang harus ditekan.",
            },
          ].map((x) => (
            <div key={x.t} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
              <p className="font-semibold text-slate-800">{x.t}</p>
              <p className="mt-1 text-slate-500">{x.d}</p>
            </div>
          ))}
        </div>
      </Card>

      <Modal
        open={showTarget}
        onClose={() => setShowTarget(false)}
        title="Tambah target tabungan"
        desc="Isi nominal dan tenggat sesuai rencanamu. Tidak ada angka default."
        footer={
          <>
            <Btn variant="secondary" onClick={() => setShowTarget(false)}>
              Batal
            </Btn>
            <Btn variant="primary" onClick={submitTarget}>
              <Plus className="h-4 w-4" />
              Simpan target
            </Btn>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Nama target">
            <Input
              value={targetForm.nama}
              onChange={(e) => setTargetForm({ ...targetForm, nama: e.target.value })}
              placeholder="Dana darurat"
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nominal target (Rupiah)">
              <Input
                value={targetForm.target}
                onChange={(e) => setTargetForm({ ...targetForm, target: e.target.value })}
                inputMode="numeric"
                placeholder="1000000"
              />
            </Field>
            <Field label="Tanggal target">
              <Input
                type="date"
                value={targetForm.deadline}
                onChange={(e) => setTargetForm({ ...targetForm, deadline: e.target.value })}
              />
            </Field>
          </div>
          {targetError && (
            <InfoNote tone="rose" icon={AlertTriangle}>
              {targetError}
            </InfoNote>
          )}
          <InfoNote tone="slate">
            Target bukan transaksi. Membuat target tidak mengubah saldo maupun pemasukan/pengeluaran.
          </InfoNote>
        </div>
      </Modal>

      <Modal
        open={allocTarget !== null}
        onClose={() => setAllocTarget(null)}
        title={allocMode === "tambah" ? "Alokasikan dana" : "Kurangi alokasi"}
        desc={
          allocTarget
            ? `${allocTarget.nama} · tersimpan ${rupiah(allocatedOf(allocTarget))}`
            : undefined
        }
        footer={
          <>
            <Btn variant="secondary" onClick={() => setAllocTarget(null)}>
              Batal
            </Btn>
            <Btn variant={allocMode === "tambah" ? "primary" : "danger"} onClick={submitAlokasi}>
              {allocMode === "tambah" ? "Tambah alokasi" : "Kurangi alokasi"}
            </Btn>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Nominal (Rupiah)">
            <Input
              value={allocForm.nominal}
              onChange={(e) => setAllocForm({ ...allocForm, nominal: e.target.value })}
              inputMode="numeric"
              placeholder="100000"
            />
          </Field>
          <Field label="Catatan (opsional)">
            <Textarea
              value={allocForm.catatan}
              onChange={(e) => setAllocForm({ ...allocForm, catatan: e.target.value })}
              placeholder="Sisihkan dari surplus Oktober"
              className="min-h-16"
            />
          </Field>
          {allocError && (
            <InfoNote tone="rose" icon={AlertTriangle}>
              {allocError}
            </InfoNote>
          )}
          <InfoNote tone="slate">
            Alokasi dicatat dengan tanggal hari ini dan bisa dihapus jika salah input. Ini bukan
            transaksi rekening, jadi tidak mengubah saldo bank.
          </InfoNote>
        </div>
      </Modal>
    </div>
  );
}
