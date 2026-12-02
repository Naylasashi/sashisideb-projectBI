# SASHI SIDE B

**PERSONAL FINANCE ARCHIEVE** — arsip keuangan pribadi untuk mencatat transaksi,
memantau saldo, mengelola target tabungan, menyusun anggaran, dan membandingkan dua
metode prediksi pengeluaran.

Aplikasi web ini adalah deliverable utama Proyek Kecerdasan Bisnis Semester 5.
Workbook Tableau disertakan sebagai artefak statis terpisah dan tidak terhubung ke
aplikasi.

## Menjalankan

```bash
npm install
npm run dev
```

Buka alamat yang ditampilkan Vite (default `http://localhost:5173`). Build produksi:

```bash
npm run build
npm run preview
```

## Halaman

| Route | Isi |
| --- | --- |
| `#/welcome` | Halaman awal: ringkasan aplikasi dan tombol masuk ke dashboard |
| `#/dashboard` | Ringkasan arus kas, saldo, kategori, dan transaksi bulan terpilih |
| `#/transaksi` | Pencarian, filter, tambah/edit/hapus, ekspor CSV, dan impor CSV |
| `#/tabungan` | Target tabungan, alokasi nyata, kekurangan, dan rencana pencapaian |
| `#/prediksi` | Moving average dan regresi linear, grafik, serta uji akurasi |
| `#/optimasi` | Porsi anggaran per kategori, batas potong, dan uji alokasi |
| `#/adaptif` | Rencana dana saat pengeluaran tak terduga, terpisah dari Optimasi |
| `#/audit` | Rekonsiliasi saldo, identitas arus kas, duplikat, ekspor JSON, reset |
| `#/profil` | Data diri dan foto profil |

Halaman awal tidak memaksa profil. Data diri hanya diubah di halaman **Profil**,
yang dapat dibuka dari menu atau avatar di header.

## Fitur utama

### Dashboard

KPI pemasukan, pengeluaran, saldo tiap akun, total saldo, tabungan, dan progres
target. Dilengkapi kartu arus kas harian, donut kategori, klasifikasi
Kebutuhan/Keinginan yang dapat diubah, grafik harian, grafik kumulatif, dan tabel
transaksi.

### Transaksi

Pencarian, filter tipe/arus/kategori/metode/tanggal, pengurutan, ekspor CSV sesuai
filter, tambah manual, edit, hapus, dan impor CSV bulanan. Duplikat dilewati otomatis.

### Target Tabungan

Target, tenggat, alokasi nyata, kekurangan, persentase, kebutuhan per bulan dan per
hari, selisih terhadap surplus rata-rata, serta estimasi tanggal tercapai. Hanya
alokasi yang benar-benar dicatat yang dihitung; saldo rekening tidak dianggap
tabungan.

### Prediksi

Dua metode dihitung dari data yang sama:

- **Moving average** — rata-rata 2–3 bulan terakhir.
- **Regresi linear** — garis tren kuadrat terkecil diteruskan satu bulan ke depan.

Secara normal model memprediksi bulan setelah data terakhir. Bila data terakhir
adalah Desember, Desember dipakai sebagai bulan uji: model dilatih dari bulan-bulan
sebelumnya, lalu selisih absolut dan persentase error dibandingkan dengan
pengeluaran aktual Desember. Metode dengan error terkecil ditandai lebih akurat.
Data awal menyertakan Desember Rp940.000 sebagai bulan uji; moving average
(Rp880.000) unggul dengan selisih Rp60.000 (6,38%) dibanding regresi linear
(Rp1.120.000) dengan selisih Rp180.000 (19,15%). Bila aktual bulan target belum ada,
halaman menampilkan status menunggu dan perbandingan muncul otomatis setelah
transaksi bulan tersebut dicatat.

### Optimasi

Dimulai dari porsi anggaran per kategori, lalu dikonversi ke rupiah. Target tabungan
disisihkan lebih dulu, sehingga porsi yang dapat dibelanjakan adalah
`100% − target tabungan`. Tersedia tombol porsi aktual, bagi rata, dan penyeimbang
pembulatan. Model memotong kategori keinginan secara proporsional tanpa menyentuh
kebutuhan. Grafik menampilkan anggaran, aktual, dan hasil sesudah optimasi.

### Adaptif

Halaman terpisah untuk pengeluaran tak terduga. Urutan pendanaan: surplus optimasi →
keinginan yang ditunda → setoran tabungan yang ditunda → tambahan dana bila masih
kurang. Setiap langkah menampilkan nominal, batang tertutup, dan status. Tidak ada
transaksi yang diubah.

### Audit & Rekonsiliasi

Kecocokan saldo per akun, identitas arus kas, pemeriksaan duplikat, baris
penyesuaian, ekspor JSON, dan reset data. Reset mempertahankan profil dan foto.

## Data

Data utama berasal dari `keuangan-oktober.pdf`: 65 transaksi Oktober 2026. Satu
setoran tunai Rp600.000 dipecah menjadi Rp400.000 dana titipan dan Rp200.000 uang
jajan. Tujuh baris penyesuaian rekonsiliasi ditambahkan agar saldo tiap akun cocok
dengan rekening; baris ini memengaruhi saldo, bukan pemasukan/pengeluaran.

Angka acuan Oktober 2026:

| Pos | Nilai |
| --- | ---: |
| Pemasukan | Rp1.000.000 |
| Pengeluaran | Rp960.000 |
| Selisih bulan | +Rp40.000 |
| Rasio pengeluaran | 96% |
| Total saldo | Rp187.755 |
| Tabungan | Rp357.944 dari target Rp4.000.000 (8,95%) |

| Akun | Saldo awal | Masuk | Keluar | Saldo akhir |
| --- | ---: | ---: | ---: | ---: |
| Bank Mandiri | Rp170.734 | Rp1.462.000 | Rp1.544.979 | Rp87.755 |
| GoPay | Rp0 | Rp1.278.479 | Rp1.178.479 | Rp100.000 |
| SeaBank | Rp1.203 | Rp393.097 | Rp394.300 | Rp0 |

September 2026 (12 baris), November 2026 (15 baris), dan Desember 2026 (12 baris)
adalah data pendukung model, bukan transaksi dari PDF. September dan November dipakai
agar moving average dan regresi linear memiliki riwayat tiga bulan; Desember dipakai
sebagai bulan uji sehingga akurasi kedua metode bisa dibandingkan dengan aktual.
September tidak menggeser saldo acuan Oktober; November dan Desember berada setelah
bulan asli pertama sehingga tetap ikut mutasi saldo.

State lama di `localStorage` dimigrasikan otomatis: sumber data lama dinormalisasi
ke `pendukung`, dan data pendukung September/Desember dilengkapi per bulan bila belum
ada. Kunci penyimpanan tetap `pfd.state.v3`.

## Format impor CSV

```csv
Tanggal,Tipe Transaksi,Kategori,Metode Pembayaran,Keterangan,Nominal
2026-11-02,Keluar,Konsumsi,Qriss Gopay,Makan siang,18000
```

- Tanggal: `YYYY-MM-DD`, `DD/MM/YYYY`, atau `DD NamaBulan YYYY`.
- Tipe Transaksi: `Masuk` atau `Keluar`.
- Metode Pembayaran: `Cash Mandiri`, `TF Bank Mandiri`, `GoPay`, `Qriss Gopay`,
  `SeaBank`, `TF Bank Seabank`.
- Kategori `Transfer Internal`, `Dana Titipan`, dan `Penyesuaian Rekonsiliasi` tidak
  dihitung sebagai pemasukan/pengeluaran.
- Nominal boleh memakai `18.000`, `18,000`, atau `Rp18.000`.

Template dapat diunduh dari halaman Transaksi.

## Teknologi dan penyimpanan

React 19 + TypeScript + Vite + Tailwind CSS v4 + Recharts. Seluruh data disimpan di
`localStorage` peramban; tidak ada server, akun, atau pengiriman data. Profil dan foto
juga tersimpan lokal dan tetap bertahan saat data finansial di-reset.

## Deploy gratis ke Vercel

1. Buat repositori Git lokal dan commit seluruh berkas:

   ```bash
   git init
   git add .
   git commit -m "SASHI SIDE B - personal finance archive"
   ```

2. Buat repositori kosong di GitHub, lalu hubungkan dan push:

   ```bash
   git branch -M main
   git remote add origin https://github.com/USERNAME/NAMA-REPO.git
   git push -u origin main
   ```

3. Buka [vercel.com](https://vercel.com), pilih **Add New → Project**, lalu impor
   repositori GitHub tersebut.
4. Vercel mendeteksi Vite. Pastikan:
   - Framework Preset: **Vite**
   - Build Command: **`npm run build`**
   - Output Directory: **`dist`**
5. Klik **Deploy**. Setiap push ke `main` akan memperbarui situs secara otomatis.

Aplikasi memakai routing hash (`#/prediksi`, dan seterusnya), sehingga tidak
memerlukan rewrite server tambahan.

## Artefak Tableau

Workbook Tableau adalah artefak terpisah untuk melihat data secara statis. Ia tidak
berbagi state dengan aplikasi web dan tidak menerima input transaksi.

| Berkas | Isi |
| --- | --- |
| `tableau/Personal-Finance-Dashboard.twbx` | Paket siap buka beserta CSV di dalamnya |
| `tableau/Personal-Finance-Dashboard.twb` | Versi yang membaca `tableau/data/` |
| `tableau/data/*.csv` | Berkas CSV hasil ekspor data aplikasi |

Membangun ulang artefak:

```bash
node tools/build-tableau-data.mjs
node tools/build-tableau-workbook.mjs
node tools/build-tableau-workbook.mjs --packaged
```

Angka acuan yang harus muncul di **Ringkasan Oktober 2026**: pemasukan
Rp1.000.000, pengeluaran Rp960.000, selisih +Rp40.000, total saldo Rp187.755,
progres tabungan 8,95%, dan status rekonsiliasi cocok. Dashboard prediksi memuat MA3
Rp880.000 (turun Rp80.000 atau 8,33% dari November) dan regresi linear Rp1.120.000
(naik Rp160.000 atau 16,67%). Prediksi bukan laporan keuangan dan tidak menimpa angka
aktual.

## Struktur

```
src/
  data/seed.ts          data awal Oktober + data pendukung September/November + akun
  lib/calc.ts           saldo, ringkasan, seri harian/kumulatif, duplikat
  lib/store.tsx         state global, persistensi, migrasi, profil
  lib/csv.ts            parser, validasi, dedupe, ekspor, template
  lib/image.ts          kompresi foto profil menjadi JPEG data URL
  lib/optimize.ts       model optimasi alokasi pengeluaran
  lib/budget.ts         porsi anggaran + rencana dana adaptif
  lib/goal.ts           kebutuhan tabungan per hari/bulan + estimasi tanggal
  lib/predict.ts        moving average, regresi linear, uji akurasi
  components/           Layout, ui, charts, TransactionTable, Profile
  pages/                Welcome, Dashboard, Transactions, Savings, Predict,
                        Optimize, Adaptive, Audit, ProfilePage
tools/                  generator data/workbook Tableau + panduan PDF
docs/                   Panduan-Personal-Finance-Dashboard.pdf
tableau/                workbook dan CSV artefak terpisah
```

Panduan penggunaan lengkap tersedia di
`docs/Panduan-Personal-Finance-Dashboard.pdf`.
