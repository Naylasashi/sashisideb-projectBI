/**
 * Menghasilkan data siap-pakai untuk workbook Tableau.
 *
 * Sumber data:
 *   - default: src/data/seed.ts (data Oktober 2026 yang sudah diaudit)
 *   - opsional: berkas JSON hasil "Ekspor JSON" dari halaman Audit aplikasi web,
 *     misalnya: node tools/build-tableau-data.mjs "C:\path\pfd-export.json"
 *
 * Hasil (di tableau/data/):
 *   transaksi.csv     satu baris per transaksi + saldo berjalan
 *   harian.csv        agregat per tanggal
 *   ringkasan.csv     satu baris KPI bulan terpilih
 *   saldo_akun.csv    rekonsiliasi saldo per akun
 *   bulanan.csv       agregat bulanan + moving average + prediksi
 *   bulanan_tabel.csv bentuk panjang untuk tabel dashboard prediksi
 *
 * Nominal Oktober tidak ada yang dikarang. Baris dengan sumber "dummy" pada
 * September dan November 2026 hanya dipakai untuk jendela model; kolom
 * SumberData sengaja dikosongkan. Prediksi dihitung jika minimal dua bulan
 * tersedia sebelum target.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.resolve(ROOT, "tableau", "data");

const BULAN_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/* ------------------------------------------------------------------ */
/* util                                                                */
/* ------------------------------------------------------------------ */

function csvEscape(value) {
  if (value === null || value === undefined) return "";
  const s = String(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function writeCsv(name, header, rows) {
  const lines = [header.join(",")];
  for (const row of rows) lines.push(row.map(csvEscape).join(","));
  fs.writeFileSync(path.join(OUT_DIR, name), lines.join("\n") + "\n", "utf8");
  console.log(`  ${name.padEnd(20)} ${rows.length} baris`);
}

function rupiah(n) {
  if (n === null || n === undefined || Number.isNaN(n)) return "";
  return "Rp" + Math.round(n).toLocaleString("id-ID");
}

function monthKey(dateStr) {
  return dateStr.slice(0, 7);
}

function monthLabel(key) {
  const [y, m] = key.split("-").map(Number);
  return `${BULAN_ID[m - 1]} ${y}`;
}

function monthDate(key) {
  return `${key}-01`;
}

function addMonths(key, delta) {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

function monthDiff(a, b) {
  const [ay, am] = a.split("-").map(Number);
  const [by, bm] = b.split("-").map(Number);
  return (by - ay) * 12 + (bm - am);
}

/** Regresi linear sederhana: y = intercept + slope · t, t = 0 pada bulan pertama jendela. */
function linearRegression(values) {
  const n = values.length;
  if (n < 2) return null;
  const meanX = (n - 1) / 2;
  const meanY = values.reduce((a, b) => a + b, 0) / n;
  let numerator = 0;
  let denominator = 0;
  for (let i = 0; i < n; i += 1) {
    const dx = i - meanX;
    numerator += dx * (values[i] - meanY);
    denominator += dx * dx;
  }
  const slope = denominator === 0 ? 0 : numerator / denominator;
  const intercept = meanY - slope * meanX;
  const fitted = values.map((_, i) => intercept + slope * i);
  return { slope, intercept, fitted, prediction: intercept + slope * n };
}

/** MAE dan MAPE in-sample terhadap nilai yang dipakai model. */
function errorMetrics(actual, fitted) {
  if (!actual.length) return { mae: 0, mape: 0 };
  const n = actual.length;
  const mae = actual.reduce((a, v, i) => a + Math.abs(v - fitted[i]), 0) / n;
  const mape =
    (actual.reduce((a, v, i) => (v > 0 ? a + Math.abs(v - fitted[i]) / v : a), 0) / n) * 100;
  return { mae: Math.round(mae), mape: Math.round(mape * 100) / 100 };
}

/* ------------------------------------------------------------------ */
/* muat state                                                          */
/* ------------------------------------------------------------------ */

const statePath = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : null;
let state;
if (statePath) {
  state = JSON.parse(fs.readFileSync(path.resolve(statePath), "utf8"));
  console.log(`Sumber: ${path.resolve(statePath)}`);
} else {
  const mod = await import(pathToFileURL(path.join(ROOT, "src", "data", "seed.ts")).href);
  state = mod.seedState;
  console.log("Sumber: src/data/seed.ts");
}

if (!state || !Array.isArray(state.trx) || !Array.isArray(state.akun)) {
  throw new Error("State tidak valid: butuh trx[] dan akun[].");
}

const NEED_WANT = state.needWant ?? {};
const METODE_AKUN = {
  "Cash Mandiri": "mandiri",
  "TF Bank Mandiri": "mandiri",
  GoPay: "gopay",
  "Qriss Gopay": "gopay",
  SeaBank: "seabank",
  "TF Bank Seabank": "seabank",
};
const AKUN_NAMA = Object.fromEntries(state.akun.map((a) => [a.id, a.nama]));

/* ------------------------------------------------------------------ */
/* urutkan + validasi                                                  */
/* ------------------------------------------------------------------ */

const trx = [...state.trx]
  // Label sumber sudah cukup lewat kolom SumberData; awalan [DUMMY] pada
  // keterangan seed sengaja dibuang supaya tidak tampil di dashboard Tableau.
  .map((t, i) => ({ ...t, keterangan: t.keterangan.replace(/^\[DUMMY\]\s*/i, ""), _i: i }))
  .sort((a, b) => (a.tanggal === b.tanggal ? a._i - b._i : a.tanggal < b.tanggal ? -1 : 1));

for (const t of trx) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t.tanggal)) throw new Error(`Tanggal tidak valid: ${t.tanggal}`);
  if (!Number.isFinite(t.nominal) || t.nominal <= 0) throw new Error(`Nominal tidak valid: ${t.id}`);
  if (!METODE_AKUN[t.metode]) throw new Error(`Metode tidak dikenal: ${t.metode}`);
}

/* ------------------------------------------------------------------ */
/* data asli vs dummy                                                  */
/* ------------------------------------------------------------------ */

const dummyBulan = new Set(trx.filter((t) => t.sumber === "dummy").map((t) => monthKey(t.tanggal)));
const bulkanAsli = [...new Set(
  trx
    .filter((t) => t.sumber !== "dummy" && (t.arus === "Pemasukan" || t.arus === "Pengeluaran"))
    .map((t) => monthKey(t.tanggal)),
)].sort();
/** Saldo acuan rekening berasal dari bulan terakhir dengan data asli. */
const bulanReferensi = bulkanAsli[bulkanAsli.length - 1] ?? "";
/** Dummy sebelum bulan asli pertama dipakai model, tetapi tidak mengubah saldo. */
const bulanAsliPertama = bulkanAsli[0] ?? "";
const mutasiDihitung = (t) =>
  !(t.sumber === "dummy" && bulanAsliPertama && monthKey(t.tanggal) < bulanAsliPertama);
function lastDayOf(key) {
  const [y, m] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}
const referensiAsOf = bulanReferensi ? `${bulanReferensi}-${String(lastDayOf(bulanReferensi)).padStart(2, "0")}` : "";
const sumberLabel = (t) => (t.sumber === "dummy" ? "" : "Asli");

function saldoPada(asOf) {
  const value = Object.fromEntries(state.akun.map((a) => [a.id, a.saldoAwal]));
  const masuk = Object.fromEntries(state.akun.map((a) => [a.id, 0]));
  const keluar = Object.fromEntries(state.akun.map((a) => [a.id, 0]));
  for (const t of trx) {
    if (asOf && t.tanggal > asOf) continue;
    if (!mutasiDihitung(t)) continue;
    const akunId = METODE_AKUN[t.metode];
    if (t.tipe === "Masuk") {
      value[akunId] += t.nominal;
      masuk[akunId] += t.nominal;
    } else {
      value[akunId] -= t.nominal;
      keluar[akunId] += t.nominal;
    }
  }
  return { value, masuk, keluar };
}
const ref = saldoPada(referensiAsOf);

/* ------------------------------------------------------------------ */
/* saldo berjalan per akun                                             */
/* ------------------------------------------------------------------ */

const saldo = Object.fromEntries(state.akun.map((a) => [a.id, a.saldoAwal]));
const masuk = Object.fromEntries(state.akun.map((a) => [a.id, 0]));
const keluar = Object.fromEntries(state.akun.map((a) => [a.id, 0]));

const transaksiRows = [];
for (const t of trx) {
  const akunId = METODE_AKUN[t.metode];
  const delta = t.tipe === "Masuk" ? t.nominal : -t.nominal;
  if (mutasiDihitung(t)) {
    saldo[akunId] += delta;
    if (t.tipe === "Masuk") masuk[akunId] += t.nominal;
    else keluar[akunId] += t.nominal;
  }

  const saldoTotal = Object.values(saldo).reduce((a, b) => a + b, 0);
  const arusHarian = t.arus === "Pemasukan" ? t.nominal : t.arus === "Pengeluaran" ? -t.nominal : 0;

  transaksiRows.push([
    t.tanggal,
    t.tipe,
    t.kategori,
    t.metode,
    t.keterangan,
    t.nominal,
    t.arus,
    AKUN_NAMA[akunId] ?? akunId,
    t.arus === "Pengeluaran" ? NEED_WANT[t.kategori] ?? "" : "",
    arusHarian,
    saldo[akunId],
    saldoTotal,
    monthKey(t.tanggal),
    monthLabel(monthKey(t.tanggal)),
    sumberLabel(t),
  ]);
}

/* ------------------------------------------------------------------ */
/* rekap akun + validasi saldo acuan                                   */
/* ------------------------------------------------------------------ */

const saldoRows = [];
let saldoCocok = true;
for (const a of state.akun) {
  const akhir = ref.value[a.id];
  const acuan = a.saldoAcuan;
  const selisih = acuan === undefined ? null : akhir - acuan;
  if (selisih !== null && selisih !== 0) saldoCocok = false;
  saldoRows.push([
    a.nama,
    a.saldoAwal,
    ref.masuk[a.id],
    ref.keluar[a.id],
    akhir,
    acuan ?? "",
    selisih ?? "",
    selisih === null ? "Tanpa acuan" : selisih === 0 ? "Cocok" : "Selisih",
  ]);
}

/* ------------------------------------------------------------------ */
/* agregat harian                                                      */
/* ------------------------------------------------------------------ */

const dates = [...new Set(trx.map((t) => t.tanggal))].sort();
const harian = [];
let kumNet = 0;
let kumKeluar = 0;

for (const tanggal of dates) {
  const rows = trx.filter((t) => t.tanggal === tanggal);
  const pemasukan = rows.filter((t) => t.arus === "Pemasukan").reduce((a, t) => a + t.nominal, 0);
  const pengeluaran = rows.filter((t) => t.arus === "Pengeluaran").reduce((a, t) => a + t.nominal, 0);
  const net = pemasukan - pengeluaran;
  kumNet += net;
  kumKeluar += pengeluaran;
  const saldoAkhir = transaksiRows.filter((r) => r[0] === tanggal).at(-1)[11];

  harian.push([
    tanggal,
    monthKey(tanggal),
    monthLabel(monthKey(tanggal)),
    pemasukan,
    pengeluaran,
    net,
    net,
    kumNet,
    kumKeluar,
    saldoAkhir,
    rows.filter((t) => t.arus === "Pemasukan" || t.arus === "Pengeluaran").length,
    net > 0 ? "Surplus" : net < 0 ? "Defisit" : "Seimbang",
    rows.some((t) => t.sumber !== "dummy") ? "Asli" : "",
  ]);
}

/* ------------------------------------------------------------------ */
/* ringkasan                                                           */
/* ------------------------------------------------------------------ */

// Ringkasan KPI tetap memakai bulan asli saja, supaya angka Oktober tidak
// tercampur dengan baris dummy November.
const trxRingkasan = bulanReferensi ? trx.filter((t) => monthKey(t.tanggal) === bulanReferensi) : trx;
const totalPemasukan = trxRingkasan.filter((t) => t.arus === "Pemasukan").reduce((a, t) => a + t.nominal, 0);
const totalPengeluaran = trxRingkasan.filter((t) => t.arus === "Pengeluaran").reduce((a, t) => a + t.nominal, 0);
const net = totalPemasukan - totalPengeluaran;
const rasio = totalPemasukan > 0 ? Math.round((totalPengeluaran / totalPemasukan) * 10000) / 10000 : "";
const totalSaldo = Object.values(ref.value).reduce((a, b) => a + b, 0);
const bulanAktual = [...new Set(trx.filter((t) => t.arus === "Pemasukan" || t.arus === "Pengeluaran").map((t) => monthKey(t.tanggal)))].sort();
if (!bulanAktual.length) throw new Error("Tidak ada transaksi pemasukan/pengeluaran; data bulanan tidak bisa dibuat.");
const periode = bulanReferensi ? monthLabel(bulanReferensi) : monthLabel(bulanAktual[0]);

const ringkasanRows = [[
  totalPemasukan,
  totalPengeluaran,
  net,
  rasio,
  ref.value.mandiri ?? 0,
  ref.value.gopay ?? 0,
  ref.value.seabank ?? 0,
  totalSaldo,
  trxRingkasan.filter((t) => t.arus === "Pemasukan" || t.arus === "Pengeluaran").length,
  periode,
  saldoCocok ? "Cocok" : "Perlu diperiksa",
]];

/* ------------------------------------------------------------------ */
/* CSV per bulan — dashboard Ringkasan Oktober dan November dipisah    */
/* ------------------------------------------------------------------ */

const NAMA_SF_BULAN = { "10": "oktober", "11": "november", "12": "desember" };
const sfBulan = (key) => NAMA_SF_BULAN[key.slice(5, 7)] ?? key.replace("-", "_");
/** Bulan yang mendapat dashboard ringkasan sendiri: bulan asli + bulan dummy. */
const bulanDashboard = [...new Set([bulanReferensi, ...dummyBulan])].filter(Boolean).sort();
const dataPerBulan = {};

for (const key of bulanDashboard) {
  const sf = sfBulan(key);
  const label = monthLabel(key);
  const rowsBulan = trx.filter((t) => monthKey(t.tanggal) === key);
  const akhirBulan = `${key}-${String(lastDayOf(key)).padStart(2, "0")}`;
  const saldoBulan = saldoPada(akhirBulan);

  const pemasukanBulan = rowsBulan.filter((t) => t.arus === "Pemasukan").reduce((a, t) => a + t.nominal, 0);
  const pengeluaranBulan = rowsBulan.filter((t) => t.arus === "Pengeluaran").reduce((a, t) => a + t.nominal, 0);
  const netBulan = pemasukanBulan - pengeluaranBulan;
  const rasioBulan = pemasukanBulan > 0 ? Math.round((pengeluaranBulan / pemasukanBulan) * 10000) / 10000 : "";
  const totalSaldoBulan = Object.values(saldoBulan.value).reduce((a, b) => a + b, 0);
  const statusBulan = dummyBulan.has(key) ? "" : "Cocok";

  const ringkasanBulan = [[
    pemasukanBulan,
    pengeluaranBulan,
    netBulan,
    rasioBulan,
    saldoBulan.value.mandiri ?? 0,
    saldoBulan.value.gopay ?? 0,
    saldoBulan.value.seabank ?? 0,
    totalSaldoBulan,
    rowsBulan.filter((t) => t.arus === "Pemasukan" || t.arus === "Pengeluaran").length,
    label,
    statusBulan,
  ]];

  // Saldo berjalan dihitung ulang dari saldo awal agar tiap bulan berdiri sendiri.
  const saldoRun = Object.fromEntries(state.akun.map((a) => [a.id, a.saldoAwal]));
  const trxRowsBulan = [];
  for (const t of rowsBulan) {
    const akunId = METODE_AKUN[t.metode];
    if (mutasiDihitung(t)) {
      saldoRun[akunId] += t.tipe === "Masuk" ? t.nominal : -t.nominal;
    }
    const saldoTotal = Object.values(saldoRun).reduce((a, b) => a + b, 0);
    const arusHarian = t.arus === "Pemasukan" ? t.nominal : t.arus === "Pengeluaran" ? -t.nominal : 0;
    trxRowsBulan.push([
      t.tanggal,
      t.tipe,
      t.kategori,
      t.metode,
      t.keterangan,
      t.nominal,
      t.arus,
      AKUN_NAMA[akunId] ?? akunId,
      t.arus === "Pengeluaran" ? NEED_WANT[t.kategori] ?? "" : "",
      arusHarian,
      saldoRun[akunId],
      saldoTotal,
      monthKey(t.tanggal),
      monthLabel(monthKey(t.tanggal)),
      sumberLabel(t),
    ]);
  }

  // Kumulatif harian di-reset di awal bulan supaya grafik bulan ini tidak
  // mewarisi angka bulan sebelumnya.
  const datesBulan = [...new Set(rowsBulan.map((t) => t.tanggal))].sort();
  const harianBulan = [];
  let kumNetBulan = 0;
  let kumKeluarBulan = 0;
  for (const tanggal of datesBulan) {
    const rows = rowsBulan.filter((t) => t.tanggal === tanggal);
    const pemasukan = rows.filter((t) => t.arus === "Pemasukan").reduce((a, t) => a + t.nominal, 0);
    const pengeluaran = rows.filter((t) => t.arus === "Pengeluaran").reduce((a, t) => a + t.nominal, 0);
    const net = pemasukan - pengeluaran;
    kumNetBulan += net;
    kumKeluarBulan += pengeluaran;
    const saldoAkhir = trxRowsBulan.filter((r) => r[0] === tanggal).at(-1)[11];
    harianBulan.push([
      tanggal,
      monthKey(tanggal),
      monthLabel(monthKey(tanggal)),
      pemasukan,
      pengeluaran,
      net,
      net,
      kumNetBulan,
      kumKeluarBulan,
      saldoAkhir,
      rows.filter((t) => t.arus === "Pemasukan" || t.arus === "Pengeluaran").length,
      net > 0 ? "Surplus" : net < 0 ? "Defisit" : "Seimbang",
      rows.some((t) => t.sumber !== "dummy") ? "Asli" : "",
    ]);
  }

  dataPerBulan[sf] = { trx: trxRowsBulan, harian: harianBulan, ringkasan: ringkasanBulan };
}

/* ------------------------------------------------------------------ */
/* agregat bulanan + moving average + prediksi                         */
/* ------------------------------------------------------------------ */

const monthlyActual = new Map();
for (const key of bulanAktual) {
  const rows = trx.filter((t) => monthKey(t.tanggal) === key);
  monthlyActual.set(key, {
    pemasukan: rows.filter((t) => t.arus === "Pemasukan").reduce((a, t) => a + t.nominal, 0),
    pengeluaran: rows.filter((t) => t.arus === "Pengeluaran").reduce((a, t) => a + t.nominal, 0),
  });
}

// Dummy September khusus model prediksi Tableau, bukan transaksi nyata.
// Dipakai untuk melengkapi jendela 3 bulan terakhir (Sep–Okt–Nov) sesuai
// permintaan; tidak masuk Ringkasan, tidak dipakai rekonsiliasi saldo.
const DUMMY_MODEL_BULAN = "2026-09";
if (!monthlyActual.has(DUMMY_MODEL_BULAN)) {
  monthlyActual.set(DUMMY_MODEL_BULAN, { pemasukan: 1000000, pengeluaran: 720000 });
}
if (!bulanAktual.includes(DUMMY_MODEL_BULAN)) bulanAktual.push(DUMMY_MODEL_BULAN);
bulanAktual.sort();
const isDummyModel = (key) => key === DUMMY_MODEL_BULAN || dummyBulan.has(key);

// Target prediksi: bulan setelah bulan berjalan, tetapi minimal setelah bulan aktual terakhir.
const now = new Date();
const nowKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
const envTarget = process.env.TABLEAU_TARGET_BULAN;
const targetKey = envTarget && /^\d{4}-\d{2}$/.test(envTarget)
  ? envTarget
  : (monthDiff(bulanAktual.at(-1), nowKey) >= 0 ? addMonths(nowKey, 1) : addMonths(bulanAktual.at(-1), 1));

// Bulan aktual sebelum target, untuk model.
const actualBeforeTarget = bulanAktual.filter((k) => k < targetKey);
const windowKeys = actualBeforeTarget.slice(-3);
const forecastBase = windowKeys.map((k) => monthlyActual.get(k).pengeluaran);
const canForecast = forecastBase.length >= 2;
const forecastValue = canForecast ? Math.round(forecastBase.reduce((a, b) => a + b, 0) / forecastBase.length) : null;
const modelName = forecastBase.length >= 3 ? "MA3" : forecastBase.length === 2 ? "MA2" : "—";

// Arah prediksi: dibandingkan dengan bulan aktual terakhir sebelum target.
const lastActualKey = actualBeforeTarget.at(-1);
const lastActualExpense = lastActualKey ? monthlyActual.get(lastActualKey).pengeluaran : 0;
const selisihPrediksi = canForecast && lastActualExpense ? forecastValue - lastActualExpense : 0;
const arahPrediksi = selisihPrediksi > 0 ? "NAIK" : selisihPrediksi < 0 ? "TURUN" : "STABIL";
const persenPrediksi = lastActualExpense
  ? Math.round((Math.abs(selisihPrediksi) / lastActualExpense) * 10000) / 100
  : 0;
const persenPrediksiTeks = `${persenPrediksi.toFixed(2).replace(".", ",")}%`;
const arahPrediksiTeks = canForecast && lastActualKey
  ? `${arahPrediksi} ${rupiah(Math.abs(selisihPrediksi))} (${persenPrediksiTeks}) dibanding ${monthLabel(lastActualKey)}`
  : "Belum cukup data untuk menentukan arah";

// Model kedua: regresi linear pada jendela yang sama dengan moving average.
const regresi = canForecast ? linearRegression(forecastBase) : null;
const regresiValue = regresi ? Math.round(regresi.prediction) : null;
const regresiSelisih = regresiValue !== null && lastActualExpense ? regresiValue - lastActualExpense : 0;
const regresiArah = regresiSelisih > 0 ? "NAIK" : regresiSelisih < 0 ? "TURUN" : "STABIL";
const regresiPersen = lastActualExpense
  ? Math.round((Math.abs(regresiSelisih) / lastActualExpense) * 10000) / 100
  : 0;
const regresiPersenTeks = `${regresiPersen.toFixed(2).replace(".", ",")}%`;
const regresiArahTeks = regresiValue !== null && lastActualKey
  ? `${regresiArah} ${rupiah(Math.abs(regresiSelisih))} (${regresiPersenTeks}) dibanding ${monthLabel(lastActualKey)}`
  : "Belum cukup data untuk menentukan arah";
const regresiFittedByKey = regresi
  ? new Map(windowKeys.map((k, i) => [k, Math.round(regresi.fitted[i])]))
  : new Map();
const maMetrics = canForecast
  ? errorMetrics(forecastBase, forecastBase.map(() => forecastValue))
  : null;
const regresiMetrics = regresi ? errorMetrics(forecastBase, regresi.fitted) : null;
const slopeTeks = regresi
  ? regresi.slope >= 0
    ? `+ ${rupiah(Math.round(regresi.slope))}`
    : `− ${rupiah(Math.abs(Math.round(regresi.slope)))}`
  : "";
const persamaanRegresi = regresi
  ? `y = ${rupiah(Math.round(regresi.intercept))} ${slopeTeks} · t (t=0 di ${monthLabel(windowKeys[0])})`
  : "";
// Satu grafik perbandingan: 3 bulan aktual terakhir + bulan target yang diprediksi.
const trenPrediksiRows = [];
for (const k of windowKeys) {
  trenPrediksiRows.push([
    monthDate(k), monthLabel(k),
    monthlyActual.get(k).pengeluaran, "Aktual",
    trenPrediksiRows.length + 1, "",
  ]);
}
if (canForecast) {
  trenPrediksiRows.push([
    monthDate(targetKey), `${monthLabel(targetKey)} (prediksi MA3)`,
    forecastValue, "Prediksi", trenPrediksiRows.length + 1, arahPrediksiTeks,
  ]);
  if (regresiValue !== null) {
    trenPrediksiRows.push([
      monthDate(targetKey), `${monthLabel(targetKey)} (prediksi regresi)`,
      regresiValue, "Prediksi Regresi", trenPrediksiRows.length + 1, regresiArahTeks,
    ]);
  }
}

// Tabel perbandingan kedua model dipakai worksheet "Perbandingan Model".
const perbandinganModelRows = [];
if (canForecast && regresiValue !== null && maMetrics && regresiMetrics) {
  const signed = (n) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${rupiah(Math.abs(n))}`;
  const models = [
    {
      model: "MA3",
      prediksi: forecastValue,
      arah: arahPrediksi,
      selisih: selisihPrediksi,
      persen: persenPrediksiTeks,
      mae: maMetrics.mae,
      mape: maMetrics.mape,
      dasar: `Rata-rata ${modelName} (${windowKeys.map(monthLabel).join(", ")})`,
    },
    {
      model: "Regresi Linear",
      prediksi: regresiValue,
      arah: regresiArah,
      selisih: regresiSelisih,
      persen: regresiPersenTeks,
      mae: regresiMetrics.mae,
      mape: regresiMetrics.mape,
      dasar: persamaanRegresi,
    },
  ];
  const metriks = ["Prediksi", "Arah", "Selisih", "Persen", "MAE", "MAPE", "Dasar"];
  models.forEach((m, mi) => {
    metriks.forEach((metrik, idx) => {
      const nilai = {
        Prediksi: rupiah(m.prediksi),
        Arah: m.arah,
        Selisih: signed(m.selisih),
        Persen: m.persen,
        MAE: rupiah(m.mae),
        MAPE: `${m.mape.toFixed(2).replace(".", ",")}%`,
        Dasar: m.dasar,
      }[metrik];
      perbandinganModelRows.push([m.model, metrik, nilai, mi + 1, idx + 1]);
    });
  });
}

// Bulan yang ditampilkan: tiga bulan sebelum target sampai target, plus semua aktual.
const scaffoldKeys = new Set(bulanAktual);
for (let i = 3; i >= 0; i -= 1) scaffoldKeys.add(addMonths(targetKey, -i));
const allKeys = [...scaffoldKeys].sort();

const bulananRows = [];
const bulananTabelRows = [];
const kosongModel = ["", "", "", "", "", "", "", "", "", ""];

for (const key of allKeys) {
  const isActual = monthlyActual.has(key);
  const isTarget = key === targetKey;
  const label = monthLabel(key);
  const urut = Number(key.replace("-", ""));

  if (isActual) {
    const m = monthlyActual.get(key);
    const idx = actualBeforeTarget.indexOf(key);
    const win = idx < 0 ? [] : actualBeforeTarget.slice(Math.max(0, idx - 2), idx + 1).map((k) => monthlyActual.get(k).pengeluaran);
    const ma = win.length >= 2 ? Math.round(win.reduce((a, b) => a + b, 0) / win.length) : "";
    const catatanMa = ma === "" ? "Butuh minimal 2 bulan untuk moving average" : `MA${win.length} dari ${win.length} bulan terakhir`;
    // Garis MA butuh minimal dua titik agar terlihat di Tableau. Bulan pertama
    // memakai pengeluaran bulan itu sendiri sebagai baseline MA1; MA ketat
    // (MA2/MA3) tetap tersimpan di kolom MA untuk KPI dan catatan.
    const maChart = ma === "" ? m.pengeluaran : ma;
    const catatanGaris = ma === "" ? "MA1 baseline (1 bulan) — titik awal garis; MA2 mulai bulan berikutnya" : catatanMa;
    const regresiFit = regresiFittedByKey.get(key) ?? "";
    bulananRows.push([
      monthDate(key), label, key, urut,
      m.pemasukan, m.pengeluaran, m.pemasukan - m.pengeluaran,
      ma, maChart, ma === "" ? 0 : win.length,
      "", m.pengeluaran, "",
      "Aktual", "Aktual",
      catatanGaris,
      "Tidak",
      isDummyModel(key) ? "" : "Asli",
      regresiFit, regresiFit, "", "", "", "", "", "", "", "",
    ]);
    bulananTabelRows.push([monthDate(key), label, "Pengeluaran", m.pengeluaran, urut, 1, "Aktual"]);
    bulananTabelRows.push([
      monthDate(key), label, "Moving Average", maChart, urut, 2,
      ma === "" ? "Aktual (MA1 baseline)" : "Aktual",
    ]);
  } else if (isTarget) {
    const status = canForecast ? `Prediksi ${modelName}` : "Belum cukup data";
    const catatan = canForecast
      ? `Rata-rata ${modelName} dari ${windowKeys.map(monthLabel).join(", ")}`
      : `Data aktual sebelum ${label} hanya ${actualBeforeTarget.length} bulan; minimal 2 bulan.`;
    bulananRows.push([
      monthDate(key), label, key, urut,
      "", "", "", "", forecastValue ?? "", 0,
      forecastValue ?? "", forecastValue ?? "", canForecast ? rupiah(forecastValue) : "Belum cukup data",
      status, canForecast ? "Prediksi" : "Belum cukup data", catatan,
      "Ya",
      "Prediksi",
      "",
      regresiValue ?? "",
      regresiValue ?? "",
      regresiValue !== null ? rupiah(regresiValue) : "Belum cukup data",
      regresiValue !== null ? "Prediksi Regresi" : "Belum cukup data",
      regresiValue !== null ? persamaanRegresi : "",
      maMetrics ? maMetrics.mae : "",
      maMetrics ? Math.round((maMetrics.mape / 100) * 10000) / 10000 : "",
      regresiMetrics ? regresiMetrics.mae : "",
      regresiMetrics ? Math.round((regresiMetrics.mape / 100) * 10000) / 10000 : "",
    ]);
    bulananTabelRows.push([
      monthDate(key), label, "Prediksi", forecastValue ?? "", urut, 3, status,
    ]);
  } else {
    bulananRows.push([
      monthDate(key), label, key, urut,
      "", "", "", "", "", 0, "", "", "",
      "Tidak ada data", "Tidak ada data",
      "Bulan ini tidak memiliki data pada sumber",
      "Tidak",
      "—",
      ...kosongModel,
    ]);
    bulananTabelRows.push([monthDate(key), label, "Pengeluaran", "", urut, 1, "Tidak ada data"]);
  }
}

/* ------------------------------------------------------------------ */
/* tabungan & target                                                   */
/* ------------------------------------------------------------------ */

const tabunganRows = state.targets.map((t) => {
  const terkumpul = t.alokasi
    .filter((a) => !referensiAsOf || a.tanggal <= referensiAsOf)
    .reduce((sum, a) => sum + a.nominal, 0);
  const pct = t.target > 0 ? (terkumpul / t.target) * 100 : 0;
  const pctTeks = `${pct.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
  return [
    t.nama,
    t.target,
    terkumpul,
    Math.max(0, t.target - terkumpul),
    Math.round(pct * 100) / 100,
    pctTeks,
    t.deadline,
    t.alokasi.length,
  ];
});

/* ------------------------------------------------------------------ */
/* tulis                                                               */
/* ------------------------------------------------------------------ */

fs.mkdirSync(OUT_DIR, { recursive: true });
console.log(`\nMenulis ke ${OUT_DIR}`);

writeCsv(
  "transaksi.csv",
  ["Tanggal", "Tipe", "Kategori", "Metode", "Keterangan", "Nominal", "Arus", "Akun", "Jenis", "ArusHarian", "SaldoAkun", "SaldoTotal", "Bulan", "BulanLabel", "SumberData"],
  transaksiRows,
);

writeCsv(
  "harian.csv",
  ["Tanggal", "Bulan", "BulanLabel", "Pemasukan", "Pengeluaran", "Net", "ArusHarian", "KumulatifNet", "KumulatifPengeluaran", "SaldoTotalAkhir", "JumlahTransaksi", "StatusHarian", "SumberData"],
  harian,
);

writeCsv(
  "ringkasan.csv",
  ["Pemasukan", "Pengeluaran", "Net", "Rasio", "SaldoMandiri", "SaldoGoPay", "SaldoSeaBank", "SaldoTotal", "JumlahTransaksi", "Periode", "StatusRekonsiliasi"],
  ringkasanRows,
);

// CSV khusus per bulan dipakai oleh dua dashboard Ringkasan yang terpisah.
const HEADER_TRX = ["Tanggal", "Tipe", "Kategori", "Metode", "Keterangan", "Nominal", "Arus", "Akun", "Jenis", "ArusHarian", "SaldoAkun", "SaldoTotal", "Bulan", "BulanLabel", "SumberData"];
const HEADER_HARIAN = ["Tanggal", "Bulan", "BulanLabel", "Pemasukan", "Pengeluaran", "Net", "ArusHarian", "KumulatifNet", "KumulatifPengeluaran", "SaldoTotalAkhir", "JumlahTransaksi", "StatusHarian", "SumberData"];
const HEADER_RINGKASAN = ["Pemasukan", "Pengeluaran", "Net", "Rasio", "SaldoMandiri", "SaldoGoPay", "SaldoSeaBank", "SaldoTotal", "JumlahTransaksi", "Periode", "StatusRekonsiliasi"];
for (const [sf, d] of Object.entries(dataPerBulan)) {
  writeCsv(`transaksi_${sf}.csv`, HEADER_TRX, d.trx);
  writeCsv(`harian_${sf}.csv`, HEADER_HARIAN, d.harian);
  writeCsv(`ringkasan_${sf}.csv`, HEADER_RINGKASAN, d.ringkasan);
}

writeCsv(
  "saldo_akun.csv",
  ["Akun", "SaldoAwal", "Masuk", "Keluar", "SaldoAkhir", "SaldoAcuan", "Selisih", "Status"],
  saldoRows,
);

const saldoTabelRows = [];
state.akun.forEach((a, i) => {
  const selisih = a.saldoAcuan === undefined ? "" : ref.value[a.id] - a.saldoAcuan;
  const status = a.saldoAcuan === undefined ? "Tanpa acuan" : selisih === 0 ? "Cocok" : "Selisih";
  saldoTabelRows.push([a.nama, "Saldo Awal", a.saldoAwal, status, i + 1, 1]);
  saldoTabelRows.push([a.nama, "Masuk", ref.masuk[a.id], status, i + 1, 2]);
  saldoTabelRows.push([a.nama, "Keluar", ref.keluar[a.id], status, i + 1, 3]);
  saldoTabelRows.push([a.nama, "Saldo Akhir", ref.value[a.id], status, i + 1, 4]);
  saldoTabelRows.push([a.nama, "Selisih", selisih, status, i + 1, 5]);
});
writeCsv(
  "saldo_akun_tabel.csv",
  ["Akun", "Metrik", "Nilai", "Status", "UrutanAkun", "UrutanMetrik"],
  saldoTabelRows,
);

writeCsv(
  "bulanan.csv",
  ["Bulan", "BulanLabel", "BulanKey", "Urutan", "Pemasukan", "Pengeluaran", "Net", "MA", "MAChart", "NBulanMA", "Prediksi", "NilaiGrafik", "PrediksiTeks", "Status", "JenisNilai", "Catatan", "Target", "SumberData", "Regresi", "RegresiGaris", "PrediksiRegresi", "PrediksiRegresiTeks", "StatusRegresi", "CatatanRegresi", "MAE_MA", "MAPE_MA", "MAE_Regresi", "MAPE_Regresi"],
  bulananRows,
);

writeCsv(
  "bulanan_tabel.csv",
  ["Bulan", "BulanLabel", "Metrik", "Nilai", "UrutanBulan", "UrutanMetrik", "Status"],
  bulananTabelRows,
);

writeCsv(
  "tren_prediksi.csv",
  ["Bulan", "Label", "Nilai", "Jenis", "Urutan", "Teks"],
  trenPrediksiRows,
);

writeCsv(
  "perbandingan_model_tabel.csv",
  ["Model", "Metrik", "NilaiTeks", "UrutanModel", "UrutanMetrik"],
  perbandinganModelRows,
);

writeCsv(
  "target_tabungan.csv",
  ["NamaTarget", "Target", "Terkumpul", "Sisa", "Persentase", "PersentaseTeks", "Deadline", "JumlahAlokasi"],
  tabunganRows,
);

/* ------------------------------------------------------------------ */
/* verifikasi                                                          */
/* ------------------------------------------------------------------ */

console.log("\nVerifikasi angka:");
console.log(`  Pemasukan          ${rupiah(totalPemasukan)}`);
console.log(`  Pengeluaran        ${rupiah(totalPengeluaran)}`);
console.log(`  Selisih            ${rupiah(net)}`);
console.log(`  Rasio              ${rasio === "" ? "-" : (rasio * 100).toFixed(2) + "%"}`);
for (const a of state.akun) {
  console.log(`  Saldo ${a.nama.padEnd(14)} ${rupiah(ref.value[a.id])} (acuan ${a.saldoAcuan === undefined ? "-" : rupiah(a.saldoAcuan)})`);
}
console.log(`  Total saldo        ${rupiah(totalSaldo)} (per ${referensiAsOf || "tanggal akhir"})`);
console.log(`  Rekonsiliasi       ${saldoCocok ? "semua cocok" : "ADA SELISIH"}`);
console.log(`  Baris tambahan     ${trx.filter((t) => t.sumber === "dummy").length} (${[...dummyBulan].map(monthLabel).join(", ") || "-"})`);
console.log("\nRingkasan per bulan (dashboard dipisah):");
for (const key of bulanDashboard) {
  const sf = sfBulan(key);
  const r = dataPerBulan[sf].ringkasan[0];
  console.log(`  ${monthLabel(key).padEnd(9)} masuk ${rupiah(r[0])} · keluar ${rupiah(r[1])} · net ${rupiah(r[2])} · saldo ${rupiah(r[7])} · ${r[10]}`);
}
for (const t of state.targets) {
  const row = tabunganRows.find((r) => r[0] === t.nama);
  console.log(`  Tabungan ${t.nama.padEnd(11)} ${rupiah(row[2])} / ${rupiah(row[1])} (${row[5]})`);
}
console.log(`\nModel prediksi:`);
console.log(`  Bulan target       ${monthLabel(targetKey)}`);
console.log(`  Bulan aktual       ${bulanAktual.map(monthLabel).join(", ") || "-"}`);
console.log(`  Jendela model      ${windowKeys.map(monthLabel).join(", ") || "-"} (${forecastBase.length} bulan)`);
console.log(`  Prediksi MA        ${canForecast ? `${modelName} = ${rupiah(forecastValue)}` : "belum cukup data (minimal 2 bulan)"}`);
console.log(`  Arah MA            ${canForecast ? `${arahPrediksi} ${rupiah(Math.abs(selisihPrediksi))} (${persenPrediksiTeks}) vs ${monthLabel(lastActualKey)}` : "-"}`);
console.log(`  Prediksi regresi   ${regresiValue !== null ? `${rupiah(regresiValue)} · ${persamaanRegresi}` : "-"}`);
console.log(`  Arah regresi       ${regresiValue !== null ? `${regresiArahTeks}` : "-"}`);
console.log(`  Error in-sample    MA3 MAE ${maMetrics ? rupiah(maMetrics.mae) : "-"} / MAPE ${maMetrics ? `${maMetrics.mape.toFixed(2)}%` : "-"} · regresi MAE ${regresiMetrics ? rupiah(regresiMetrics.mae) : "-"} / MAPE ${regresiMetrics ? `${regresiMetrics.mape.toFixed(2)}%` : "-"}`);

if (!saldoCocok) {
  console.warn("\nPERINGATAN: saldo tidak cocok dengan saldo acuan. Periksa data sebelum memakai workbook.");
  process.exitCode = 2;
}
