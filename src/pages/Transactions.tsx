import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Plus,
  Upload,
} from "lucide-react";
import type { Arus, Metode, Tipe, Trx } from "../types";
import { ARUS_LIST, METODE_LIST } from "../types";
import { useStore } from "../lib/store";
import {
  CSV_TEMPLATE,
  downloadText,
  parseTransactions,
  type ParseResult,
} from "../lib/csv";
import { monthLabel, rupiah, todayISO } from "../lib/format";
import {
  Badge,
  Btn,
  Card,
  Field,
  InfoNote,
  Input,
  Modal,
  SectionHeader,
  Select,
  Textarea,
} from "../components/ui";
import { TransactionTable } from "../components/TransactionTable";

function inferArus(kategori: string, tipe: Tipe): Arus {
  const k = kategori.trim().toLowerCase();
  if (k === "transfer internal") return "Transfer Internal";
  if (k === "dana titipan") return "Dana Titipan";
  if (k === "penyesuaian rekonsiliasi") return "Penyesuaian Rekonsiliasi";
  return tipe === "Masuk" ? "Pemasukan" : "Pengeluaran";
}

interface ManualForm {
  tanggal: string;
  tipe: Tipe;
  kategori: string;
  metode: Metode;
  keterangan: string;
  nominal: string;
}

export function Transactions({ initialDate }: { initialDate?: string }) {
  const { state, month, importTrx, addTrx, updateTrx, removeTrx } = useStore();
  const [showImport, setShowImport] = useState(false);
  const [showManual, setShowManual] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [csvText, setCsvText] = useState("");
  const [fileName, setFileName] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [imported, setImported] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<ManualForm>({
    tanggal: todayISO(),
    tipe: "Keluar",
    kategori: "Konsumsi",
    metode: "Qriss Gopay",
    keterangan: "",
    nominal: "",
  });
  const [formError, setFormError] = useState("");

  const allTrx = useMemo(() => state.trx, [state.trx]);

  const categories = useMemo(
    () => Array.from(new Set(allTrx.map((t) => t.kategori))).sort(),
    [allTrx],
  );

  const preview: ParseResult | null = useMemo(() => {
    if (!csvText.trim()) return null;
    return parseTransactions(csvText, state.trx);
  }, [csvText, state.trx]);

  const rows = useMemo(
    () => (showAll ? allTrx : allTrx.filter((t) => t.tanggal.startsWith(month))),
    [allTrx, month, showAll],
  );

  const openImport = () => {
    setImported(null);
    setShowImport(true);
  };

  const closeImport = () => {
    setShowImport(false);
    setCsvText("");
    setFileName("");
    setImported(null);
  };

  const readFile = async (file: File) => {
    const text = await file.text();
    setFileName(file.name);
    setCsvText(text);
    setImported(null);
  };

  const onDrop = async (event: React.DragEvent) => {
    event.preventDefault();
    setDragOver(false);
    const file = event.dataTransfer.files?.[0];
    if (file) await readFile(file);
  };

  const resetForm = () => {
    setEditingId(null);
    setForm({
      tanggal: todayISO(),
      tipe: "Keluar",
      kategori: state.trx.length ? categories[0] ?? "Konsumsi" : "Konsumsi",
      metode: "Qriss Gopay",
      keterangan: "",
      nominal: "",
    });
    setFormError("");
  };

  const openEdit = (row: Trx) => {
    setEditingId(row.id);
    setForm({
      tanggal: row.tanggal,
      tipe: row.tipe,
      kategori: row.kategori,
      metode: row.metode,
      keterangan: row.keterangan,
      nominal: String(row.nominal),
    });
    setFormError("");
    setShowManual(true);
  };

  const submitManual = () => {
    const nominal = Number(form.nominal.replace(/[^\d]/g, ""));
    if (!form.tanggal) {
      setFormError("Tanggal wajib diisi.");
      return;
    }
    if (!form.kategori.trim()) {
      setFormError("Kategori wajib diisi.");
      return;
    }
    if (!Number.isFinite(nominal) || nominal <= 0) {
      setFormError("Nominal harus lebih dari 0.");
      return;
    }
    if (!form.keterangan.trim()) {
      setFormError("Keterangan wajib diisi agar transaksi bisa diaudit.");
      return;
    }
    const arus = inferArus(form.kategori, form.tipe);
    const row: Omit<Trx, "id" | "createdAt" | "sumber"> = {
      tanggal: form.tanggal,
      tipe: form.tipe,
      kategori: form.kategori.trim(),
      metode: form.metode,
      keterangan: form.keterangan.trim(),
      nominal,
      arus,
    };
    if (editingId) updateTrx(editingId, row);
    else addTrx(row);
    setShowManual(false);
    resetForm();
  };

  const doImport = () => {
    if (!preview || !preview.rows.length) return;
    const added = importTrx(preview.rows);
    setImported(added);
    setCsvText("");
    setFileName("");
  };

  const arusHint =
    form.kategori.trim() &&
    inferArus(form.kategori, form.tipe) !==
      (form.tipe === "Masuk" ? "Pemasukan" : "Pengeluaran")
      ? `Kategori "${form.kategori.trim()}" diperlakukan sebagai ${inferArus(
          form.kategori,
          form.tipe,
        )} sehingga tidak masuk pemasukan/pengeluaran.`
      : null;

  return (
    <div className="page-enter space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-600">
            Data transaksi
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            {showAll ? "Semua bulan" : monthLabel(month)}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {rows.length} baris ditampilkan · {allTrx.length} transaksi tersimpan
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Btn
            size="sm"
            variant="secondary"
            onClick={() => downloadText("template-transaksi.csv", CSV_TEMPLATE)}
          >
            <Download className="h-3.5 w-3.5" />
            Template CSV
          </Btn>
          <Btn
            size="sm"
            variant="secondary"
            onClick={() => {
              resetForm();
              setShowManual(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah manual
          </Btn>
          <Btn size="sm" variant="primary" onClick={openImport}>
            <Upload className="h-3.5 w-3.5" />
            Impor CSV
          </Btn>
        </div>
      </div>

      <InfoNote tone="sky" icon={FileText} title="Impor bulanan tanpa kehilangan histori">
        Format kolom tetap: <strong>Tanggal, Tipe Transaksi, Kategori, Metode Pembayaran,
        Keterangan, Nominal</strong>. Transaksi baru ditambahkan ke data yang sudah ada, sehingga
        histori bulan sebelumnya tetap utuh. Baris duplikat otomatis dilewati.
      </InfoNote>

      <Card className="p-4 sm:p-5">
        <SectionHeader
          icon={FileText}
          title={showAll ? "Seluruh transaksi" : `Transaksi ${monthLabel(month)}`}
          desc="Cari, filter per tipe/arus/kategori/metode/tanggal, lalu urutkan."
          action={
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                <input
                  type="checkbox"
                  checked={showAll}
                  onChange={(e) => setShowAll(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 accent-emerald-600"
                />
                Semua bulan
              </label>
              <Badge tone="slate">{rows.length} baris</Badge>
            </div>
          }
        />
        <div className="mt-4">
          <TransactionTable
            key={`${month}-${showAll ? "all" : "month"}`}
            rows={rows}
            initialDate={initialDate}
            onDelete={removeTrx}
            onEdit={openEdit}
          />
        </div>
      </Card>

      <Modal
        open={showImport}
        onClose={closeImport}
        title="Impor transaksi bulanan"
        desc="Unggah CSV atau tempel isi CSV. Pratinjau divalidasi sebelum disimpan."
        wide
        footer={
          <>
            <Btn variant="secondary" onClick={closeImport}>
              Tutup
            </Btn>
            <Btn
              variant="primary"
              onClick={doImport}
              disabled={!preview || preview.rows.length === 0}
            >
              <Upload className="h-4 w-4" />
              Impor {preview ? preview.rows.length : 0} baris
            </Btn>
          </>
        }
      >
        <div className="space-y-4">
          {imported !== null && (
            <InfoNote
              tone={imported > 0 ? "emerald" : "amber"}
              icon={imported > 0 ? CheckCircle2 : AlertTriangle}
              title={imported > 0 ? `${imported} transaksi ditambahkan` : "Tidak ada baris baru"}
            >
              {imported > 0
                ? "Histori bulan sebelumnya tidak berubah. Buka bulan baru lewat pemilih bulan di header."
                : "Semua baris valid sudah ada di data (duplikat). Periksa kembali berkasmu."}
            </InfoNote>
          )}

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            className={`rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
              dragOver
                ? "border-emerald-400 bg-emerald-50/60"
                : "border-slate-200 bg-slate-50/60"
            }`}
          >
            <Upload className="mx-auto h-5 w-5 text-slate-400" />
            <p className="mt-2 text-xs font-medium text-slate-700">
              Tarik berkas CSV ke sini
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {fileName || "atau pilih berkas · pemisah koma / titik koma / tab"}
            </p>
            <Btn
              size="sm"
              variant="secondary"
              className="mt-3"
              onClick={() => fileRef.current?.click()}
            >
              Pilih berkas
            </Btn>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv,text/plain"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) await readFile(file);
                e.target.value = "";
              }}
            />
          </div>

          <Field label="Atau tempel isi CSV" hint="Header wajib sama dengan template.">
            <Textarea
              value={csvText}
              onChange={(e) => {
                setCsvText(e.target.value);
                setImported(null);
              }}
              placeholder={CSV_TEMPLATE}
              className="font-mono text-[11px]"
              spellCheck={false}
            />
          </Field>

          {preview && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="slate">{preview.total} baris data</Badge>
                <Badge tone="emerald">{preview.rows.length} siap diimpor</Badge>
                {preview.duplicates > 0 && (
                  <Badge tone="amber">{preview.duplicates} duplikat dilewati</Badge>
                )}
                {preview.errors.length > 0 && (
                  <Badge tone="rose">{preview.errors.length} masalah</Badge>
                )}
              </div>

              {preview.errors.length > 0 && (
                <div className="scroll-thin max-h-40 overflow-y-auto rounded-xl border border-rose-100 bg-rose-50/60 p-3">
                  <ul className="space-y-1 text-[11px] leading-relaxed text-rose-700">
                    {preview.errors.map((err, i) => (
                      <li key={i} className="flex gap-1.5">
                        <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                        {err}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {preview.rows.length > 0 && (
                <div className="scroll-thin max-h-52 overflow-auto rounded-xl border border-slate-100">
                  <table className="w-full min-w-[520px] text-left text-[11.5px]">
                    <thead className="sticky top-0 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
                      <tr>
                        <th className="px-2.5 py-2 font-semibold">Tanggal</th>
                        <th className="px-2.5 py-2 font-semibold">Tipe</th>
                        <th className="px-2.5 py-2 font-semibold">Kategori</th>
                        <th className="px-2.5 py-2 font-semibold">Metode</th>
                        <th className="px-2.5 py-2 font-semibold">Keterangan</th>
                        <th className="px-2.5 py-2 text-right font-semibold">Nominal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.rows.map((r) => (
                        <tr key={r.id} className="border-t border-slate-100">
                          <td className="whitespace-nowrap px-2.5 py-1.5 text-slate-500">
                            {r.tanggal}
                          </td>
                          <td className="px-2.5 py-1.5 text-slate-600">{r.tipe}</td>
                          <td className="px-2.5 py-1.5 font-medium text-slate-700">
                            {r.kategori}
                          </td>
                          <td className="px-2.5 py-1.5 text-slate-500">{r.metode}</td>
                          <td className="max-w-[180px] truncate px-2.5 py-1.5 text-slate-500">
                            {r.keterangan}
                          </td>
                          <td className="num px-2.5 py-1.5 text-right font-semibold text-slate-700">
                            {rupiah(r.nominal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>

      <Modal
        open={showManual}
        onClose={() => {
          setShowManual(false);
          resetForm();
        }}
        title={editingId ? "Edit transaksi" : "Tambah transaksi manual"}
        desc={
          editingId
            ? "Perubahan langsung memperbarui saldo, KPI, dan grafik."
            : "Untuk transaksi yang belum tercatat di berkas CSV."
        }
        footer={
          <>
            <Btn
              variant="secondary"
              onClick={() => {
                setShowManual(false);
                resetForm();
              }}
            >
              Batal
            </Btn>
            <Btn variant="primary" onClick={submitManual}>
              {editingId ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Simpan perubahan
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Simpan transaksi
                </>
              )}
            </Btn>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Tanggal">
            <Input
              type="date"
              value={form.tanggal}
              onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
            />
          </Field>
          <Field label="Tipe transaksi">
            <Select
              value={form.tipe}
              onChange={(e) => setForm({ ...form, tipe: e.target.value as Tipe })}
            >
              <option value="Masuk">Masuk</option>
              <option value="Keluar">Keluar</option>
            </Select>
          </Field>
          <Field label="Kategori" hint="Contoh: Konsumsi, Internet, Hiburan, Transfer Internal.">
            <Input
              value={form.kategori}
              onChange={(e) => setForm({ ...form, kategori: e.target.value })}
              list="kategori-list"
              placeholder="Konsumsi"
            />
            <datalist id="kategori-list">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Field>
          <Field label="Metode pembayaran">
            <Select
              value={form.metode}
              onChange={(e) => setForm({ ...form, metode: e.target.value as Metode })}
            >
              {METODE_LIST.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Nominal (Rupiah)">
            <Input
              value={form.nominal}
              onChange={(e) => setForm({ ...form, nominal: e.target.value })}
              inputMode="numeric"
              placeholder="18000"
            />
          </Field>
          <Field label="Arus (otomatis)">
            <div className="flex h-10 items-center rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-600">
              {inferArus(form.kategori || "Konsumsi", form.tipe)}
            </div>
          </Field>
          <Field label="Keterangan" className="sm:col-span-2">
            <Input
              value={form.keterangan}
              onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
              placeholder="Makan siang di kantin"
            />
          </Field>
        </div>

        <div className="mt-3 space-y-2">
          {arusHint && <InfoNote tone="amber">{arusHint}</InfoNote>}
          <InfoNote tone="slate">
            Arus ditentukan otomatis: kategori <strong>Transfer Internal</strong>,{" "}
            <strong>Dana Titipan</strong>, dan <strong>Penyesuaian Rekonsiliasi</strong> tidak
            dihitung sebagai pemasukan/pengeluaran. Pilihan arus manual: {ARUS_LIST.join(", ")}.
          </InfoNote>
          {formError && (
            <InfoNote tone="rose" icon={AlertTriangle}>
              {formError}
            </InfoNote>
          )}
        </div>
      </Modal>
    </div>
  );
}
