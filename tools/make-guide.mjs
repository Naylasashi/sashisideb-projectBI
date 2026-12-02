import PDFDocument from "pdfkit";
import fs from "node:fs";
import path from "node:path";

const OUT = path.resolve("docs", "Panduan-Personal-Finance-Dashboard.pdf");
fs.mkdirSync(path.dirname(OUT), { recursive: true });

/* Palet mengikuti identitas SASHI SIDE B: krem, charcoal, navy, marun, burnt, mustard. */
const C = {
  ink: "#241f1c",
  body: "#584a40",
  muted: "#766657",
  faint: "#a29380",
  line: "#ded1ba",
  teal: "#c15a2b", // aksen burnt orange
  tealSoft: "#fbf1e5",
  emerald: "#6f7b3a", // olive
  emeraldSoft: "#eef0e0",
  amber: "#ab8417", // kuning kusam
  amberSoft: "#faf4dd",
  rose: "#7b2434", // burgundy
  roseSoft: "#f7e9ec",
  sky: "#355a75", // navy
  skySoft: "#e9eef2",
  slateSoft: "#f3ecdd",
  white: "#fdfaf3", // putih tulang
};

const doc = new PDFDocument({
  size: "A4",
  margins: { top: 52, bottom: 58, left: 54, right: 54 },
  bufferPages: true,
  info: {
    Title: "SASHI SIDE B - Panduan Penggunaan",
    Author: "Proyek Kecerdasan Bisnis - Semester 5",
    Subject: "Halaman awal, profil, input data, model optimasi, adaptif, dan prediksi dua metode",
    Keywords: "SASHI SIDE B, personal finance archieve, keuangan pribadi, panduan, optimasi, prediksi",
  },
});

const stream = fs.createWriteStream(OUT);
doc.pipe(stream);

const X = () => doc.page.margins.left;
const W = () => doc.page.width - doc.page.margins.left - doc.page.margins.right;
const BOTTOM = () => doc.page.height - doc.page.margins.bottom;

let cursor = doc.page.margins.top;
let pageIndex = 1;

function newPage() {
  doc.addPage();
  pageIndex += 1;
  cursor = doc.page.margins.top;
}

function ensure(h) {
  if (cursor + h > BOTTOM()) newPage();
}

function text(str, opts = {}) {
  const {
    size = 9.6,
    font = "Helvetica",
    color = C.body,
    gap = 2.6,
    after = 6,
    indent = 0,
    width = W() - indent,
  } = opts;
  doc.font(font).fontSize(size).fillColor(color);
  const h = doc.heightOfString(str, { width, lineGap: gap });
  ensure(h);
  doc.text(str, X() + indent, cursor, { width, lineGap: gap });
  cursor = doc.y + after;
}

function bulletList(items, opts = {}) {
  const { size = 9.6, indent = 4, after = 0 } = opts;
  for (const item of items) {
    const label = typeof item === "string" ? null : item.label;
    const body = typeof item === "string" ? item : item.text;
    ensure(14);
    doc.font("Helvetica-Bold").fontSize(size).fillColor(C.ink);
    doc.circle(X() + indent + 2.4, cursor + 4.6, 1.6).fill(C.teal);
    const bx = X() + indent + 12;
    const bw = W() - indent - 12;
    if (label) {
      doc.font("Helvetica-Bold").fontSize(size);
      const lh = doc.heightOfString(label, { width: bw, lineGap: 2.4 });
      doc.font("Helvetica").fontSize(size);
      const bh = doc.heightOfString(body, { width: bw, lineGap: 2.4 });
      ensure(lh + bh + 6);
      doc.font("Helvetica-Bold").fontSize(size).fillColor(C.ink);
      doc.text(label, bx, cursor, { width: bw, lineGap: 2.4 });
      cursor = doc.y;
      doc.font("Helvetica").fontSize(size).fillColor(C.body);
      doc.text(body, bx, cursor, { width: bw, lineGap: 2.4 });
      cursor = doc.y + 3.5;
    } else {
      doc.font("Helvetica").fontSize(size).fillColor(C.body);
      const bh = doc.heightOfString(body, { width: bw, lineGap: 2.4 });
      doc.text(body, bx, cursor, { width: bw, lineGap: 2.4 });
      cursor = doc.y + 3.5;
    }
  }
  cursor += after;
}

function section(number, title) {
  ensure(96);
  cursor += 8;
  doc.font("Helvetica-Bold").fontSize(8).fillColor(C.teal);
  doc.text(`BAGIAN ${number}`, X(), cursor, { width: W() });
  cursor = doc.y + 1;
  doc.font("Helvetica-Bold").fontSize(15.5).fillColor(C.ink);
  doc.text(title, X(), cursor, { width: W() });
  cursor = doc.y + 5;
  doc
    .moveTo(X(), cursor)
    .lineTo(X() + 42, cursor)
    .lineWidth(2)
    .strokeColor(C.teal)
    .stroke();
  cursor += 12;
}

function sub(title) {
  ensure(46);
  doc.font("Helvetica-Bold").fontSize(10.4).fillColor(C.ink);
  doc.text(title, X(), cursor, { width: W() });
  cursor = doc.y + 4;
}

function code(lines) {
  const body = Array.isArray(lines) ? lines.join("\n") : lines;
  const pad = 8;
  const widthInner = W() - pad * 2;
  doc.font("Courier").fontSize(8.4);
  const h = doc.heightOfString(body, { width: widthInner, lineGap: 1.6 }) + pad * 2;
  ensure(h + 6);
  doc.roundedRect(X(), cursor, W(), h, 4).fill(C.slateSoft);
  doc.roundedRect(X(), cursor, W(), h, 4).lineWidth(0.6).stroke(C.line);
  doc.font("Courier").fontSize(8.4).fillColor(C.ink);
  doc.text(body, X() + pad, cursor + pad, { width: widthInner, lineGap: 1.6 });
  cursor += h + 9;
}

function callout(title, body, tone = "sky") {
  const palette = {
    sky: { bg: C.skySoft, bar: C.sky, title: C.sky },
    emerald: { bg: C.emeraldSoft, bar: C.emerald, title: C.emerald },
    amber: { bg: C.amberSoft, bar: C.amber, title: C.amber },
    rose: { bg: C.roseSoft, bar: C.rose, title: C.rose },
    slate: { bg: C.slateSoft, bar: C.faint, title: C.ink },
  }[tone];
  const pad = 9;
  const innerW = W() - pad * 2 - 5;
  doc.font("Helvetica-Bold").fontSize(9.2);
  const th = doc.heightOfString(title, { width: innerW, lineGap: 2 });
  doc.font("Helvetica").fontSize(9.2);
  const bh = doc.heightOfString(body, { width: innerW, lineGap: 2.4 });
  const h = pad * 2 + th + 3 + bh;
  ensure(h + 8);
  doc.roundedRect(X(), cursor, W(), h, 5).fill(palette.bg);
  doc.rect(X(), cursor, 3, h).fill(palette.bar);
  doc.font("Helvetica-Bold").fontSize(9.2).fillColor(palette.title);
  doc.text(title, X() + pad + 5, cursor + pad, { width: innerW, lineGap: 2 });
  doc.font("Helvetica").fontSize(9.2).fillColor(C.body);
  doc.text(body, X() + pad + 5, cursor + pad + th + 3, { width: innerW, lineGap: 2.4 });
  cursor += h + 10;
}

function table(headers, rows, widths) {
  const scale = W() / widths.reduce((a, b) => a + b, 0);
  const cols = widths.map((w) => w * scale);
  const pad = 5.5;
  const size = 8.8;

  const measure = (row, bold = false) => {
    doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(size);
    return Math.max(
      ...row.map((cell, i) => doc.heightOfString(String(cell), { width: cols[i] - pad * 2, lineGap: 1.8 })),
    );
  };

  const drawRow = (row, bold, bg) => {
    const h = measure(row, bold) + pad * 2;
    ensure(h);
    if (bg) doc.rect(X(), cursor, W(), h).fill(bg);
    let x = X();
    doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(size);
    row.forEach((cell, i) => {
      doc
        .fillColor(bold ? C.ink : C.body)
        .text(String(cell), x + pad, cursor + pad, {
          width: cols[i] - pad * 2,
          lineGap: 1.8,
        });
      x += cols[i];
    });
    doc
      .moveTo(X(), cursor + h)
      .lineTo(X() + W(), cursor + h)
      .lineWidth(0.5)
      .stroke(C.line);
    cursor += h;
  };

  ensure(28);
  drawRow(headers, true, C.slateSoft);
  rows.forEach((r) => drawRow(r, false, null));
  cursor += 10;
}

/* ------------------------------------------------------------------ */
/* COVER                                                               */
/* ------------------------------------------------------------------ */

const pageW = doc.page.width;
doc.rect(0, 0, pageW, 240).fill(C.ink);
doc.rect(0, 236, pageW, 4).fill(C.teal);
doc.rect(pageW - 70, 0, 70, 240).fill("#1f3548");

doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#ddc25c");
doc.text("PROYEK KECERDASAN BISNIS  -  SEMESTER 5", 54, 52, { width: 400 });

doc.font("Helvetica-Bold").fontSize(30).fillColor(C.white);
doc.text("SASHI\nSIDE B", 54, 74, { width: 380, lineGap: 1 });

doc.font("Helvetica-Bold").fontSize(9.5).fillColor("#d9a441");
doc.text("PERSONAL FINANCE ARCHIEVE", 54, 146, { width: 380 });

doc.font("Helvetica").fontSize(10).fillColor("#ded1ba");
doc.text(
  "Panduan penggunaan: halaman awal dan profil, dashboard, input data,\ntabungan, model optimasi, adaptif, prediksi dua metode, dan audit.",
  54,
  168,
  { width: 460, lineGap: 3 },
);

doc.font("Helvetica").fontSize(9).fillColor("#a29380");
doc.text("Sumber data: keuangan-oktober.pdf  -  Data Oktober 2026", 54, 210, {
  width: 460,
});

cursor = 258;

doc.font("Helvetica-Bold").fontSize(11.5).fillColor(C.ink);
doc.text("Isi panduan", 54, cursor, { width: W() });
cursor = doc.y + 8;

const toc = [
  ["1", "Ringkasan aplikasi dan status keuangan Oktober", "Apa yang dibangun, dan arti angka surplus"],
  ["2", "Menjalankan dan menyimpan data", "Perintah, alamat lokal, cara backup"],
  ["3", "Logika dasar yang harus dipahami", "Arus kas vs saldo, transfer, titipan, tabungan"],
  ["4", "Tur setiap halaman", "Halaman awal, profil, Dashboard, Transaksi, Tabungan, Prediksi, Optimasi, Adaptif, Audit"],
  ["5", "Cara mengedit dan menambah data", "Tambah, edit, hapus, impor CSV, ganti bulan"],
  ["6", "Memasukkan tabungan kas tunai", "Dua cara, beserta konsekuensinya"],
  ["7", "Model optimasi dan adaptif", "Anggaran dulu, rupiah per porsi, dana tak terduga di halaman terpisah"],
  ["8", "Model prediksi", "Moving average vs regresi linear, uji akurasi, batasan"],
  ["9", "Audit, rekonsiliasi, dan kualitas data", "Membuktikan angka cocok dengan rekening"],
  ["10", "Mengapa bukan Tableau", "Alasan teknis, privasi, dan lisensi"],
  ["11", "Pertanyaan umum dan checklist bulanan", "Jawaban singkat untuk kebingungan sehari-hari"],
];

for (const [num, title, desc] of toc) {
  const rowH = 25;
  ensure(rowH);
  doc.roundedRect(54, cursor, 24, 17, 3).fill(C.tealSoft);
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor(C.teal);
  doc.text(num, 54, cursor + 5, { width: 24, align: "center" });
  doc.font("Helvetica-Bold").fontSize(9.6).fillColor(C.ink);
  doc.text(title, 86, cursor + 1, { width: W() - 32 });
  doc.font("Helvetica").fontSize(8.3).fillColor(C.muted);
  doc.text(desc, 86, doc.y + 1, { width: W() - 32 });
  cursor = doc.y + 6;
}

cursor += 6;
callout(
  "SASHI SIDE B bukan Tableau, bukan Excel, dan bukan template siap pakai",
  "Ini aplikasi web yang ditulis khusus untuk data keuanganmu dengan tampilan arsip editorial: tipografi poster, label mesin tik, kertas krem, dan aksen burnt orange. Tidak ada koneksi ke layanan lain, tidak ada akun, dan data tidak dikirim ke mana pun. Seluruh angka berasal dari PDF sumber dan klarifikasimu, tanpa nominal karangan.",
  "emerald",
);

/* ------------------------------------------------------------------ */
/* 1. RINGKASAN                                                        */
/* ------------------------------------------------------------------ */

newPage();
section("1", "Ringkasan aplikasi dan status keuangan Oktober");

text(
  "Aplikasi membaca 65 transaksi dari keuangan-oktober.pdf, ditambah satu setoran tunai Rp600.000 yang dipecah sesuai klarifikasimu, lalu menambahkan tujuh baris penyesuaian rekonsiliasi. Totalnya 73 baris Oktober, termasuk penyesuaian yang mengalihkan Rp357.944 dari GoPay ke tabungan. Nominal pemasukan/pengeluaran kini Rp1.000.000 / Rp960.000 sehingga selisihnya +Rp40.000. Target tabungan Rp4.000.000 dan progresnya 8,95%. Selain itu ada 12 baris September, 15 baris November, dan 12 baris Desember 2026 di luar 73 baris Oktober sebagai data pendukung: September dan November memberi riwayat tiga bulan untuk model, sedangkan Desember menjadi bulan uji akurasi. Pengeluaran September Rp720.000, November Rp960.000, dan Desember Rp940.000. Ketiganya bukan transaksi dari PDF. September tidak menggeser saldo acuan Oktober.",
);

sub("Identitas visual SASHI SIDE B");
text(
  "Tampilannya sengaja tidak menyerupai dashboard keuangan biasa. Perpaduan arsip editorial, poster tipografi, fotografi analog, dan scrapbook personal memakai krem vintage, charcoal, navy, burgundy, burnt orange, kuning kusam, dan putih tulang. Tipografi poster, label mesin tik, grain fotokopi, tape, stiker, dan hard shadow dipakai konsisten dari sidebar sampai tabel. Seluruh perubahan bersifat visual: routing, CRUD, struktur data, dan perhitungan tidak berubah.",
);

sub("Apakah selisih bulan minus?");
text(
  "Tidak. Setelah nominal disesuaikan, Oktober 2026 justru surplus arus kas. Pemasukan lebih besar daripada pengeluaran, jadi selisih bulan bernilai positif.",
);
table(
  ["Pos", "Nilai", "Cara membaca"],
  [
    ["Pemasukan Oktober", "Rp1.000.000", "5 transaksi masuk yang dihitung sebagai pemasukan"],
    ["Pengeluaran Oktober", "Rp960.000", "39 transaksi operasional (transfer dan titipan tidak dihitung)"],
    ["Selisih bulan", "+Rp40.000", "Surplus: pemasukan lebih besar dari pengeluaran"],
    ["Rasio pengeluaran", "96,00%", "Setiap Rp100 masuk, Rp96 keluar"],
    ["Total saldo akhir", "Rp187.755", "Mandiri Rp87.755, GoPay Rp100.000, SeaBank Rp0"],
    ["Progres tabungan", "8,95%", "Rp357.944 dari target Rp4.000.000"],
  ],
  [2, 1.5, 3.6],
);
callout(
  "Surplus kecil, saldo tetap terkendali",
  "Selisih +Rp40.000 menunjukkan arus kas Oktober positif. Saldo gabungan Rp187.755 dipengaruhi transfer internal dan dana titipan yang ikut mengubah saldo, tetapi tidak dihitung sebagai pemasukan. Rp357.944 sudah dialihkan ke tabungan dan tidak lagi berada di GoPay. Halaman Audit membuktikan bahwa seluruh perubahan saldo dapat dijelaskan.",
  "amber",
);

sub("Kenapa rasio di bawah 100 persen?");
text(
  "Rasio = pengeluaran dibagi pemasukan operasional. Karena pemasukan Rp1.000.000 dan pengeluaran Rp960.000, rasionya 96%. Transfer antar rekening, dana titipan, dan penyesuaian rekonsiliasi sengaja tidak ikut dihitung supaya angka ini benar-benar menggambarkan arus kas operasional.",
);

/* ------------------------------------------------------------------ */
/* 2. MENJALANKAN                                                      */
/* ------------------------------------------------------------------ */

section("2", "Menjalankan dan menyimpan data");

text(
  "Aplikasi berjalan lokal di komputer. Tidak perlu server, tidak perlu login. Semua data tersimpan di localStorage peramban yang kamu pakai.",
);

sub("Perintah");
code(["npm install", "npm run dev", "", "# build produksi", "npm run build", "npm run preview"]);
text(
  "Alamat muncul di terminal, biasanya http://localhost:5173 untuk dev dan http://localhost:4173 untuk preview. Port bisa diubah dengan menambahkan --port 5210.",
);

sub("Di mana data disimpan?");
bulletList([
  {
    label: "localStorage peramban.",
    text: "Data menempel pada alamat dan peramban tertentu. Membuka lewat localhost:5173 dan localhost:5211 berarti dua salinan terpisah.",
  },
  {
    label: "Bertahan setelah reload.",
    text: "Selama data situs tidak dibersihkan, transaksi, target, alokasi, dan klasifikasi Kebutuhan/Keinginan tetap ada.",
  },
  {
    label: "Backup manual.",
    text: "Halaman Audit & Rekonsiliasi menyediakan Ekspor JSON. Simpan berkas itu sebelum eksperimen besar atau sebelum membersihkan data peramban.",
  },
  {
    label: "Reset data.",
    text: "Tombol Reset data mengembalikan 73 baris Oktober (termasuk penyesuaian GoPay dan koreksi nominal), 12 baris September, 15 baris November, 12 baris Desember, target Rp4.000.000, dan klasifikasi awal, lalu menghapus transaksi impor/manual. State lama otomatis mendapat tambahan data pendukung tanpa reset manual. Selalu konfirmasi, dan lakukan ekspor dulu.",
  },
]);
callout(
  "Batas privasi",
  "Tidak ada backend, tidak ada API keuangan, dan tidak ada koneksi ke Tableau. Berkas public/robots.txt menolak semua perayap mesin pencari. Data hanya ada di komputermu.",
  "emerald",
);

/* ------------------------------------------------------------------ */
/* 3. LOGIKA DASAR                                                     */
/* ------------------------------------------------------------------ */

section("3", "Logika dasar yang harus dipahami");

text(
  "Sebagian besar kebingungan saat memakai dashboard muncul karena mencampur empat konsep berikut. Pisahkan sejak awal.",
);

sub("Empat konsep inti");
table(
  ["Konsep", "Arti", "Masuk ke KPI?"],
  [
    ["Pemasukan", "Uang yang benar-benar menjadi hakmu dan menambah kemampuan belanja", "Ya, Total Pemasukan"],
    ["Pengeluaran", "Uang yang benar-benar habis untuk konsumsi atau kewajiban", "Ya, Total Pengeluaran"],
    ["Transfer internal", "Memindahkan saldo antar rekening milik sendiri, misalnya Mandiri ke GoPay", "Tidak, hanya mengubah saldo akun"],
    ["Dana titipan", "Uang orang lain yang dititipkan lalu diteruskan, misalnya Rp400.000 untuk Mbak Sera", "Tidak, hanya mutasi saldo"],
  ],
  [1.5, 4.2, 2.2],
);

sub("Tipe dan arus");
bulletList([
  {
    label: "Tipe transaksi",
    text: "Masuk atau Keluar. Ini arah uang pada rekening, bukan klasifikasi pemasukan/pengeluaran.",
  },
  {
    label: "Arus",
    text: "Ditentukan otomatis dari kategori: Pemasukan, Pengeluaran, Transfer Internal, Dana Titipan, atau Penyesuaian Rekonsiliasi. Kategori tiga terakhir tidak dihitung sebagai pemasukan atau pengeluaran.",
  },
  {
    label: "Penyesuaian Rekonsiliasi",
    text: "Baris bertanggal 31 Oktober untuk membuat saldo cocok dengan rekening. Tidak muncul di KPI maupun grafik kategori.",
  },
  {
    label: "Tabungan",
    text: "Alokasi target dicatat terpisah dan tidak mengurangi saldo bank. Karena itu Total Tabungan bisa lebih kecil dari Total Saldo tanpa ada yang salah.",
  },
]);

sub("Rumus yang dipakai");
code([
  "saldo akun (s.d. tanggal) = saldo awal + semua mutasi Masuk - semua mutasi Keluar",
  "selisih bulan              = pemasukan - pengeluaran",
  "rasio pengeluaran          = pengeluaran / pemasukan x 100%",
  "total saldo                = Mandiri + GoPay + SeaBank",
  "identitas arus kas         = pemasukan - pengeluaran + (transfer masuk - keluar)",
  "                             + (titipan masuk - keluar) + (penyesuaian masuk - keluar)",
]);
callout(
  "Aturan penting",
  "Transfer antar rekening sendiri tidak pernah dihitung dua kali. Kalau Mandiri mengirim Rp50.000 ke GoPay, yang tercatat adalah satu keluar di Mandiri dan satu masuk di GoPay, bukan pemasukan baru.",
  "sky",
);

/* ------------------------------------------------------------------ */
/* 4. TUR HALAMAN                                                      */
/* ------------------------------------------------------------------ */

section("4", "Tur setiap halaman");

sub("4.0 Halaman awal dan profil");
text(
  "Saat dibuka tanpa hash, aplikasi menampilkan halaman awal (#/welcome). Halaman ini adalah landing page: ringkasan singkat, penjelasan fitur, dan tombol Masuk ke Dashboard atau Buka Dashboard. Tidak ada formulir profil di halaman awal. Tautan langsung seperti #/prediksi tetap membuka halaman itu."
);
bulletList([
  {
    label: "Profil terpisah",
    text: "Data diri dan foto profil hanya diubah di halaman Profil (#/profil), yang dibuka dari menu atau avatar di header. Isinya nama, panggilan, peran, kota, dan motto. Foto dikompres di peramban menjadi JPEG dengan sisi terpanjang 360 px (berkas masuk maksimal 12 MB) dan disimpan hanya di localStorage. Tidak ada unggahan ke server.",
  },
  {
    label: "Profil bertahan saat reset",
    text: "Tombol Reset data finansial mengembalikan transaksi, akun, target, dan klasifikasi awal, tetapi mempertahankan profil dan foto karena keduanya personalisasi, bukan transaksi.",
  },
  {
    label: "Urutan menu",
    text: "Dashboard, Transaksi, Target Tabungan, Prediksi, Optimasi, Adaptif, Audit & Rekonsiliasi, lalu Profil. Prediksi berada di atas Optimasi, dan Adaptif berada tepat di bawah Optimasi sebagai halaman tersendiri.",
  },
]);
callout(
  "Personalisasi tanpa akun",
  "Semua yang kamu isi di halaman Profil tinggal di peramban yang sama. Bersihkan data situs berarti profil ikut hilang, jadi simpan cadangan atau isi kembali jika memakai peramban lain.",
  "sky",
);

sub("4.1 Dashboard");
text(
  "Halaman untuk menjawab: bulan ini bagaimana? Dari atas ke bawah: kartu ringkasan status (surplus/defisit dan rasio), delapan kartu KPI, kartu arus kas harian, dua donut kategori, panel Kebutuhan vs Keinginan, grafik batang harian, grafik kumulatif, dan tabel transaksi.",
);
bulletList([
  {
    label: "Delapan KPI",
    text: "Total Pemasukan, Total Pengeluaran, Saldo GoPay, Saldo Bank Mandiri, Saldo SeaBank, Total Saldo, Total Tabungan, dan Progress Target Tabungan.",
  },
  {
    label: "Kartu harian",
    text: "Satu kartu per hari yang memiliki transaksi operasional. Defisit berwarna merah, surplus hijau, seimbang abu-abu. Klik kartu untuk membuka transaksi pada tanggal itu.",
  },
  {
    label: "Donut",
    text: "Pemasukan dan pengeluaran per kategori. Tidak ada irisan Lain-lain yang mengada-ada; kategori kecil tetap ditampilkan apa adanya.",
  },
  {
    label: "Kebutuhan vs Keinginan",
    text: "Klasifikasi bisa kamu ubah per kategori. Perubahan langsung memengaruhi halaman Optimasi dan tersimpan setelah reload.",
  },
  {
    label: "Grafik",
    text: "Batang harian berurutan kronologis dengan sumbu Rupiah, lalu area kumulatif untuk melihat kecepatan pengeluaran sepanjang bulan.",
  },
]);

sub("4.2 Transaksi");
text(
  "Pusat data. Semua penambahan, koreksi, penghapusan, dan impor bulanan dilakukan di sini. Tersedia pencarian, filter tipe/arus/kategori/metode/tanggal, pengurutan, ekspor hasil filter, dan penanda bulan.",
);
bulletList([
  {
    label: "Bulan",
    text: "Pemilih bulan di header menentukan bulan yang ditampilkan. Centang Semua bulan untuk melihat riwayat gabungan.",
  },
  {
    label: "Filter tanggal",
    text: "Muncul sebagai chip saat datang dari kartu harian dashboard. Tekan ikon silang untuk menghapusnya.",
  },
  {
    label: "Ekspor",
    text: "Mengunduh CSV sesuai filter yang sedang aktif, bukan selalu seluruh data.",
  },
]);

sub("4.3 Target Tabungan");
text(
  "Membuat target dengan nama, nominal, dan tenggat. Setiap setoran dicatat sebagai alokasi dengan tanggal dan catatan. Yang dihitung hanya alokasi nyata: tidak ada asumsi otomatis dari saldo.",
);
text(
  "Kartu target kini menampilkan panel besar \"Rencana pencapaian target\": kekurangan dari target, nominal yang harus disisihkan per bulan dan per hari sampai tenggat, serta \"Harus hemat lagi\" yaitu selisih antara kebutuhan per bulan dengan rata-rata surplus. Di bawah panel ada estimasi tanggal tercapai beserta keterangan lebih cepat atau lebih lambat dari tenggat. Sisa waktu dihitung dari tanggal acuan yang dipilih di header, bukan dari jam komputer, supaya angka bisa diulang.",
);
text(
  "Contoh data awal: target Rp4.000.000, alokasi Rp357.944, kekurangan Rp3.642.056, tenggat 31 Desember 2026 dari acuan 31 Oktober 2026. Kebutuhan per bulan Rp1.817.446 (Rp59.706 per hari), surplus rata-rata Rp120.000, sehingga tambahan penghematan Rp1.697.446 per bulan. Estimasi tercapai 31 Mei 2029, atau 2 tahun 5 bulan lebih lambat dari target.",
);

sub("4.4 Optimasi");
text(
  "Halaman ini diawali dari anggaran, bukan langsung dari potongan. Tentukan porsi tabungan sebagai persen pemasukan; sisa porsi dibagi ke tiap kategori pengeluaran. Setiap persentase langsung dikonversi menjadi rupiah dan dibandingkan dengan pengeluaran aktual serta alokasi hasil optimasi. Tombol \"Pakai porsi aktual\", \"Bagi rata\", dan \"Seimbangkan ke X%\" membantu membuat total persentase pas dengan pembulatan.",
);
text(
  "Setelah anggaran terbentuk, atur batas potong per kategori keinginan dan uji coba perubahan pemasukan. Model memotong kategori keinginan secara proporsional sampai target terpenuhi, tanpa menyentuh kebutuhan. Grafik dan tabel menampilkan tiga versi sekaligus: Anggaran, Aktual, dan Sesudah optimasi.",
);

sub("4.5 Adaptif");
text(
  "Adaptif adalah halaman terpisah dari Optimasi. Halaman ini memakai hasil anggaran sebagai titik awal, lalu menunjukkan urutan dana bila muncul biaya mendadak: surplus optimasi, keinginan yang ditunda, setoran tabungan yang ditunda, dan tambahan dana bila masih kurang. Setiap langkah memuat nominal dan status tertutup/sebagian. Tidak ada transaksi, saldo, atau alokasi yang diubah.",
);

sub("4.6 Prediksi");
text(
  "Halaman Prediksi menghitung dua metode dari data bulanan yang sama: moving average (2–3 bulan terakhir) dan regresi linear (garis tren diteruskan satu bulan). Hasil keduanya ditampilkan berdampingan, lengkap dengan grafik aktual dan garis prediksi.",
);
text(
  "Secara normal bulan target adalah bulan setelah data terakhir. Bila data terakhir adalah Desember, Desember dipakai sebagai bulan uji: model dilatih dari bulan-bulan sebelumnya, lalu selisih absolut dan persentase error dibandingkan dengan pengeluaran aktual Desember. Metode dengan error terkecil ditandai lebih akurat. Bila aktual bulan target belum tersedia, halaman menampilkan status menunggu dan perbandingan muncul otomatis setelah transaksi bulan itu dicatat.",
);

sub("4.7 Audit & Rekonsiliasi");
text(
  "Halaman pembuktian. Memeriksa saldo tiap akun terhadap saldo acuan, mencocokkan identitas arus kas, mendeteksi duplikat, menampilkan baris penyesuaian, dan menyediakan ekspor JSON serta reset.",
);

/* ------------------------------------------------------------------ */
/* 5. EDIT DATA                                                        */
/* ------------------------------------------------------------------ */

section("5", "Cara mengedit dan menambah data");

sub("5.1 Menambah satu transaksi manual");
bulletList([
  "Buka Transaksi, lalu tekan Tambah manual.",
  "Isi tanggal, tipe (Masuk/Keluar), kategori, metode pembayaran, nominal, dan keterangan. Keterangan wajib agar transaksi bisa diaudit.",
  "Perhatikan kotak Arus (otomatis). Kategori Transfer Internal, Dana Titipan, dan Penyesuaian Rekonsiliasi otomatis tidak dihitung sebagai pemasukan/pengeluaran.",
  "Tekan Simpan transaksi. KPI, saldo, dan grafik langsung berubah.",
]);

sub("5.2 Mengedit transaksi yang sudah ada");
bulletList([
  "Cari barisnya lewat kolom pencarian atau filter.",
  "Tekan ikon pensil di ujung kanan baris.",
  "Ubah kolom yang salah, lalu tekan Simpan perubahan.",
  "Baris tetap satu: tidak ada duplikat, dan status sumbernya dipertahankan. Saldo serta KPI dihitung ulang.",
]);
callout(
  "Kalau ragu, ekspor dulu",
  "Sebelum mengedit banyak baris, buka Audit dan tekan Ekspor JSON. Berkas itu bisa dipakai untuk memulihkan data secara manual.",
  "slate",
);

sub("5.3 Menghapus transaksi");
text(
  "Tekan ikon tempat sampah. Muncul konfirmasi berisi keterangan dan nominal, sehingga kamu bisa memastikan baris yang dihapus benar. Penghapusan langsung mengubah saldo, jadi lakukan hanya jika transaksi memang tidak ada.",
);

sub("5.4 Impor data bulan baru (November dan seterusnya)");
bulletList([
  "Buka Transaksi, tekan Impor CSV.",
  "Tarik berkas ke area unggah, pilih berkas, atau tempel isi CSV langsung.",
  "Periksa pratinjau: jumlah baris data, jumlah siap diimpor, duplikat yang dilewati, dan daftar kesalahan bila ada.",
  "Tekan Impor N baris. Data ditambahkan ke data lama, histori tidak dihapus.",
  "Buka bulan baru lewat pemilih bulan di header.",
]);
text("Format kolom wajib dan urutannya:");
table(
  ["Kolom", "Contoh", "Catatan"],
  [
    ["Tanggal", "2026-11-02", "Juga menerima 02/11/2026 atau 2 November 2026"],
    ["Tipe Transaksi", "Keluar", "Masuk atau Keluar"],
    ["Kategori", "Konsumsi", "Bebas, tetapi konsisten supaya grafik rapi"],
    ["Metode Pembayaran", "Qriss Gopay", "Cash Mandiri, TF Bank Mandiri, GoPay, Qriss Gopay, SeaBank, TF Bank Seabank"],
    ["Keterangan", "Makan siang", "Wajib, dipakai saat audit"],
    ["Nominal", "18000", "Boleh 18.000, 18,000, atau Rp18.000"],
  ],
  [1.4, 1.5, 4.4],
);
callout(
  "Duplikat otomatis dilewati",
  "Dua baris dianggap sama jika tanggal, tipe, nominal, metode, dan keterangan identik. Mengimpor ulang berkas yang sama tidak akan menggandakan data.",
  "emerald",
);

sub("5.5 Memperbaiki kesalahan kategori massal");
text(
  "Gunakan filter kategori, lalu edit baris satu per satu. Untuk perubahan yang banyak, ekspor CSV, perbaiki di pengolah tabel, lalu impor ulang setelah menghapus baris lama. Selalu cek jumlah baris dan total sebelum dan sesudah agar tidak ada yang hilang.",
);

/* ------------------------------------------------------------------ */
/* 6. KAS TUNAI                                                        */
/* ------------------------------------------------------------------ */

section("6", "Memasukkan tabungan kas tunai");

text(
  "Kas tunai yang kamu sisihkan sebagai tabungan belum tercatat di aplikasi. Ini wajar: aplikasi hanya mengetahui mutasi rekening dari PDF. Ada dua cara memasukkan, dengan konsekuensi berbeda.",
);

sub("Cara A - catat sebagai alokasi tabungan (disarankan)");
text(
  "Cara ini menambah Total Tabungan dan progress target, tanpa mengubah saldo rekening. Cocok karena kas tunai memang bukan saldo bank.",
);
bulletList([
  "Buka Target Tabungan, tekan Tambah target.",
  "Isi nama, misalnya Tabungan Kas Tunai, nominal target, dan tenggat. Nominal target harus angka nyata, bukan angka contoh.",
  "Simpan, lalu tekan Alokasikan pada kartu target tersebut.",
  "Masukkan jumlah kas tunai yang benar-benar kamu pegang, beri catatan seperti Kas tunai di rumah, lalu simpan.",
  "Total Tabungan, persentase tercapai, dan kekurangan langsung diperbarui. Bisa ditambah atau dikurangi kapan saja.",
]);
callout(
  "Yang tidak dilakukan aplikasi",
  "Aplikasi tidak mengarang nominal tabungan dan tidak menganggap saldo rekening sebagai tabungan. Angka hanya muncul dari alokasi yang kamu masukkan sendiri, sehingga laporan tetap jujur.",
  "amber",
);

sub("Cara B - jadikan akun Kas Tunai agar masuk Total Saldo");
text(
  "Kalau kamu ingin kas tunai ikut terlihat di Total Saldo, aplikasi perlu akun keempat. Ini perubahan struktur data, bukan sekadar input: tipe akun, pemetaan metode pembayaran, kartu KPI, dan tabel rekonsiliasi harus disesuaikan.",
);
bulletList([
  "Dibutuhkan saldo awal kas tunai yang nyata dan tanggalnya, supaya audit tetap bisa membuktikan kecocokan.",
  "Setelah ditambahkan, Total Saldo mencakup uang tunai, sehingga angkanya akan berbeda dari total rekening bank.",
  "Kartu KPI GoPay, Mandiri, dan SeaBank tetap ada; kartu Kas Tunai ditambahkan terpisah.",
  "Konsekuensinya, setiap pengeluaran tunai harus dicatat dengan metode Kas Tunai agar saldo tidak melenceng.",
]);

sub("Rekomendasi");
text(
  "Mulai dari Cara A. Sebagian besar kebutuhanmu, yaitu menunjukkan bahwa kamu punya tabungan tunai dan mengukur progress target, sudah terpenuhi tanpa mengubah struktur saldo. Pindah ke Cara B hanya jika kamu rutin memakai uang tunai dan ingin saldo tunai ikut terpantau harian.",
);

/* ------------------------------------------------------------------ */
/* 7. OPTIMASI                                                         */
/* ------------------------------------------------------------------ */

section("7", "Model optimasi pengeluaran");

text(
  "Model ini deterministik, bukan machine learning. Tujuannya memberi jawaban yang bisa dihitung ulang dan dijelaskan, bukan menebak pola.",
);

sub("Variabel dan parameter");
table(
  ["Bagian", "Isi"],
  [
    ["Variabel keputusan", "Porsi anggaran per kategori dan alokasi akhir setelah pemotongan (A kategori >= 0)"],
    ["Fungsi tujuan", "Memaksimasi tabungan = pemasukan - total alokasi pengeluaran"],
    ["Parameter 0", "Porsi anggaran per kategori, yang totalnya 100% dikurangi target tabungan"],
    ["Parameter 1", "Target tabungan, diatur sebagai persen pemasukan (0-60%)"],
    ["Parameter 2", "Batas potong per kategori keinginan (0-100%)"],
    ["Parameter 3", "Uji coba perubahan pemasukan (-40% sampai +40%)"],
  ],
  [1.6, 5.6],
);

sub("Kendala");
bulletList([
  "Total pengeluaran tidak boleh melebihi pemasukan dikurangi target tabungan.",
  "Kategori kebutuhan tidak boleh dipotong sama sekali.",
  "Potongan tiap kategori keinginan tidak boleh melebihi batas yang kamu tetapkan.",
  "Alokasi tiap kategori tidak boleh negatif.",
]);

sub("Metode penyelesaian");
text(
  "Model memotong kategori keinginan secara proporsional dengan satu laju potong yang seragam. Laju itu dicari dengan binary search sampai total potongan memenuhi kebutuhan target, lalu tiap kategori dibatasi oleh batas potongnya. Pendekatan ini dipilih karena beban potong terasa merata, mudah dijelaskan, dan tidak menghapus kebutuhan pokok secara ekstrem.",
);

sub("Membaca hasil");
bulletList([
  {
    label: "Badge status",
    text: "Target dapat dicapai atau belum. Jika belum, model menampilkan potongan maksimum dan kekurangan terhadap target.",
  },
  {
    label: "Kartu angka",
    text: "Pengeluaran sebelum dan sesudah, tabungan sebelum dan sesudah, serta potensi tabungan.",
  },
  {
    label: "Grafik dan tabel",
    text: "Per kategori: anggaran, aktual, selisih terhadap anggaran, potongan, sesudah, dan persentase potong. Grafik menampilkan ketiga versi sekaligus.",
  },
  {
    label: "Yang perlu diingat",
    text: "Angka sesudah adalah hasil uji coba, bukan transaksi. Tidak ada data yang berubah saat kamu menggeser slider.",
  },
]);

sub("Tahap 1 - porsi anggaran dulu, baru rupiahnya");
text(
  "Sesuai catatan dosen, model dimulai dengan anggaran. Porsi tabungan disisihkan lebih dulu, misalnya 20% dari pemasukan Rp1.000.000 menjadi Rp200.000. Sisa 80% dibagi ke kategori, misalnya Konsumsi 28%, Hiburan 20%, Internet 17%, Sekolah 9%, Tugas 3%, Olahraga 2%, Admin Bank 1%, dan Lain-lain 0%. Rupiah tiap kategori dihitung otomatis: Rp280.000, Rp200.000, Rp170.000, Rp90.000, Rp30.000, Rp20.000, Rp10.000, dan Rp0. Totalnya Rp800.000, tepat 80% dari pemasukan.",
);
text(
  "Pembagian memakai metode sisa terbesar (largest remainder): Persentase dibulatkan ke bilangan bulat, lalu sisa pembulatan diberikan ke kategori dengan pecahan terbesar. Dengan begitu total persentase selalu sama dengan porsi yang tersedia. Kartu \"Belum dialokasikan\" menunjukkan sisa porsi bila ada, atau kelebihan bila total melebihi 100%.",
);

sub("Tahap 2 - sesuaikan dengan pengeluaran");
text(
  "Setiap kartu kategori menampilkan anggaran, aktual, dan selisihnya. Jika aktual lebih besar dari anggaran, muncul label Lebih disertai nominal selisih; jika lebih kecil, muncul Sisa. Grafik batang memakai tiga warna: ungu untuk anggaran, abu untuk aktual, dan warna lain untuk hasil optimasi. Tabel per kategori memuat Anggaran, Aktual, Vs Anggaran, Potongan, Sesudah, dan Persentase Potong.",
);

sub("Model adaptif - halaman terpisah");
text(
  "Model adaptif menjawab pertanyaan \"kalau tiba-tiba ada pengeluaran, apa yang harus dilakukan?\". Urutan dana: (1) surplus hasil optimasi dipakai lebih dulu, (2) keinginan yang masih bisa ditunda, (3) setoran target tabungan ditunda sementara, bukan dihapus, (4) cari tambahan pemasukan atau dana darurat bila masih kurang. Urutan ini dipilih karena tidak langsung memotong kebutuhan pokok dan tidak langsung berutang.",
);
code([
  " Dana tersedia = surplus optimasi + sisa keinginan + target tabungan",
  " Kebutuhan dana = nominal tak terduga yang dimasukkan",
  " Tiap langkah mengambil min(sisa kebutuhan, dana tersedia tahap itu)",
  " Status: Tertutup bila sisa = 0, Sebagian tertutup bila sisa > 0",
]);
text(
  "Contoh: biaya tak terduga Rp500.000 dengan surplus Rp173.690, sisa keinginan Rp133.690, dan target tabungan Rp200.000. Surplus dipakai penuh, keinginan dipakai penuh, lalu tabungan diambil Rp192.620. Kebutuhan Rp500.000 tertutup tanpa langkah tambahan. Kalau nominalnya Rp1.000.000, langkah keempat muncul dengan kekurangan yang masih harus dicari.",
);
callout(
  "Batas model adaptif",
  "Ini uji coba pengambilan keputusan berdasarkan angka bulan terpilih. Tidak ada transaksi, saldo, atau alokasi yang diubah. Nominal dibulatkan ke rupiah agar mudah dibaca, dan daftar langkah berhenti begitu kebutuhan tertutup.",
  "emerald",
);

/* ------------------------------------------------------------------ */
/* 8. PREDIKSI                                                         */
/* ------------------------------------------------------------------ */

section("8", "Model prediksi");

text(
  "Halaman Prediksi menyediakan dua metode yang dihitung dari data bulanan yang sama, lalu membandingkan hasilnya. Moving average memakai rata-rata 2–3 bulan terakhir. Regresi linear memakai garis tren kuadrat terkecil dari seluruh bulan latih dan meneruskannya satu bulan ke depan. Kedua hasil ditampilkan berdampingan beserta grafik aktual dan garis prediksi."
);
text(
  "Dengan September (Rp720.000), Oktober (Rp960.000), dan November (Rp960.000), moving average tiga bulan menghasilkan Rp880.000, yaitu turun Rp80.000 atau 8,33% dari November. Regresi linear pada jendela yang sama menghasilkan Rp1.120.000, naik Rp160.000 atau 16,67%. Aktual Desember Rp940.000, sehingga moving average lebih dekat dengan selisih Rp60.000 (6,38%) dibanding regresi Rp180.000 (19,15%). Keduanya adalah estimasi, bukan transaksi."
);
callout(
  "Data pendukung September, November, dan Desember",
  "Tiga puluh sembilan baris (12 September + 15 November + 12 Desember) adalah data pendukung agar model tiga bulan memiliki riwayat dan bisa diuji. Pengeluaran September Rp720.000, November Rp960.000, dan Desember Rp940.000. Oktober tetap berasal dari PDF dan menjadi acuan rekonsiliasi; September tidak mengubah saldo Oktober.",
  "amber",
);

sub("Algoritma");
code([
  "Moving average 2 bulan: prediksi = rata-rata 2 bulan terakhir",
  "Moving average 3 bulan: prediksi = rata-rata 3 bulan terakhir",
  "MA3 Desember = (720.000 + 960.000 + 960.000) / 3 = 880.000",
  "Regresi linear: y = a + b * t, dengan t = indeks bulan",
  "Prediksi = nilai garis pada satu langkah setelah bulan terakhir",
  "prediksi per kategori = rata-rata atau regresi kategori pada jendela yang sama",
]);

sub("Uji akurasi");
text(
  "Secara normal bulan target adalah bulan setelah data terakhir. Bila data terakhir adalah Desember, Desember dipakai sebagai bulan uji: model dilatih dari bulan-bulan sebelumnya, lalu hasilnya dibandingkan dengan pengeluaran aktual Desember. Untuk setiap metode dihitung selisih absolut dan persentase error terhadap aktual. Metode dengan selisih terkecil ditandai lebih akurat. Bila aktual bulan target belum tersedia, halaman menampilkan status menunggu dan perbandingan muncul otomatis setelah transaksi bulan itu dicatat atau diimpor."
);

sub("Cara membaca hasil");
bulletList([
  {
    label: "Moving average",
    text: "Stabil untuk data yang berfluktuasi, tetapi lambat mengikuti perubahan tren karena semua bulan terakhir diberi bobot sama.",
  },
  {
    label: "Regresi linear",
    text: "Menangkap arah naik atau turun, tetapi sangat sensitif bila titik data sedikit atau ada satu nilai ekstrem.",
  },
  {
    label: "Uji akurasi",
    text: "Selisih absolut terkecil menunjukkan metode yang lebih dekat ke aktual pada bulan uji. Persentase error memudahkan perbandingan antarbulan.",
  },
  {
    label: "Yang perlu diingat",
    text: "Tidak ada transaksi yang berubah. Prediksi hanya alat bantu perencanaan dan tidak menimpa angka aktual.",
  },
]);

sub("Keterbatasan yang harus disampaikan saat presentasi");
bulletList([
  "Moving average tidak menangkap tren atau musiman, misalnya uang jajan awal semester.",
  "Kejadian sekali waktu ikut merata dan dapat menggeser hasil.",
  "Dengan tiga bulan data, jendela moving average masih pendek; tambahkan bulan nyata agar lebih stabil.",
  "September, November, dan Desember adalah data pendukung, jadi jangan diperlakukan sebagai transaksi dari PDF.",
  "Bila aktual Desember belum lengkap, tabel akurasi menunggu dan belum bisa menyimpulkan pemenang.",
]);

/* ------------------------------------------------------------------ */
/* 9. AUDIT                                                            */
/* ------------------------------------------------------------------ */

section("9", "Audit, rekonsiliasi, dan kualitas data");

text(
  "Halaman ini adalah bukti bahwa angka dashboard tidak dikarang. Ada empat pemeriksaan.",
);
bulletList([
  {
    label: "Saldo per akun",
    text: "Saldo awal + masuk - keluar dibandingkan dengan saldo acuan. Untuk Oktober, Mandiri Rp87.755, GoPay Rp100.000, dan SeaBank Rp0, semuanya selisih Rp0.",
  },
  {
    label: "Identitas arus kas",
    text: "Pemasukan - pengeluaran + transfer bersih + titipan bersih + penyesuaian bersih harus sama dengan perubahan saldo. Hasilnya +Rp373.762 dan cocok.",
  },
  {
    label: "Duplikat",
    text: "Menampilkan grup baris yang identik. Jika ada, hapus lewat halaman Transaksi.",
  },
  {
    label: "Baris penyesuaian",
    text: "Lima baris bertanggal 31 Oktober. Bisa dihapus jika kamu menemukan transaksi aslinya, tetapi saldo akan kembali tidak cocok.",
  },
]);
callout(
  "Transfer internal belum berpasangan Rp667.479",
  "Total transfer masuk Rp1.668.479 lebih besar daripada transfer keluar Rp1.001.000. Selisih ini bukan pemasukan; ia hanya berarti ada perpindahan saldo yang tidak memiliki catatan keluar di data sumber. Halaman Audit menampilkannya terbuka agar tidak dianggap angka hilang.",
  "amber",
);

sub("Saldo GoPay adalah estimasi");
text(
  "Sumber tidak menyediakan saldo awal GoPay, sehingga saldo dihitung dari mutasi. Sesuai permintaan, saldo acuan dan saldo hitung kini Rp100.000. Selisih lama Rp357.944 dicatat sebagai penyesuaian dan dialihkan ke target tabungan Rp4.000.000, bukan dihapus.",
);

/* ------------------------------------------------------------------ */
/* 10. TABLEAU                                                         */
/* ------------------------------------------------------------------ */

section("10", "Aplikasi web atau Tableau");

text(
  "Pilihan ini dievaluasi lebih dulu, bukan diputuskan setelah aplikasi jadi. Ada tiga jalur yang dipertimbangkan: Tableau Desktop/Public, Tableau Embedded, dan aplikasi web sendiri.",
);
table(
  ["Pertimbangan", "Tableau Desktop/Public", "Tableau Embedded", "Aplikasi web ini"],
  [
    ["Biaya", "Public gratis tetapi data publik; Desktop berbayar", "Lisensi + server, biaya berulang", "Tanpa biaya lisensi"],
    ["Privasi", "Data pribadi berisiko terekspos bila dipublikasikan", "Terkendali, tetapi butuh infrastruktur", "Data tetap di peramban, tanpa server"],
    ["Input data", "Tidak dirancang untuk input harian", "Perlu sistem lain", "Tambah, edit, hapus, impor CSV"],
    ["Model", "Perhitungan terbatas pada fitur Tableau", "Sama, ditambah integrasi", "Optimasi dan moving average ditulis sendiri"],
    ["Bentuk akhir", "Dashboard, bukan situs mandiri", "Tertanam di halaman lain", "Situs web nyata dan responsif"],
  ],
  [1.5, 2.2, 2.1, 2.3],
);
text(
  "Kesimpulannya, Tableau unggul untuk eksplorasi visual cepat, tetapi tidak memenuhi kebutuhan proyek ini: data pribadi yang tidak boleh dipublikasikan, input transaksi bulanan, model optimasi dan prediksi yang transparan, serta hasil akhir berupa situs web mandiri.",
);
text(
  "Karena tugas juga meminta artefak Tableau, dibuat satu workbook Tableau terpisah sebagai pelengkap. Workbook itu tidak terhubung ke aplikasi web: tidak ada tombol, tautan, atau pertukaran data di antara keduanya. Aplikasi web tetap menjadi deliverable utama dan tidak berubah.",
);

/* ------------------------------------------------------------------ */
/* 11. TABLEAU                                                         */
/* ------------------------------------------------------------------ */

// Bagian ini dimulai di halaman baru agar tabel kecil tidak terpotong dua halaman.
newPage();
section("11", "Versi Tableau sebagai artefak terpisah");
text(
  "Workbook Tableau memakai data yang sama, tetapi diekspor menjadi berkas CSV statis. Karena itu perubahan di aplikasi web tidak otomatis muncul di Tableau, dan sebaliknya.",
);

table(
  ["Berkas", "Cara pakai"],
  [
    ["tableau/Personal-Finance-Dashboard.twbx", "Klik dua kali. Berkas CSV sudah ikut di dalam paket."],
    ["tableau/Personal-Finance-Dashboard.twb", "Buka dari Tableau Desktop; membaca folder tableau/data/."],
    ["tableau/data/*.csv", "Sembilan belas berkas sumber: transaksi, harian, ringkasan, saldo akun, bulanan, dan perbandingan model."],
  ],
  [3.1, 4.0],
);

sub("Lima dashboard — Oktober dan November dipisah");
bulletList([
  "Ringkasan Oktober 2026 - dashboard DATA ASLI: KPI pemasukan Rp1.000.000, pengeluaran Rp960.000, selisih +Rp40.000, rasio 96%, saldo Mandiri/GoPay/SeaBank, total saldo Rp187.755, kartu progres tabungan 8,95%, donut kategori, Kebutuhan vs Keinginan, arus kas harian, dan kumulatif.",
  "Ringkasan November 2026 - dashboard khusus 15 baris November, memakai CSV *_november.csv sendiri. Tidak digabung dengan KPI Oktober.",
  "Prediksi Moving Average - dashboard khusus pengeluaran Desember 2026 yang diprediksi: KPI target, model MA3, nilai, dasar, arah, grafik perbandingan, pengeluaran bulanan, moving average, dan tabel bulanan.",
  "Perbandingan Model Prediksi - MA3 vs regresi linear untuk Desember 2026: KPI kedua model, grafik perbandingan, garis moving average dan regresi, tabel metrik MAE/MAPE, serta bahan analisis.",
  "Transaksi dan Audit - rincian transaksi dan rekonsiliasi saldo per akun.",
]);
text(
  "Kedua dashboard Ringkasan memakai datasource dan CSV masing-masing (transaksi_oktober.csv, harian_oktober.csv, ringkasan_oktober.csv, dan versi November). Kumulatif harian di-reset di awal tiap bulan supaya grafik bulan itu berdiri sendiri.",
);

sub("Aturan prediksi di Tableau");
text(
  "Dashboard prediksi di Tableau khusus memprediksi pengeluaran Desember 2026. Isinya KPI bulan target, model MA3, prediksi Rp880.000, dasar perhitungan, kartu arah TURUN Rp80.000 (8,33%) dibanding November, grafik perbandingan berisi lima batang: Sep 720.000, Okt 960.000, Nov 960.000, Des 880.000 (MA3), dan Des 1.120.000 (regresi), serta grafik Pengeluaran Bulanan, Moving Average, dan Tabel Bulanan yang tetap disertakan. Hijau = Oktober, abu = September/November, kuning = MA3, ungu = regresi. MA3 memakai rata-rata 3 bulan terakhir Sep–Okt–Nov: (Rp720.000 + Rp960.000 + Rp960.000) / 3 = Rp880.000. Regresi linear pada jendela sama: y = Rp760.000 + Rp120.000 · t (t=0 di Sep), sehingga t=3 (Des) = Rp1.120.000, NAIK Rp160.000 (16,67%). Error in-sample: MA3 MAE Rp106.667 / MAPE 12,96%; regresi MAE Rp53.333 / MAPE 6,02%. Regresi lebih dekat ke data latih, tetapi dengan hanya 3 titik garis sangat sensitif; MA3 lebih stabil untuk dashboard keuangan pribadi. September hanya dipakai model, tidak masuk dashboard Ringkasan dan tidak dipakai rekonsiliasi saldo. Prediksi ini alat perencanaan, bukan ramalan finansial, dan tidak menimpa angka aktual.",
);
callout(
  "Angka acuan",
  "Di dashboard Ringkasan Oktober 2026 harus muncul: pemasukan Rp1.000.000, pengeluaran Rp960.000, selisih +Rp40.000, total saldo Rp187.755, progres tabungan 8,95% (Rp357.944 / Rp4.000.000), dan status rekonsiliasi \"Cocok\". Dashboard Ringkasan November 2026 menampilkan angka pemasukan/pengeluaran yang sama. Prediksi Desember = Rp880.000 dengan arah TURUN Rp80.000 (8,33%) dibanding November; regresi = Rp1.120.000 dengan arah NAIK Rp160.000 (16,67%).",
  "sky",
);

sub("Cara memberi warna di Tableau");
bulletList([
  "Buka satu worksheet, bukan dashboard. Pilih worksheet di tab bawah, misalnya Pengeluaran per Kategori.",
  "Tarik field ke kartu Marks. Untuk warna per kategori, tarik field Kategori ke Color pada kartu Marks. Untuk warna per status, pakai field StatusHarian, JenisNilai, atau SumberData.",
  "Klik Color lalu pilih Palette. Pilih palet bawaan seperti Tableau 10, atau klik Edit Colors untuk menentukan warna tetap per nilai, misalnya Asli = hijau, Prediksi = kuning, dan Prediksi Regresi = ungu.",
  "Klik tombol Marks untuk mengubah bentuk, ukuran, label, dan opacity. Aktifkan Show mark labels agar nilai muncul langsung di grafik.",
  "Buka pane Format di sebelah kiri untuk mengatur warna teks judul, grid, sumbu, header, dan latar worksheet. Pilih dropdown Worksheet lalu bagian Shading, Font, atau Borders.",
  "Kembali ke dashboard, klik kanan area kosong lalu pilih Format untuk mengatur Background dan warna judul dashboard. Klik sebuah zona untuk memindahkan atau mengubah ukurannya.",
  "Simpan dengan Ctrl+S. Jika membuka .twb, warna tersimpan di workbook. Jika membuka .twbx, pembaruan ikut di dalam paket.",
]);
callout(
  "Agar warna tidak hilang saat dibangun ulang",
  "Generator tools/build-tableau-workbook.mjs menulis ulang file .twb sehingga perubahan warna lewat antarmuka Tableau akan tertimpa. Warna yang dihasilkan generator berasal dari blok palette pada setiap datasource dan dari atribut fontcolor pada textZone. Edit nilai hex di blok itu, lalu jalankan ulang generator bila kamu ingin perubahan warna permanen.",
  "amber",
);

sub("Membangun ulang workbook");
code([
  "node tools/build-tableau-data.mjs",
  "node tools/build-tableau-workbook.mjs",
  "node tools/build-tableau-workbook.mjs --packaged",
]);

text(
  "Perintah ketiga menulis ke tableau/build/ untuk dipaketkan menjadi .twbx. Setelah CSV disalin ke tableau/build/Data/Personal Finance/, zip isi folder itu menjadi Personal-Finance-Dashboard.twbx dengan nama entri memakai garis miring.",
);

/* ------------------------------------------------------------------ */
/* 12. FAQ                                                             */
/* ------------------------------------------------------------------ */

section("12", "Pertanyaan umum dan checklist bulanan");

sub("Pertanyaan umum");
const faq = [
  [
    "Kenapa Total Tabungan Rp0?",
    "Karena belum ada target dan belum ada alokasi. Ini kondisi awal yang disengaja: aplikasi tidak boleh mengarang target. Setelah target dibuat dan diisi alokasi, angkanya berubah.",
  ],
  [
    "Apakah data hilang jika menutup peramban?",
    "Tidak. Data tersimpan di localStorage. Yang menghapusnya adalah membersihkan data situs, memakai mode privat, atau menekan Reset data.",
  ],
  [
    "Kenapa saldo berbeda dengan aplikasi bank?",
    "Cek tiga hal: apakah ada transaksi setelah tanggal terakhir data, apakah saldo awal akun benar, dan apakah ada transfer yang belum tercatat. Halaman Audit menunjukkan selisih per akun.",
  ],
  [
    "Kenapa pengeluaran tidak sama dengan jumlah semua nominal Keluar?",
    "Karena transfer internal, dana titipan, dan penyesuaian tidak dihitung sebagai pengeluaran. Hanya arus Pengeluaran yang masuk KPI.",
  ],
  [
    "Apakah mengubah Kebutuhan/Keinginan memengaruhi data?",
    "Tidak mengubah transaksi. Yang berubah hanya hasil model optimasi dan pembagian kebutuhan versus keinginan.",
  ],
  [
    "Bisakah memakai data bulan lain?",
    "Bisa. Impor CSV bulan baru; data lama tetap tersimpan dan pemilih bulan di header bertambah.",
  ],
  [
    "Apakah angka September, November, dan Desember berasal dari PDF?",
    "September dan November adalah data pendukung model, bukan transaksi dari PDF. Oktober tetap data asli dari PDF. Desember juga data pendukung yang dipakai sebagai bulan uji: halaman Prediksi membandingkan moving average (Rp880.000) dan regresi linear (Rp1.120.000) dengan aktual Desember Rp940.000, sehingga moving average lebih dekat. Angka prediksi tidak boleh dipakai sebagai laporan keuangan.",
  ],
  [
    "Apakah aplikasi ini terhubung ke internet?",
    "Tidak. Tidak ada server, tidak ada akun, dan tidak ada pengiriman data. Berkas robots.txt juga menolak perayap.",
  ],
];
for (const [q, a] of faq) {
  ensure(18);
  doc.font("Helvetica-Bold").fontSize(9.4).fillColor(C.ink);
  doc.text(q, X(), cursor, { width: W() });
  cursor = doc.y + 1.5;
  doc.font("Helvetica").fontSize(9.3).fillColor(C.body);
  const h = doc.heightOfString(a, { width: W(), lineGap: 2.4 });
  ensure(h);
  doc.text(a, X(), cursor, { width: W(), lineGap: 2.4 });
  cursor = doc.y + 7;
}

sub("Checklist akhir bulan");
bulletList([
  "Ekspor JSON sebagai cadangan.",
  "Impor CSV transaksi bulan baru, cek jumlah baris dan duplikat.",
  "Buka Dashboard, pastikan pemasukan dan pengeluaran masuk akal.",
  "Periksa Audit: saldo per akun cocok dan tidak ada duplikat.",
  "Perbarui alokasi tabungan sesuai uang yang benar-benar disisihkan, termasuk kas tunai.",
  "Lihat Optimasi untuk bulan berjalan, lalu putuskan satu atau dua kategori yang realistis dipotong.",
  "Buka Prediksi: baca kedua metode, grafik aktual vs prediksi, dan tabel akurasi sebelum memakai angkanya. Bila aktual bulan target belum ada, tabel akurasi menunggu.",
]);

sub("Batas dan asumsi data Oktober");
bulletList([
  "Sumber: keuangan-oktober.pdf, 65 transaksi, tidak diubah. September 2026 berisi 12 baris (Rp720.000), November 2026 15 baris (Rp960.000), dan Desember 2026 12 baris (Rp940.000) di luar data PDF.",
  "Setoran tunai Rp600.000 dipecah menjadi Rp400.000 dana titipan dan Rp200.000 uang jajan.",
  "Lima baris penyesuaian rekonsiliasi ditambahkan agar saldo cocok.",
  "Kas tunai tidak dihitung dalam saldo bank dan tidak boleh dianggap sebagai mutasi rekening.",
  "Angka GoPay dan SeaBank hanya mencakup Oktober.",
]);

cursor += 6;
callout(
  "Satu prinsip yang tidak berubah",
  "Lebih baik menampilkan tanda hubung, peringatan, atau penjelasan daripada menampilkan angka yang tidak bisa dipertanggungjawabkan. Semua nominal di aplikasi ini dapat ditelusuri ke PDF sumber, klarifikasimu, atau alokasi yang kamu masukkan sendiri.",
  "emerald",
);

/* ------------------------------------------------------------------ */
/* FOOTER                                                              */
/* ------------------------------------------------------------------ */

const range = doc.bufferedPageRange();
const total = range.count;
for (let i = 0; i < total; i += 1) {
  doc.switchToPage(range.start + i);
  if (i === 0) continue;
  // Footer ditulis di luar area margin; matikan batas bawah agar PDFKit
  // tidak menambah halaman baru saat menulis nomor halaman.
  doc.page.margins.bottom = 0;
  const y = doc.page.height - 40;
  doc
    .moveTo(54, y - 8)
    .lineTo(doc.page.width - 54, y - 8)
    .lineWidth(0.5)
    .stroke(C.line);
  doc.font("Helvetica").fontSize(7.8).fillColor(C.faint);
  doc.text("SASHI SIDE B  -  PERSONAL FINANCE ARCHIEVE  -  Panduan Penggunaan", 54, y, {
    width: 300,
  });
  doc.text(`Halaman ${i + 1} dari ${total}`, doc.page.width - 174, y, {
    width: 120,
    align: "right",
  });
}

doc.end();
stream.on("finish", () => {
  const stat = fs.statSync(OUT);
  console.log(`PDF written: ${OUT}`);
  console.log(`Pages: ${total}, bytes: ${stat.size}`);
});
