import { useMemo } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileText,
  Info,
  Landmark,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Trash2,
  Wallet,
} from "lucide-react";
import { useStore } from "../lib/store";
import type { AkunId } from "../types";
import { METODE_AKUN } from "../types";
import {
  bulanAsliPertama,
  bulanReferensi,
  duplicateKey,
  endOfMonth,
  findDuplicates,
  saldoAkun,
} from "../lib/calc";
import { dateLabel, monthLabel, rupiah } from "../lib/format";
import {
  Badge,
  Btn,
  Card,
  InfoNote,
  SectionHeader,
  StatCard,
  cn,
} from "../components/ui";

function sumArus(
  rows: { arus: string; tipe: string; nominal: number }[],
  arus: string,
  tipe?: "Masuk" | "Keluar",
): number {
  return rows.reduce(
    (acc, t) =>
      t.arus === arus && (!tipe || t.tipe === tipe) ? acc + t.nominal : acc,
    0,
  );
}

export function Audit() {
  const { state, month, removeTrx, resetData, exportJson } = useStore();

  const asOf = month ? endOfMonth(month) : "";
  const awalAsli = bulanAsliPertama(state.trx);
  const rows = useMemo(
    () =>
      state.trx.filter((t) => {
        if (asOf && t.tanggal > asOf) return false;
        if (t.sumber === "pendukung" && awalAsli && t.tanggal.slice(0, 7) < awalAsli) return false;
        return true;
      }),
    [state.trx, asOf, awalAsli],
  );

  const asOfLabel = asOf ? dateLabel(asOf) : "—";
  const referensiBulan = bulanReferensi(state.trx);
  const acuanAsOf = referensiBulan ? endOfMonth(referensiBulan) : "";
  const acuanLabel = acuanAsOf ? dateLabel(acuanAsOf) : "—";

  const perAkun = useMemo(() => {
    const ids: AkunId[] = ["mandiri", "gopay", "seabank"];
    return ids.map((id) => {
      const akun = state.akun.find((a) => a.id === id);
      const mutasi = rows.filter((t) => METODE_AKUN[t.metode] === id);
      const mutasiAcuan = mutasi.filter((t) => !acuanAsOf || t.tanggal <= acuanAsOf);
      const masuk = mutasiAcuan.filter((t) => t.tipe === "Masuk").reduce((a, t) => a + t.nominal, 0);
      const keluar = mutasiAcuan.filter((t) => t.tipe === "Keluar").reduce((a, t) => a + t.nominal, 0);
      const saldoAwal = akun?.saldoAwal ?? 0;
      const hitungAsOf = saldoAkun(state, id, asOf || "9999-12-31");
      const hitung = saldoAkun(state, id, acuanAsOf || asOf || "9999-12-31");
      const acuan = akun?.saldoAcuan;
      return {
        id,
        nama: akun?.nama ?? id,
        saldoAwal,
        masuk,
        keluar,
        hitung,
        hitungAsOf,
        acuan,
        selisih: acuan === undefined ? null : hitung - acuan,
        baris: mutasiAcuan.length,
      };
    });
  }, [state, rows, asOf, acuanAsOf]);

  const totals = useMemo(() => {
    const saldoAwal = perAkun.reduce((a, x) => a + x.saldoAwal, 0);
    const masuk = perAkun.reduce((a, x) => a + x.masuk, 0);
    const keluar = perAkun.reduce((a, x) => a + x.keluar, 0);
    const hitung = perAkun.reduce((a, x) => a + x.hitung, 0);
    const hitungAsOf = perAkun.reduce((a, x) => a + x.hitungAsOf, 0);
    const acuan = perAkun.reduce((a, x) => a + (x.acuan ?? x.hitung), 0);
    return { saldoAwal, masuk, keluar, hitung, hitungAsOf, acuan, delta: hitungAsOf - saldoAwal };
  }, [perAkun]);

  const identity = useMemo(() => {
    const income = sumArus(rows, "Pemasukan");
    const expense = sumArus(rows, "Pengeluaran");
    const transferIn = sumArus(rows, "Transfer Internal", "Masuk");
    const transferOut = sumArus(rows, "Transfer Internal", "Keluar");
    const titipanIn = sumArus(rows, "Dana Titipan", "Masuk");
    const titipanOut = sumArus(rows, "Dana Titipan", "Keluar");
    const adjIn = sumArus(rows, "Penyesuaian Rekonsiliasi", "Masuk");
    const adjOut = sumArus(rows, "Penyesuaian Rekonsiliasi", "Keluar");
    const computed =
      income - expense + (transferIn - transferOut) + (titipanIn - titipanOut) + (adjIn - adjOut);
    return {
      income,
      expense,
      transferIn,
      transferOut,
      titipanIn,
      titipanOut,
      adjIn,
      adjOut,
      computed,
      match: Math.abs(computed - totals.delta) < 1,
      unpaired: transferIn - transferOut,
    };
  }, [rows, totals.delta]);

  const duplicates = useMemo(() => findDuplicates(state.trx), [state.trx]);
  const adjustments = useMemo(
    () =>
      state.trx
        .filter((t) => t.arus === "Penyesuaian Rekonsiliasi")
        .sort((a, b) => a.tanggal.localeCompare(b.tanggal)),
    [state.trx],
  );
  const seedCount = state.trx.filter((t) => t.sumber === "seed").length;

  return (
    <div className="page-enter space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-teal-600">
            Audit &amp; rekonsiliasi
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            Kualitas data &amp; kecocokan saldo
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Per {asOfLabel} · {state.trx.length} baris total · {month ? monthLabel(month) : "—"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Btn size="sm" variant="secondary" onClick={exportJson}>
            <Download className="h-3.5 w-3.5" />
            Ekspor JSON
          </Btn>
          <Btn
            size="sm"
            variant="danger"
            onClick={() => {
              if (
                window.confirm(
                  "Reset ke data awal Oktober 2026 + September dan November 2026? Semua transaksi impor/manual, target tabungan, dan klasifikasi yang kamu ubah akan dihapus.",
                )
              )
                resetData();
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset data
          </Btn>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Baris Transaksi"
          value={String(state.trx.length)}
          sub={`${seedCount} dari PDF · ${state.trx.length - seedCount} ditambahkan`}
          icon={Database}
          tone="slate"
        />
        <StatCard
          label="Baris Penyesuaian"
          value={String(adjustments.length)}
          sub="Memengaruhi saldo, bukan pemasukan/pengeluaran"
          icon={Wallet}
          tone="violet"
        />
        <StatCard
          label="Duplikat Terdeteksi"
          value={String(duplicates.length)}
          sub={
            duplicates.length === 0
              ? "Tidak ada baris kembar"
              : `${duplicates.reduce((a, g) => a + g.length, 0)} baris terlibat`
          }
          icon={duplicates.length ? AlertTriangle : CheckCircle2}
          tone={duplicates.length ? "amber" : "emerald"}
        />
        <StatCard
          label="Pemeriksaan Identitas"
          value={identity.match ? "Cocok" : "Tidak cocok"}
          sub={`Selisih ${rupiah(Math.abs(identity.computed - totals.delta))}`}
          icon={identity.match ? CheckCircle2 : AlertTriangle}
          tone={identity.match ? "emerald" : "rose"}
          highlight
        />
      </div>

      <Card className="p-4 sm:p-5">
        <SectionHeader
          icon={ShieldCheck}
          title="Rekonsiliasi saldo per akun"
          desc={`Saldo awal + seluruh mutasi s.d. ${acuanLabel}, dibandingkan saldo acuan yang dikonfirmasi.`}
          action={
            <Badge tone={perAkun.every((a) => a.selisih === null || Math.abs(a.selisih) < 1) ? "emerald" : "amber"}>
              {perAkun.every((a) => a.selisih === null || Math.abs(a.selisih) < 1)
                ? "Semua cocok"
                : "Ada selisih"}
            </Badge>
          }
        />
        <div className="scroll-thin mt-4 overflow-x-auto rounded-xl border border-slate-100">
          <table className="w-full min-w-[680px] text-left text-[12.5px]">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-3 py-2.5 font-semibold">Akun</th>
                <th className="px-3 py-2.5 text-right font-semibold">Saldo awal</th>
                <th className="px-3 py-2.5 text-right font-semibold">Masuk</th>
                <th className="px-3 py-2.5 text-right font-semibold">Keluar</th>
                <th className="px-3 py-2.5 text-right font-semibold">Saldo hitung</th>
                <th className="px-3 py-2.5 text-right font-semibold">Acuan</th>
                <th className="px-3 py-2.5 text-right font-semibold">Selisih</th>
              </tr>
            </thead>
            <tbody>
              {perAkun.map((a) => (
                <tr key={a.id} className="border-t border-slate-100 hover:bg-slate-50/70">
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      {a.id === "mandiri" ? (
                        <Landmark className="h-3.5 w-3.5 text-indigo-500" />
                      ) : a.id === "gopay" ? (
                        <Smartphone className="h-3.5 w-3.5 text-sky-500" />
                      ) : (
                        <Landmark className="h-3.5 w-3.5 text-teal-500" />
                      )}
                      <div>
                        <p className="font-medium text-slate-800">{a.nama}</p>
                        <p className="text-[10px] text-slate-400">{a.baris} baris mutasi</p>
                      </div>
                    </div>
                  </td>
                  <td className="num px-3 py-2.5 text-right text-slate-500">
                    {rupiah(a.saldoAwal)}
                  </td>
                  <td className="num px-3 py-2.5 text-right text-emerald-600">
                    +{rupiah(a.masuk)}
                  </td>
                  <td className="num px-3 py-2.5 text-right text-rose-600">
                    −{rupiah(a.keluar)}
                  </td>
                  <td className="num px-3 py-2.5 text-right font-semibold text-slate-900">
                    {rupiah(a.hitung)}
                  </td>
                  <td className="num px-3 py-2.5 text-right text-slate-600">
                    {a.acuan === undefined ? "—" : rupiah(a.acuan)}
                  </td>
                  <td
                    className={cn(
                      "num px-3 py-2.5 text-right font-semibold",
                      a.selisih === null
                        ? "text-slate-400"
                        : Math.abs(a.selisih) < 1
                          ? "text-emerald-600"
                          : "text-rose-600",
                    )}
                  >
                    {a.selisih === null ? "—" : rupiah(a.selisih)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50/80 font-semibold text-slate-800">
              <tr>
                <td className="px-3 py-2.5">Total</td>
                <td className="num px-3 py-2.5 text-right">{rupiah(totals.saldoAwal)}</td>
                <td className="num px-3 py-2.5 text-right text-emerald-700">
                  +{rupiah(totals.masuk)}
                </td>
                <td className="num px-3 py-2.5 text-right text-rose-700">
                  −{rupiah(totals.keluar)}
                </td>
                <td className="num px-3 py-2.5 text-right">{rupiah(totals.hitung)}</td>
                <td className="num px-3 py-2.5 text-right">{rupiah(totals.acuan)}</td>
                <td className="num px-3 py-2.5 text-right">
                  {rupiah(totals.hitung - totals.acuan)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="mt-2 text-[10px] leading-relaxed text-slate-400">
          Saldo GoPay tidak memiliki fitur saldo awal pada sumber, sehingga dihitung dari mutasi dan
          bersifat estimasi. Saldo Mandiri dan SeaBank mengikuti angka yang dikonfirmasi pengguna.
          Acuan dibandingkan pada {acuanLabel}, sehingga September dan November tidak memengaruhi
          pemeriksaan ini.
        </p>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4 sm:p-5">
          <SectionHeader
            icon={Wallet}
            title="Identitas arus kas"
            desc="Membuktikan saldo berubah hanya karena mutasi yang tercatat."
          />
          <div className="mt-4 space-y-1.5 text-[12px]">
            {[
              ["Pemasukan", identity.income, "text-emerald-600"],
              ["Pengeluaran", -identity.expense, "text-rose-600"],
              ["Transfer internal (masuk − keluar)", identity.transferIn - identity.transferOut, "text-slate-700"],
              ["Dana titipan (masuk − keluar)", identity.titipanIn - identity.titipanOut, "text-amber-700"],
              ["Penyesuaian (masuk − keluar)", identity.adjIn - identity.adjOut, "text-violet-700"],
            ].map(([label, value, tone]) => (
              <div
                key={String(label)}
                className="flex items-center justify-between gap-3 border-b border-slate-100 pb-1.5"
              >
                <span className="text-slate-600">{label}</span>
                <span className={cn("num font-medium", tone as string)}>
                  {Number(value) >= 0 ? "+" : "−"}
                  {rupiah(Math.abs(Number(value)))}
                </span>
              </div>
            ))}
            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="font-semibold text-slate-800">Perubahan saldo (identitas)</span>
              <span className="num font-semibold text-slate-900">
                {rupiah(identity.computed)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-600">Perubahan saldo (saldo hitung − awal)</span>
              <span className="num font-semibold text-slate-900">{rupiah(totals.delta)}</span>
            </div>
          </div>
          <div className="mt-3">
            <InfoNote
              tone={identity.match ? "emerald" : "rose"}
              icon={identity.match ? CheckCircle2 : AlertTriangle}
              title={identity.match ? "Identitas cocok" : "Identitas tidak cocok"}
            >
              {identity.match
                ? `Selisih ${rupiah(identity.computed - totals.delta)}. Semua pergerakan saldo dapat dijelaskan oleh pemasukan, pengeluaran, transfer, titipan, dan penyesuaian.`
                : `Terdapat selisih ${rupiah(identity.computed - totals.delta)} yang perlu diperiksa.`}
            </InfoNote>
          </div>
        </Card>

        <Card className="p-4 sm:p-5">
          <SectionHeader
            icon={AlertTriangle}
            title="Catatan kualitas data"
            desc="Hal yang harus dibaca sebelum menafsirkan angka."
          />
          <div className="mt-4 space-y-2.5">
            <InfoNote
              tone={identity.unpaired === 0 ? "emerald" : "amber"}
              icon={identity.unpaired === 0 ? CheckCircle2 : AlertTriangle}
              title="Transfer internal belum berpasangan"
            >
              Transfer masuk {rupiah(identity.transferIn)} vs keluar {rupiah(identity.transferOut)}.
              {identity.unpaired !== 0 ? (
                <>
                  {" "}
                  Selisih <strong>{rupiah(identity.unpaired)}</strong> berarti ada transfer masuk
                  yang tidak memiliki catatan keluar di data. Ini tidak dihitung sebagai
                  pemasukan, tetapi tetap memengaruhi saldo.
                </>
              ) : (
                " Semua transfer internal berpasangan."
              )}
            </InfoNote>
            <InfoNote tone="sky" icon={Info} title="Baris penyesuaian rekonsiliasi">
              Ada {adjustments.length} baris bertanggal akhir bulan dengan arus{" "}
              <strong>Penyesuaian Rekonsiliasi</strong>. Baris ini membuat saldo cocok dengan
              rekening, tetapi tidak masuk KPI pemasukan/pengeluaran maupun grafik kategori.
            </InfoNote>
            <InfoNote tone="slate" icon={FileText} title="Sumber data">
              65 transaksi berasal dari <strong>keuangan-oktober.pdf</strong>; satu setoran tunai
              Rp600.000 dipecah menjadi Rp400.000 dana titipan dan Rp200.000 uang jajan. Data
              sumber tidak diubah.
            </InfoNote>
            <InfoNote tone="violet" icon={Info} title="Tabungan bukan mutasi kas">
              Alokasi target tabungan dicatat terpisah dan tidak mengubah saldo rekening. Karena
              itu total tabungan bisa lebih kecil dari total saldo, tetapi tidak mengurangi saldo
              bank secara otomatis.
            </InfoNote>
          </div>
        </Card>
      </div>

      <Card className="p-4 sm:p-5">
        <SectionHeader
          icon={Wallet}
          title="Baris penyesuaian rekonsiliasi"
          desc="Dapat dihapus jika kamu menemukan data transaksi aslinya."
          action={<Badge tone="violet">{adjustments.length} baris</Badge>}
        />
        <div className="scroll-thin mt-4 overflow-x-auto rounded-xl border border-slate-100">
          <table className="w-full min-w-[620px] text-left text-[12.5px]">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-3 py-2.5 font-semibold">Tanggal</th>
                <th className="px-3 py-2.5 font-semibold">Metode</th>
                <th className="px-3 py-2.5 font-semibold">Keterangan</th>
                <th className="px-3 py-2.5 font-semibold">Tipe</th>
                <th className="px-3 py-2.5 text-right font-semibold">Nominal</th>
                <th className="w-10 px-2 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {adjustments.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-xs text-slate-400">
                    Tidak ada baris penyesuaian.
                  </td>
                </tr>
              )}
              {adjustments.map((t) => (
                <tr key={t.id} className="border-t border-slate-100 hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-3 py-2.5 text-slate-500">
                    {dateLabel(t.tanggal)}
                  </td>
                  <td className="px-3 py-2.5 text-slate-600">{t.metode}</td>
                  <td className="px-3 py-2.5 text-slate-600">{t.keterangan}</td>
                  <td className="px-3 py-2.5">
                    <Badge tone={t.tipe === "Masuk" ? "emerald" : "rose"}>{t.tipe}</Badge>
                  </td>
                  <td
                    className={cn(
                      "num px-3 py-2.5 text-right font-semibold",
                      t.tipe === "Masuk" ? "text-emerald-600" : "text-rose-600",
                    )}
                  >
                    {t.tipe === "Masuk" ? "+" : "−"}
                    {rupiah(t.nominal)}
                  </td>
                  <td className="px-2 py-2.5">
                    <button
                      onClick={() => {
                        if (
                          window.confirm(
                            "Hapus baris penyesuaian ini? Saldo akun akan berubah dan mungkin tidak cocok lagi dengan rekening.",
                          )
                        )
                          removeTrx(t.id);
                      }}
                      className="grid h-7 w-7 place-items-center rounded-lg text-slate-300 hover:bg-rose-50 hover:text-rose-500"
                      aria-label="Hapus penyesuaian"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="p-4 sm:p-5">
        <SectionHeader
          icon={Database}
          title="Pemeriksaan duplikat"
          desc="Baris dianggap duplikat bila tanggal, tipe, nominal, metode, dan keterangan sama."
          action={
            <Badge tone={duplicates.length ? "amber" : "emerald"}>
              {duplicates.length ? `${duplicates.length} grup` : "Bersih"}
            </Badge>
          }
        />
        <div className="mt-4">
          {duplicates.length === 0 ? (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/60 px-3.5 py-3 text-xs text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              Tidak ada duplikat pada data saat ini.
            </div>
          ) : (
            <div className="scroll-thin max-h-64 space-y-2 overflow-y-auto">
              {duplicates.map((group, i) => (
                <div
                  key={duplicateKey(group[0]) + i}
                  className="rounded-xl border border-amber-100 bg-amber-50/50 p-3"
                >
                  <p className="text-[11px] font-semibold text-amber-800">
                    {group[0].tanggal} · {group[0].tipe} · {group[0].kategori} ·{" "}
                    {rupiah(group[0].nominal)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-amber-700">
                    {group[0].keterangan} — muncul {group.length} kali. Hapus salah satu lewat
                    halaman Transaksi bila tidak disengaja.
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
