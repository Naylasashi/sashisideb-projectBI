# SASHI SIDE B

**PERSONAL FINANCE ARCHIEVE** — arsip keuangan pribadi untuk mencatat transaksi,
memantau saldo, mengelola target tabungan, menyusun anggaran, membandingkan dua
metode prediksi pengeluaran, dan menyimulasikan pengeluaran tak terduga.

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
| `#/prediksi` | Prediksi moving average dan regresi linear untuk bulan berikutnya |
| `#/optimasi` | Porsi anggaran per kategori, batas potong, dan uji alokasi |
| `#/adaptability` | Simulasi pengeluaran tak terduga dan preview penyesuaian Optimasi |
| `#/audit` | Rekonsiliasi saldo, identitas arus kas, duplikat, ekspor JSON, reset |
| `#/profil` | Data diri dan foto profil |

Halaman awal tidak memaksa profil. Data diri hanya diubah di halaman **Profil**,
yang dapat dibuka dari menu atau avatar di header.

## Fitur utama

### Dashboard

KPI pemasukan, pengeluaran, saldo tiap akun, total saldo, tabungan, dan progres
target. Dilengkapi kartu arus kas harian, donut kategori, klasifikasi
Kebutuhan/Keinginan yang dapat diubah, grafik harian, grafik kumulatif, tabel
transaksi, dan **jembatan saldo** (`saldo awal + pemasukan − pengeluaran + transfer
neto + titipan neto = saldo akhir`). Semua angka keuangan dihitung dari transaksi
yang tercatat pada bulan yang dipilih.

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

Kedua metode dilatih dari seluruh bulan yang sudah punya data, lalu memprediksi
bulan setelah data terakhir. Halaman ini hanya menampilkan hasil prediksi: tidak ada
perbandingan dengan aktual, skor error, atau penilaian metode mana yang lebih akurat.
Dengan data September–November 2026, moving average menghasilkan Rp880.000 dan
regresi linear Rp1.120.000 untuk Desember 2026. Keduanya adalah estimasi, bukan
laporan keuangan.

### Optimasi

Dimulai dari porsi anggaran per kategori, lalu dikonversi ke rupiah. Target tabungan
disisihkan lebih dulu, sehingga porsi yang dapat dibelanjakan adalah
`100% − target tabungan`. Tersedia tombol porsi aktual, bagi rata, dan penyeimbang
pembulatan. Model memotong kategori keinginan secara proporsional tanpa menyentuh
kebutuhan. Grafik menampilkan anggaran, aktual, dan hasil sesudah optimasi.
Pengaturan target, batas potong, dan perubahan pemasukan disimpan otomatis agar
Adaptability memakai basis yang sama.

### Adaptability

Model ketiga setelah Prediksi dan Optimasi. Halaman ini membaca konfigurasi Optimasi
(target tabungan, batas potong keinginan, perubahan pemasukan) secara **read-only**,
lalu menguji satu skenario pengeluaran tak terduga berisi nama, nominal, kategori,
deskripsi, dan periode opsional.

Saat belum ada skenario, halaman berada di mode normal tanpa kartu simulasi. Setelah
skenario ditambahkan, muncul dua kartu: **Detail pengeluaran tak terduga** dan
**Preview Adaptasi Optimasi**. Preview menampilkan perbandingan sebelum/sesudah untuk
pengeluaran, tabungan bersih, dan rasio; komposisi dana; penyesuaian target tabungan;
perkiraan saldo akhir (saldo aktual dikurangi nominal simulasi); serta rekomendasi
prioritas:

1. Pakai surplus di atas target tabungan.
2. Tunda pengeluaran keinginan yang masih tersisa.
3. Tunda setoran tabungan tanpa menghapus target.
4. Cari tambahan dana bila tiga langkah sebelumnya belum cukup.

Simulasi hanya pratinjau: tidak mengubah konfigurasi Optimasi, tidak membuat transaksi,
tidak menggeser saldo/riwayat, dan tidak diterapkan otomatis. Membatalkan atau
mengembalikan ke mode normal menghapus seluruh kartu simulasi.

### Audit & Rekonsiliasi

Kecocokan saldo per akun, identitas arus kas, pemeriksaan duplikat, ekspor JSON,
dan reset data. Reset mempertahankan profil dan foto.

## Data

Data utama berasal dari `keuangan-oktober.pdf`: 65 baris transaksi Oktober 2026.
Satu setoran tunai Rp600.000 dipecah menjadi Rp400.000 dana titipan dan Rp200.000
uang jajan sesuai klarifikasi. Baris non-transfer dipertahankan utuh; transfer
internal antar rekening diringkas menjadi pasangan seimbang (keluar = masuk) agar
saldo tidak bertambah tanpa sumber dana. Tidak ada baris penyesuaian rekonsiliasi
buatan.

Angka acuan Oktober 2026 (dari transaksi yang tercatat):

| Pos | Nilai |
| --- | ---: |
| Pemasukan | Rp1.000.000 |
| Pengeluaran | Rp960.000 |
| Selisih bulan | +Rp40.000 |
| Rasio pengeluaran | 96% |
| Total saldo | Rp211.937 |
| Target tabungan | Rp4.000.000 (alokasi Rp300.000, 7,5%) |

| Akun | Saldo awal | Masuk | Keluar | Saldo akhir |
| --- | ---: | ---: | ---: | ---: |
| Bank Mandiri | Rp170.734 | Rp1.397.000 | Rp1.382.465 | Rp185.269 |
| GoPay | Rp0 | Rp703.000 | Rp690.535 | Rp12.465 |
| SeaBank | Rp1.203 | Rp370.000 | Rp357.000 | Rp14.203 |

September 2026 (12 baris) menjadi saldo awal yang tercatat, sedangkan November 2026
(15 baris) dipakai sebagai riwayat tambahan untuk moving average dan regresi linear.
Pemasukan dan pengeluaran November ikut menggeser saldo dari Oktober ke November.
Desember tidak diisi karena catatan bulan tersebut belum selesai dan tidak dipakai
sebagai uji akurasi. Transfer internal selalu berpasangan (keluar = masuk) sehingga
tidak menambah saldo.

State lama di `localStorage` dimigrasikan otomatis: transfer internal lama yang tidak
berpasangan diganti dengan transfer berpasangan, saldo acuan akun diselaraskan, data
September dilengkapi per bulan bila belum ada, baris Desember 2026 sisa uji
(manual/impor/seed lama) dibuang agar dashboard tidak membuka Desember dan target
prediksi tetap Desember 2026, dan baris penyesuaian rekonsiliasi bawaan seed
(`adj-*`) dihapus. Alokasi contoh
`alok-001` juga dibuang, lalu target tabungan bawaan diisi alokasi Rp300.000 tanpa
catatan. Transaksi manual atau impor tetap dipertahankan. Kunci penyimpanan tetap
`pfd.state.v3`; konfigurasi Optimasi disimpan di `state.optimize`.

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
Rp1.000.000, pengeluaran Rp960.000, selisih +Rp40.000, total saldo Rp211.937,
progres tabungan 7,5% (alokasi Rp300.000 dari target Rp4.000.000), dan status
rekonsiliasi cocok.
Prediksi menampilkan MA Rp880.000 dan regresi linear Rp1.120.000 untuk Desember 2026
sebagai estimasi (belum dibandingkan dengan aktual).

## Struktur

```
src/
  data/seed.ts          data awal September–November + akun
  lib/calc.ts           saldo, ringkasan, seri harian/kumulatif, duplikat
  lib/store.tsx         state global, persistensi, migrasi, profil
  lib/csv.ts            parser, validasi, dedupe, ekspor, template
  lib/image.ts          kompresi foto profil menjadi JPEG data URL
  lib/optimize.ts       model optimasi alokasi pengeluaran
  lib/budget.ts         porsi anggaran + rencana dana Adaptability
  lib/goal.ts           kebutuhan tabungan per hari/bulan + estimasi tanggal
  lib/predict.ts        moving average dan regresi linear untuk prediksi
  components/           Layout, ui, charts, TransactionTable, Profile
  pages/                Welcome, Dashboard, Transactions, Savings, Predict,
                        Optimize, Adaptability, Audit, ProfilePage
tools/                  generator data/workbook Tableau + panduan PDF
docs/                   Panduan-Personal-Finance-Dashboard.pdf
tableau/                workbook dan CSV artefak terpisah
```

Panduan penggunaan lengkap tersedia di
`docs/Panduan-Personal-Finance-Dashboard.pdf`.
