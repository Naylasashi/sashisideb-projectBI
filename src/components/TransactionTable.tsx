import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowDownUp,
  Download,
  Pencil,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import type { Arus, Trx } from "../types";
import { ARUS_LIST, METODE_LIST, type Tipe } from "../types";
import { rupiah, dateShort } from "../lib/format";
import { downloadText, toCsv } from "../lib/csv";
import { Badge, Btn, cn, type Tone } from "./ui";

const ARUS_TONE: Record<Arus, Tone> = {
  Pemasukan: "emerald",
  Pengeluaran: "rose",
  "Transfer Internal": "slate",
  "Dana Titipan": "amber",
  "Penyesuaian Rekonsiliasi": "violet",
};

const ARUS_LABEL: Record<Arus, string> = {
  Pemasukan: "Pemasukan",
  Pengeluaran: "Pengeluaran",
  "Transfer Internal": "Transfer",
  "Dana Titipan": "Titipan",
  "Penyesuaian Rekonsiliasi": "Penyesuaian",
};

type SortKey = "tanggal" | "nominal" | "kategori";

export function TransactionTable({
  rows,
  initialDate,
  onDelete,
  onEdit,
  actions,
  compact,
}: {
  rows: Trx[];
  initialDate?: string;
  onDelete?: (id: string) => void;
  onEdit?: (row: Trx) => void;
  actions?: ReactNode;
  compact?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [tipe, setTipe] = useState<"all" | Tipe>("all");
  const [arus, setArus] = useState<"all" | Arus>("all");
  const [kategori, setKategori] = useState("all");
  const [metode, setMetode] = useState("all");
  const [dateFilter, setDateFilter] = useState(initialDate ?? "");
  const [sortKey, setSortKey] = useState<SortKey>("tanggal");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  useEffect(() => {
    setDateFilter(initialDate ?? "");
  }, [initialDate]);

  const categories = useMemo(
    () => Array.from(new Set(rows.map((t) => t.kategori))).sort(),
    [rows],
  );
  const metodes = useMemo(() => {
    const present = new Set(rows.map((t) => t.metode));
    return METODE_LIST.filter((m) => present.has(m));
  }, [rows]);

  const filtered = useMemo(() => {
    let out = rows;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      out = out.filter(
        (t) =>
          t.keterangan.toLowerCase().includes(q) ||
          t.kategori.toLowerCase().includes(q) ||
          t.metode.toLowerCase().includes(q),
      );
    }
    if (tipe !== "all") out = out.filter((t) => t.tipe === tipe);
    if (arus !== "all") out = out.filter((t) => t.arus === arus);
    if (kategori !== "all") out = out.filter((t) => t.kategori === kategori);
    if (metode !== "all") out = out.filter((t) => t.metode === metode);
    if (dateFilter) out = out.filter((t) => t.tanggal === dateFilter);

    return [...out].sort((a, b) => {
      let cmp = 0;
      if (sortKey === "tanggal") cmp = a.tanggal.localeCompare(b.tanggal);
      else if (sortKey === "nominal") cmp = a.nominal - b.nominal;
      else cmp = a.kategori.localeCompare(b.kategori);
      if (cmp === 0) cmp = a.id.localeCompare(b.id);
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [rows, search, tipe, arus, kategori, metode, dateFilter, sortKey, sortDir]);

  const totals = useMemo(() => {
    let masuk = 0;
    let keluar = 0;
    for (const t of filtered) {
      if (t.tipe === "Masuk") masuk += t.nominal;
      else keluar += t.nominal;
    }
    return { masuk, keluar };
  }, [filtered]);

  const hasFilter =
    search !== "" ||
    tipe !== "all" ||
    arus !== "all" ||
    kategori !== "all" ||
    metode !== "all" ||
    dateFilter !== "";

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir(key === "nominal" ? "desc" : "desc");
    }
  };

  const reset = () => {
    setSearch("");
    setTipe("all");
    setArus("all");
    setKategori("all");
    setMetode("all");
    setDateFilter("");
  };

  const hasActions = Boolean(onDelete || onEdit);

  return (
    <div>
      <div className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[180px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari keterangan, kategori, metode…"
              className="input-zine h-9 w-full pl-9 pr-3 text-xs"
            />
          </div>

          <select
            value={tipe}
            onChange={(e) => setTipe(e.target.value as "all" | Tipe)}
            className="h-9 input-zine px-2.5 text-xs"
            aria-label="Filter tipe"
          >
            <option value="all">Semua tipe</option>
            <option value="Masuk">Masuk</option>
            <option value="Keluar">Keluar</option>
          </select>

          <select
            value={arus}
            onChange={(e) => setArus(e.target.value as "all" | Arus)}
            className="h-9 input-zine px-2.5 text-xs"
            aria-label="Filter arus"
          >
            <option value="all">Semua arus</option>
            {ARUS_LIST.map((a) => (
              <option key={a} value={a}>
                {ARUS_LABEL[a]}
              </option>
            ))}
          </select>

          <select
            value={kategori}
            onChange={(e) => setKategori(e.target.value)}
            className="h-9 max-w-[150px] input-zine px-2.5 text-xs"
            aria-label="Filter kategori"
          >
            <option value="all">Semua kategori</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={metode}
            onChange={(e) => setMetode(e.target.value)}
            className="h-9 max-w-[160px] input-zine px-2.5 text-xs"
            aria-label="Filter metode"
          >
            <option value="all">Semua metode</option>
            {metodes.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          {hasFilter && (
            <Btn size="sm" variant="ghost" onClick={reset} className="h-9">
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Btn>
          )}

          <div className="ml-auto flex items-center gap-1.5">
            {actions}
            <Btn
              size="sm"
              variant="secondary"
              className="h-9"
              onClick={() =>
                downloadText(
                  `transaksi-${new Date().toISOString().slice(0, 10)}.csv`,
                  toCsv(filtered),
                )
              }
              title="Ekspor hasil filter ke CSV"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Ekspor</span>
            </Btn>
          </div>
        </div>

        {dateFilter && (
          <div className="flex items-center gap-1.5">
            <span className="sticker inline-flex items-center gap-1 !text-[10px]">
              Tanggal: {dateShort(dateFilter)}
              <button
                onClick={() => setDateFilter("")}
                className="text-slate-400 hover:text-slate-600"
                aria-label="Hapus filter tanggal"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          </div>
        )}
      </div>

      <div
        className={cn(
          "scroll-thin table-zine mt-3 overflow-auto",
          compact ? "max-h-[360px]" : "max-h-[620px]",
        )}
      >
        <table className="w-full min-w-[680px] border-collapse text-left text-[12.5px]">
          <thead className="sticky top-0 z-10 bg-bone-100 backdrop-blur">
            <tr className="text-[10px] uppercase tracking-wider text-slate-400">
              <th className="w-24 px-3 py-2.5 font-semibold">
                <button
                  onClick={() => toggleSort("tanggal")}
                  className="inline-flex items-center gap-1 hover:text-slate-600"
                >
                  Tanggal
                  <ArrowDownUp className="h-3 w-3" />
                </button>
              </th>
              <th className="w-16 px-3 py-2.5 font-semibold">Tipe</th>
              <th className="px-3 py-2.5 font-semibold">
                <button
                  onClick={() => toggleSort("kategori")}
                  className="inline-flex items-center gap-1 hover:text-slate-600"
                >
                  Kategori
                  <ArrowDownUp className="h-3 w-3" />
                </button>
              </th>
              <th className="hidden px-3 py-2.5 font-semibold md:table-cell">Metode</th>
              <th className="px-3 py-2.5 font-semibold">Keterangan</th>
              <th className="hidden px-3 py-2.5 font-semibold lg:table-cell">Arus</th>
              <th className="px-3 py-2.5 text-right font-semibold">
                <button
                  onClick={() => toggleSort("nominal")}
                  className="inline-flex items-center gap-1 hover:text-slate-600"
                >
                  Nominal
                  <ArrowDownUp className="h-3 w-3" />
                </button>
              </th>
              {hasActions && <th className="w-20 px-2 py-2.5" />}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td
                  colSpan={hasActions ? 8 : 7}
                  className="px-3 py-10 text-center text-xs text-slate-400"
                >
                  Tidak ada transaksi yang cocok dengan filter.
                </td>
              </tr>
            )}
            {filtered.map((t) => (
              <tr
                key={t.id}
                className="border-t border-slate-100/80 transition-colors hover:bg-slate-50/70"
              >
                <td className="whitespace-nowrap px-3 py-2.5 text-slate-500">
                  {dateShort(t.tanggal)}
                </td>
                <td className="px-3 py-2.5">
                  <Badge tone={t.tipe === "Masuk" ? "emerald" : "rose"}>
                    {t.tipe}
                  </Badge>
                </td>
                <td className="px-3 py-2.5 font-medium text-slate-700">{t.kategori}</td>
                <td className="hidden whitespace-nowrap px-3 py-2.5 text-slate-500 md:table-cell">
                  {t.metode}
                </td>
                <td className="max-w-[240px] truncate px-3 py-2.5 text-slate-600">
                  {t.keterangan}
                </td>
                <td className="hidden px-3 py-2.5 lg:table-cell">
                  <Badge tone={ARUS_TONE[t.arus]}>{ARUS_LABEL[t.arus]}</Badge>
                </td>
                <td
                  className={cn(
                    "num whitespace-nowrap px-3 py-2.5 text-right font-semibold",
                    t.tipe === "Masuk" ? "text-emerald-600" : "text-rose-600",
                  )}
                >
                  {t.tipe === "Masuk" ? "+" : "−"}
                  {rupiah(t.nominal)}
                </td>
                {hasActions && (
                  <td className="px-2 py-2.5">
                    <div className="flex items-center justify-end gap-0.5">
                      {onEdit && (
                        <button
                          onClick={() => onEdit(t)}
                          className="grid h-7 w-7 place-items-center rounded border border-ink-900/25 text-slate-500 transition-colors hover:bg-mustard-300 hover:text-ink-900"
                          aria-label={`Edit transaksi ${t.keterangan}`}
                          title="Edit transaksi"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {onDelete && (
                        <button
                          onClick={() => {
                            if (
                              window.confirm(
                                `Hapus transaksi "${t.keterangan}" (${rupiah(t.nominal)})?`,
                              )
                            )
                              onDelete(t.id);
                          }}
                          className="grid h-7 w-7 place-items-center rounded border border-ink-900/25 text-slate-500 transition-colors hover:bg-burgundy-700 hover:text-bone-50"
                          aria-label="Hapus transaksi"
                          title="Hapus transaksi"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-0.5 text-[11px] text-slate-500">
        <span>
          Menampilkan <span className="font-semibold text-slate-700">{filtered.length}</span>{" "}
          dari {rows.length} transaksi
        </span>
        <span className="num">
          Masuk <span className="font-semibold text-emerald-600">{rupiah(totals.masuk)}</span>
          {" · "}
          Keluar <span className="font-semibold text-rose-600">{rupiah(totals.keluar)}</span>
        </span>
      </div>
    </div>
  );
}
