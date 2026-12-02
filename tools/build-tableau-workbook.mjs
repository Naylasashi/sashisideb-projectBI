/**
 * Membuat workbook Tableau dari CSV di tableau/data/.
 *
 *   node tools/build-tableau-workbook.mjs             -> tableau/Personal-Finance-Dashboard.twb
 *   node tools/build-tableau-workbook.mjs --packaged  -> tableau/build/Personal-Finance-Dashboard.twb
 *
 * Versi --packaged memakai direktori "Data/Personal Finance" agar bisa
 * dibungkus menjadi .twbx bersama berkas CSV-nya.
 *
 * Struktur XML mengikuti workbook contoh resmi Tableau 2026.2
 * (Superstore: datasource textscan/federated, worksheet, dashboard, window).
 *
 * Catatan penting: elemen root
 * <_.fcp.ExplainData_AuthorControls.true...explain-data> wajib ada.
 * Tanpa elemen itu Tableau menolak seluruh workbook dengan pesan
 * "missing elements in content model '(document-format-change-manifest,...)'"
 * meskipun elemen tersebut ditandai opsional (?) pada content model-nya.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PACKAGED = process.argv.includes("--packaged");
const OUT = PACKAGED
  ? path.resolve(ROOT, "tableau", "build", "Personal-Finance-Dashboard.twb")
  : path.resolve(ROOT, "tableau", "Personal-Finance-Dashboard.twb");
const DATA_DIR = PACKAGED ? "Data/Personal Finance" : "data";

const MONEY = 'c"Rp"#,##0;(c"Rp"#,##0)';
const PERCENT = "p0.00%";
const NUMBER = "#,##0";

function md5(s) {
  return crypto.createHash("md5").update(s).digest("hex");
}

function uuid(seed) {
  const h = md5(seed).toUpperCase();
  return `{${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}}`;
}

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/* ------------------------------------------------------------------ */
/* skema                                                               */
/* ------------------------------------------------------------------ */

function f(name, datatype, role, type, format) {
  return { name, datatype, role, type, format };
}

function money(name) {
  return f(name, "integer", "measure", "quantitative", MONEY);
}
function str(name) {
  return f(name, "string", "dimension", "nominal");
}
function date(name) {
  return f(name, "date", "dimension", "ordinal");
}
function num(name) {
  return f(name, "integer", "measure", "quantitative", NUMBER);
}

const SOURCES = {
  transaksi: {
    caption: "transaksi",
    file: "transaksi.csv",
    fields: [
      date("Tanggal"),
      str("Tipe"),
      str("Kategori"),
      str("Metode"),
      str("Keterangan"),
      money("Nominal"),
      str("Arus"),
      str("Akun"),
      str("Jenis"),
      money("ArusHarian"),
      money("SaldoAkun"),
      money("SaldoTotal"),
      str("Bulan"),
      str("BulanLabel"),
      str("SumberData"),
    ],
    palette: {
      Jenis: [
        ["Kebutuhan", "#0d9488"],
        ["Keinginan", "#d97706"],
      ],
      SumberData: [
        ["Asli", "#0d9488"],
      ],
    },
  },
  harian: {
    caption: "harian",
    file: "harian.csv",
    fields: [
      date("Tanggal"),
      str("Bulan"),
      str("BulanLabel"),
      money("Pemasukan"),
      money("Pengeluaran"),
      money("Net"),
      money("ArusHarian"),
      money("KumulatifNet"),
      money("KumulatifPengeluaran"),
      money("SaldoTotalAkhir"),
      num("JumlahTransaksi"),
      str("StatusHarian"),
      str("SumberData"),
    ],
    palette: {
      StatusHarian: [
        ["Surplus", "#059669"],
        ["Defisit", "#e11d48"],
        ["Seimbang", "#94a3b8"],
      ],
      SumberData: [
        ["Asli", "#0d9488"],
      ],
    },
  },
  ringkasan: {
    caption: "ringkasan",
    file: "ringkasan.csv",
    fields: [
      money("Pemasukan"),
      money("Pengeluaran"),
      money("Net"),
      f("Rasio", "real", "measure", "quantitative", PERCENT),
      money("SaldoMandiri"),
      money("SaldoGoPay"),
      money("SaldoSeaBank"),
      money("SaldoTotal"),
      num("JumlahTransaksi"),
      str("Periode"),
      str("StatusRekonsiliasi"),
    ],
    palette: {},
  },
  saldo_akun: {
    caption: "saldo akun",
    file: "saldo_akun_tabel.csv",
    fields: [
      str("Akun"),
      str("Metrik"),
      money("Nilai"),
      str("Status"),
      num("UrutanAkun"),
      num("UrutanMetrik"),
    ],
    palette: {},
  },
  bulanan: {
    caption: "bulanan",
    file: "bulanan.csv",
    fields: [
      date("Bulan"),
      str("BulanLabel"),
      str("BulanKey"),
      num("Urutan"),
      money("Pemasukan"),
      money("Pengeluaran"),
      money("Net"),
      money("MA"),
      money("MAChart"),
      num("NBulanMA"),
      money("Prediksi"),
      money("NilaiGrafik"),
      str("PrediksiTeks"),
      str("Status"),
      str("JenisNilai"),
      str("Catatan"),
      str("Target"),
      str("SumberData"),
      money("Regresi"),
      money("RegresiGaris"),
      money("PrediksiRegresi"),
      str("PrediksiRegresiTeks"),
      str("StatusRegresi"),
      str("CatatanRegresi"),
      money("MAE_MA"),
      f("MAPE_MA", "real", "measure", "quantitative", PERCENT),
      money("MAE_Regresi"),
      f("MAPE_Regresi", "real", "measure", "quantitative", PERCENT),
    ],
    palette: {
      JenisNilai: [
        ["Aktual", "#0d9488"],
        ["Prediksi", "#d97706"],
        ["Belum cukup data", "#94a3b8"],
        ["Tidak ada data", "#cbd5e1"],
      ],
      SumberData: [
        ["Asli", "#0d9488"],
        ["Prediksi", "#d97706"],
        ["—", "#94a3b8"],
      ],
      StatusRegresi: [
        ["Prediksi Regresi", "#8b5cf6"],
        ["Belum cukup data", "#94a3b8"],
      ],
    },
  },
  bulanan_tabel: {
    caption: "tabel bulanan",
    file: "bulanan_tabel.csv",
    fields: [
      date("Bulan"),
      str("BulanLabel"),
      str("Metrik"),
      money("Nilai"),
      num("UrutanBulan"),
      num("UrutanMetrik"),
      str("Status"),
    ],
    palette: {},
  },
  tren: {
    caption: "tren prediksi",
    file: "tren_prediksi.csv",
    fields: [
      date("Bulan"),
      str("Label"),
      money("Nilai"),
      str("Jenis"),
      num("Urutan"),
      str("Teks"),
    ],
    palette: {
      Jenis: [
        ["Aktual", "#0d9488"],
        ["Prediksi", "#d97706"],
        ["Prediksi Regresi", "#8b5cf6"],
      ],
    },
  },
  tabungan: {
    caption: "tabungan",
    file: "target_tabungan.csv",
    fields: [
      str("NamaTarget"),
      money("Target"),
      money("Terkumpul"),
      money("Sisa"),
      f("Persentase", "real", "measure", "quantitative", PERCENT),
      str("PersentaseTeks"),
      date("Deadline"),
      num("JumlahAlokasi"),
    ],
    palette: {},
  },
  model: {
    caption: "perbandingan model",
    file: "perbandingan_model_tabel.csv",
    fields: [
      str("Model"),
      str("Metrik"),
      str("NilaiTeks"),
      num("UrutanModel"),
      num("UrutanMetrik"),
    ],
    palette: {
      Model: [
        ["MA3", "#d97706"],
        ["Regresi Linear", "#8b5cf6"],
      ],
    },
  },
};

// Sumber data khusus per bulan. Dashboard Ringkasan Oktober dan November
// memakai CSV masing-masing supaya kedua bulan tidak tercampur.
const BULAN_SUMBER = [
  ["oktober", "Okt", "Oktober"],
  ["november", "Nov", "November"],
];
const BULAN_LABEL = Object.fromEntries(BULAN_SUMBER.map(([sf, , panjang]) => [sf, panjang]));
for (const [sf, singkat] of BULAN_SUMBER) {
  SOURCES[`transaksi_${sf}`] = {
    ...structuredClone(SOURCES.transaksi),
    key: `transaksi_${sf}`,
    caption: `transaksi ${singkat}`,
    file: `transaksi_${sf}.csv`,
  };
  SOURCES[`harian_${sf}`] = {
    ...structuredClone(SOURCES.harian),
    key: `harian_${sf}`,
    caption: `harian ${singkat}`,
    file: `harian_${sf}.csv`,
  };
  SOURCES[`ringkasan_${sf}`] = {
    ...structuredClone(SOURCES.ringkasan),
    key: `ringkasan_${sf}`,
    caption: `ringkasan ${singkat}`,
    file: `ringkasan_${sf}.csv`,
  };
}

// Nama internal deterministik, mengikuti pola "federated.xxxxxxxx".
for (const [key, ds] of Object.entries(SOURCES)) {
  ds.key = key;
  ds.name = `federated.${md5(key).slice(0, 28)}`;
  ds.connName = `textscan.${md5(ds.file).slice(0, 27)}`;
  ds.objectId = `${ds.file}_${md5(ds.file).slice(0, 32).toUpperCase()}`;
}

const REMOTE_TYPE = { string: 130, integer: 20, real: 5, date: 7 };

/* ------------------------------------------------------------------ */
/* datasource                                                          */
/* ------------------------------------------------------------------ */

function relationColumns(ds) {
  return ds.fields
    .map((x, i) => `          <column datatype="${x.datatype}" name="${x.name}" ordinal="${i}" />`)
    .join("\n");
}

function metadataRecords(ds) {
  const cap = `      <metadata-record class="capability">
        <remote-name />
        <remote-type>0</remote-type>
        <parent-name>[${ds.file}]</parent-name>
        <remote-alias />
        <aggregation>Count</aggregation>
        <contains-null>true</contains-null>
        <attributes>
          <attribute datatype="string" name="character-set">"UTF-8"</attribute>
          <attribute datatype="string" name="collation">"en_US"</attribute>
          <attribute datatype="string" name="field-delimiter">","</attribute>
          <attribute datatype="string" name="header-row">"true"</attribute>
          <attribute datatype="string" name="locale">"en_US"</attribute>
          <attribute datatype="string" name="single-char">""</attribute>
        </attributes>
      </metadata-record>`;

  const cols = ds.fields
    .map((x, i) => {
      const extra =
        x.datatype === "string"
          ? `        <scale>1</scale>
        <width>1073741823</width>
`
          : "";
      const collation =
        x.datatype === "string" ? `        <collation flag="0" name="LEN_RUS" />\n` : "";
      const agg = x.datatype === "date" ? "Year" : x.datatype === "string" ? "Count" : "Sum";
      return `      <metadata-record class="column">
        <remote-name>${esc(x.name)}</remote-name>
        <remote-type>${REMOTE_TYPE[x.datatype]}</remote-type>
        <local-name>[${x.name}]</local-name>
        <parent-name>[${ds.file}]</parent-name>
        <remote-alias>${esc(x.name)}</remote-alias>
        <ordinal>${i}</ordinal>
        <local-type>${x.datatype}</local-type>
        <aggregation>${agg}</aggregation>
${extra}        <contains-null>true</contains-null>
${collation}        <_.fcp.ObjectModelEncapsulateLegacy.true...object-id>[${ds.objectId}]</_.fcp.ObjectModelEncapsulateLegacy.true...object-id>
      </metadata-record>`;
    })
    .join("\n");

  return `${cap}\n${cols}`;
}

function columnXml(x) {
  const fmt = x.format ? ` default-format='${x.format}'` : "";
  return `  <column datatype="${x.datatype}"${fmt} name="[${x.name}]" role="${x.role}" type="${x.type}" />`;
}

function instancesOf(x) {
  if (x.datatype === "string") {
    return [`  <column-instance column="[${x.name}]" derivation="None" name="[none:${x.name}:nk]" pivot="key" type="nominal" />`];
  }
  if (x.datatype === "date") {
    return [
      `  <column-instance column="[${x.name}]" derivation="None" name="[none:${x.name}:ok]" pivot="key" type="ordinal" />`,
      `  <column-instance column="[${x.name}]" derivation="None" name="[none:${x.name}:qk]" pivot="key" type="quantitative" />`,
    ];
  }
  return [`  <column-instance column="[${x.name}]" derivation="Sum" name="[sum:${x.name}:qk]" pivot="key" type="quantitative" />`];
}

function paletteXml(ds) {
  const entries = Object.entries(ds.palette || {});
  if (!entries.length) return "";
  const rules = entries
    .map(
      ([field, maps]) => `    <encoding attr="color" field="[none:${field}:nk]" type="palette">
${maps.map(([value, color]) => `      <map to="${color}">
        <bucket>"${value}"</bucket>
      </map>`).join("\n")}
    </encoding>`,
    )
    .join("\n");
  return `  <style>
    <style-rule element="mark">
${rules}
    </style-rule>
  </style>`;
}

function datasourceXml(ds) {
  return `<datasource caption="${esc(ds.caption)}" inline="true" name="${ds.name}" version="18.1">
  <connection class="federated">
    <named-connections>
      <named-connection caption="${esc(ds.caption)}" name="${ds.connName}">
        <connection class="textscan" directory="${DATA_DIR}" filename="${ds.file}" password="" server="" />
      </named-connection>
    </named-connections>
    <_.fcp.ObjectModelEncapsulateLegacy.false...relation connection="${ds.connName}" name="${ds.file}" table="[${ds.file.replace(/\.csv$/, "#csv")}]" type="table">
      <columns character-set="UTF-8" header="yes" locale="en_US" separator=",">
${relationColumns(ds)}
      </columns>
    </_.fcp.ObjectModelEncapsulateLegacy.false...relation>
    <_.fcp.ObjectModelEncapsulateLegacy.true...relation connection="${ds.connName}" name="${ds.file}" table="[${ds.file.replace(/\.csv$/, "#csv")}]" type="table">
      <columns character-set="UTF-8" header="yes" locale="en_US" separator=",">
${relationColumns(ds)}
      </columns>
    </_.fcp.ObjectModelEncapsulateLegacy.true...relation>
    <metadata-records>
${metadataRecords(ds)}
    </metadata-records>
  </connection>
  <aliases enabled="yes" />
${ds.fields.map(columnXml).join("\n")}
  <_.fcp.ObjectModelTableType.true...column caption="${esc(ds.caption)}" datatype="table" name="[__tableau_internal_object_id__].[${ds.objectId}]" role="measure" type="quantitative" />
${ds.fields.flatMap(instancesOf).join("\n")}
  <layout _.fcp.SchemaViewerObjectModel.false...dim-percentage="0.5" _.fcp.SchemaViewerObjectModel.false...measure-percentage="0.5" dim-ordering="alphabetic" measure-ordering="alphabetic" show-structure="true" />
${paletteXml(ds)}
  <_.fcp.ObjectModelEncapsulateLegacy.true...object-graph>
    <objects>
      <object caption="${esc(ds.caption)}" id="${ds.objectId}">
        <properties context="">
          <relation connection="${ds.connName}" name="${ds.file}" table="[${ds.file.replace(/\.csv$/, "#csv")}]" type="table">
            <columns character-set="UTF-8" header="yes" locale="en_US" separator=",">
${relationColumns(ds)}
            </columns>
          </relation>
        </properties>
      </object>
    </objects>
  </_.fcp.ObjectModelEncapsulateLegacy.true...object-graph>
</datasource>`;
}

/* ------------------------------------------------------------------ */
/* worksheet                                                           */
/* ------------------------------------------------------------------ */

const depsCache = new Map();
function depBlock(ds) {
  if (!depsCache.has(ds.key)) {
    depsCache.set(
      ds.key,
      `${ds.fields.map(columnXml).join("\n")}
${ds.fields.flatMap(instancesOf).join("\n")}`,
    );
  }
  return depsCache.get(ds.key);
}

function col(ds, instance) {
  return `[${ds.name}].[${instance}]`;
}

function sheet(opts) {
  const {
    name,
    title,
    ds,
    mark = "Automatic",
    rows = "",
    cols = "",
    encodings = [],
    filters = [],
    sorts = [],
    slices = [],
    tableStyle = "",
    paneStyle = "",
    tooltip = "",
  } = opts;

  const enc = encodings.map((e) => `        <${e.type} column="${e.column}" />`).join("\n");
  const filterXml = filters.map((x) => x.xml).join("\n");
  const sortXml = sorts.join("\n");
  const sliceXml = slices.length ? `      <slices>\n${slices.map((s) => `        <column>${s}</column>`).join("\n")}\n      </slices>` : "";

  return `<worksheet xmlns:ns0="http://www.tableausoftware.com/xml/user" name="${esc(name)}">
  <layout-options>
    <title>
      <formatted-text>
        <run fontsize="10">${esc(title)}</run>
      </formatted-text>
    </title>
  </layout-options>
  <table>
    <view>
      <datasources>
        <datasource caption="${esc(ds.caption)}" name="${ds.name}" />
      </datasources>
      <datasource-dependencies datasource="${ds.name}">
${depBlock(ds)}
      </datasource-dependencies>
${filterXml}
${sortXml}
${sliceXml}
      <aggregation value="true" />
    </view>
    <style>
${tableStyle}
    </style>
    <panes>
      <pane id="1" selection-relaxation-option="selection-relaxation-disallow">
        <view>
          <breakdown value="auto" />
        </view>
        <mark class="${mark}" />
        <encodings>
${enc}
        </encodings>
${tooltip}
${paneStyle}
      </pane>
    </panes>
    <rows>${rows}</rows>
    <cols>${cols}</cols>
  </table>
  <simple-id uuid="${uuid("sheet:" + name)}" />
</worksheet>`;
}

function filterMember(ds, field, value) {
  const instance = `[none:${field}:nk]`;
  const fieldRef = `${ds.name}.${instance}`;
  return {
    xml: `      <filter class="categorical" column="${col(ds, `none:${field}:nk`)}">
        <groupfilter function="member" level="${instance}" member='"${value}"' />
      </filter>`,
    slice: col(ds, `none:${field}:nk`),
  };
}

function filterUnion(ds, field, values) {
  const instance = `[none:${field}:nk]`;
  return {
    xml: `      <filter class="categorical" column="${col(ds, `none:${field}:nk`)}">
        <groupfilter function="union" ns0:op="manual">
${values.map((v) => `          <groupfilter function="member" level="${instance}" member='"${v}"' />`).join("\n")}
        </groupfilter>
      </filter>`,
    slice: col(ds, `none:${field}:nk`),
  };
}

/* ------------------------------------------------------------------ */
/* kumpulan worksheet                                                  */
/* ------------------------------------------------------------------ */

const sheets = [];
function addSheet(xml) {
  sheets.push(xml);
}

const T = SOURCES.transaksi;
const H = SOURCES.harian;
const R = SOURCES.ringkasan;
const S = SOURCES.saldo_akun;
const B = SOURCES.bulanan;
const BT = SOURCES.bulanan_tabel;
const TR = SOURCES.tren;
const G = SOURCES.tabungan;
const M = SOURCES.model;

// --- KPI ringkasan
const kpiDefs = [
  ["KPI Pemasukan", "TOTAL PEMASUKAN", "Pemasukan", "sum"],
  ["KPI Pengeluaran", "TOTAL PENGELUARAN", "Pengeluaran", "sum"],
  ["KPI Selisih", "SELISIH BULAN", "Net", "sum"],
  ["KPI Rasio", "RASIO PENGELUARAN", "Rasio", "sum"],
  ["KPI Mandiri", "SALDO BANK MANDIRI", "SaldoMandiri", "sum"],
  ["KPI GoPay", "SALDO GOPAY", "SaldoGoPay", "sum"],
  ["KPI SeaBank", "SALDO SEABANK", "SaldoSeaBank", "sum"],
  ["KPI Total Saldo", "TOTAL SALDO", "SaldoTotal", "sum"],
];
for (const [name, title, field, agg] of kpiDefs) {
  addSheet(
    sheet({
      name,
      title,
      ds: R,
      mark: "Text",
      encodings: [{ type: "text", column: col(R, `${agg}:${field}:qk`) }],
      tableStyle: `      <style-rule element="cell">
        <format attr="font-size" value="20" />
        <format attr="font-weight" value="bold" />
        <format attr="text-align" value="center" />
      </style-rule>`,
      paneStyle: `        <style>
          <style-rule element="mark">
            <format attr="mark-labels-show" value="true" />
            <format attr="mark-labels-cull" value="false" />
          </style-rule>
        </style>`,
    }),
  );
}

// --- KPI tabungan
const tabKpiDefs = [
  ["KPI Progres Tabungan", "PROGRES TABUNGAN", "PersentaseTeks", "none", 22],
  ["KPI Tabungan Terkumpul", "TABUNGAN TERKUMPUL", "Terkumpul", "sum", 16],
  ["KPI Target Tabungan", "TARGET TABUNGAN", "Target", "sum", 16],
];
for (const [name, title, field, agg, size] of tabKpiDefs) {
  const instance = agg === "none" ? `none:${field}:nk` : `${agg}:${field}:qk`;
  addSheet(
    sheet({
      name,
      title,
      ds: G,
      mark: "Text",
      encodings: [{ type: "text", column: col(G, instance) }],
      tableStyle: `      <style-rule element="cell">
        <format attr="font-size" value="${size}" />
        <format attr="font-weight" value="bold" />
        <format attr="text-align" value="center" />
      </style-rule>`,
      paneStyle: `        <style>
          <style-rule element="mark">
            <format attr="mark-labels-show" value="true" />
            <format attr="mark-labels-cull" value="false" />
          </style-rule>
        </style>`,
    }),
  );
}

// --- kategori pengeluaran
{
  const f = filterMember(T, "Arus", "Pengeluaran");
  addSheet(
    sheet({
      name: "Pengeluaran per Kategori",
      title: "PENGELUARAN PER KATEGORI",
      ds: T,
      mark: "Bar",
      rows: col(T, "none:Kategori:nk"),
      cols: col(T, "sum:Nominal:qk"),
      encodings: [{ type: "color", column: col(T, "none:Jenis:nk") }],
      filters: [f],
      slices: [f.slice],
      sorts: [`      <computed-sort column="${col(T, "none:Kategori:nk")}" direction="DESC" using="${col(T, "sum:Nominal:qk")}" />`],
      tableStyle: `      <style-rule element="worksheet">
        <format attr="display-field-labels" scope="rows" value="false" />
      </style-rule>`,
    }),
  );
}

// --- kategori pemasukan
{
  const f = filterMember(T, "Arus", "Pemasukan");
  addSheet(
    sheet({
      name: "Pemasukan per Kategori",
      title: "PEMASUKAN PER KATEGORI",
      ds: T,
      mark: "Bar",
      rows: col(T, "none:Kategori:nk"),
      cols: col(T, "sum:Nominal:qk"),
      encodings: [{ type: "color", column: col(T, "none:Kategori:nk") }],
      filters: [f],
      slices: [f.slice],
      sorts: [`      <computed-sort column="${col(T, "none:Kategori:nk")}" direction="DESC" using="${col(T, "sum:Nominal:qk")}" />`],
      tableStyle: `      <style-rule element="worksheet">
        <format attr="display-field-labels" scope="rows" value="false" />
      </style-rule>`,
    }),
  );
}

// --- kebutuhan vs keinginan
{
  const f = filterMember(T, "Arus", "Pengeluaran");
  addSheet(
    sheet({
      name: "Kebutuhan vs Keinginan",
      title: "KEBUTUHAN VS KEINGINAN",
      ds: T,
      mark: "Bar",
      rows: col(T, "none:Jenis:nk"),
      cols: col(T, "sum:Nominal:qk"),
      encodings: [{ type: "color", column: col(T, "none:Jenis:nk") }],
      filters: [f],
      slices: [f.slice],
      sorts: [`      <computed-sort column="${col(T, "none:Jenis:nk")}" direction="DESC" using="${col(T, "sum:Nominal:qk")}" />`],
    }),
  );
}

// --- arus kas harian
addSheet(
  sheet({
    name: "Arus Kas Harian",
    title: "ARUS KAS HARIAN (PEMASUKAN - PENGELUARAN)",
    ds: H,
    mark: "Bar",
    cols: col(H, "none:Tanggal:ok"),
    rows: col(H, "sum:Net:qk"),
    encodings: [{ type: "color", column: col(H, "none:StatusHarian:nk") }],
  }),
);

// --- kumulatif pengeluaran
addSheet(
  sheet({
    name: "Kumulatif Pengeluaran",
    title: "PENGELUARAN KUMULATIF",
    ds: H,
    mark: "Line",
    cols: col(H, "none:Tanggal:qk"),
    rows: col(H, "sum:KumulatifPengeluaran:qk"),
  }),
);

// --- saldo total harian
addSheet(
  sheet({
    name: "Saldo Total Harian",
    title: "SALDO TOTAL HARIAN",
    ds: H,
    mark: "Line",
    cols: col(H, "none:Tanggal:qk"),
    rows: col(H, "sum:SaldoTotalAkhir:qk"),
  }),
);

// --- rincian transaksi
{
  const f = filterUnion(T, "Arus", ["Pemasukan", "Pengeluaran"]);
  addSheet(
    sheet({
      name: "Rincian Transaksi",
      title: "RINCIAN TRANSAKSI (PEMASUKAN DAN PENGELUARAN)",
      ds: T,
      mark: "Text",
      rows: col(T, "none:Tanggal:ok"),
      cols: col(T, "none:Keterangan:nk"),
      encodings: [{ type: "text", column: col(T, "sum:Nominal:qk") }],
      filters: [f],
      slices: [f.slice],
      tableStyle: `      <style-rule element="cell">
        <format attr="text-align" value="right" />
      </style-rule>
      <style-rule element="header">
        <format attr="font-size" value="9" />
      </style-rule>`,
      paneStyle: `        <style>
          <style-rule element="mark">
            <format attr="mark-labels-show" value="true" />
          </style-rule>
        </style>`,
    }),
  );
}

// --- rekonsiliasi saldo
addSheet(
  sheet({
    name: "Rekonsiliasi Saldo",
    title: "REKONSILIASI SALDO PER AKUN",
    ds: S,
    mark: "Text",
    rows: col(S, "none:Akun:nk"),
    cols: col(S, "none:Metrik:nk"),
    encodings: [{ type: "text", column: col(S, "sum:Nilai:qk") }],
    sorts: [
      `      <manual-sort column="${col(S, "none:Metrik:nk")}" direction="ASC">
        <dictionary>
          <bucket>"Saldo Awal"</bucket>
          <bucket>"Masuk"</bucket>
          <bucket>"Keluar"</bucket>
          <bucket>"Saldo Akhir"</bucket>
          <bucket>"Selisih"</bucket>
          <bucket>%all%</bucket>
        </dictionary>
      </manual-sort>`,
    ],
    tableStyle: `      <style-rule element="cell">
        <format attr="text-align" value="right" />
      </style-rule>`,
    paneStyle: `        <style>
          <style-rule element="mark">
            <format attr="mark-labels-show" value="true" />
          </style-rule>
        </style>`,
  }),
);

// --- prediksi: bar aktual vs prediksi
addSheet(
  sheet({
    name: "Pengeluaran Bulanan",
    title: "PENGELUARAN BULANAN: AKTUAL VS PREDIKSI",
    ds: B,
    mark: "Bar",
    cols: col(B, "none:Bulan:ok"),
    rows: col(B, "sum:NilaiGrafik:qk"),
    encodings: [{ type: "color", column: col(B, "none:JenisNilai:nk") }],
  }),
);

// --- prediksi: garis moving average
addSheet(
  sheet({
    name: "Moving Average",
    title: "MOVING AVERAGE PENGELUARAN (2-3 BULAN)",
    ds: B,
    mark: "Line",
    cols: col(B, "none:Bulan:qk"),
    rows: col(B, "sum:MAChart:qk"),
    // Tanpa pemisah warna: satu garis utuh Okt–Nov–Des. Kalau Status dipakai
    // sebagai warna, Tableau memecah garis per status dan titik prediksi jadi
    // titik tunggal yang terlihat kosong.
    encodings: [],
  }),
);

// --- prediksi: garis regresi linear (fit 3 bulan + titik Desember)
addSheet(
  sheet({
    name: "Regresi Linear",
    title: "REGRESI LINEAR: FIT 3 BULAN + PREDIKSI DES",
    ds: B,
    mark: "Line",
    cols: col(B, "none:Bulan:qk"),
    rows: col(B, "sum:RegresiGaris:qk"),
    encodings: [],
  }),
);

// --- prediksi: satu grafik utama — 3 bulan aktual vs dua prediksi Desember
addSheet(
  sheet({
    name: "Perbandingan Pengeluaran",
    title: "PENGELUARAN 3 BULAN TERAKHIR vs PREDIKSI DESEMBER 2026",
    ds: TR,
    mark: "Bar",
    rows: col(TR, "none:Label:nk"),
    cols: col(TR, "sum:Nilai:qk"),
    encodings: [{ type: "color", column: col(TR, "none:Jenis:nk") }],
    sorts: [`      <computed-sort column="${col(TR, "none:Label:nk")}" direction="ASC" using="${col(TR, "sum:Urutan:qk")}" />`],
  }),
);

// --- prediksi: kartu arah naik/turun untuk kedua model
function arahKpi(name, title, filter) {
  addSheet(
    sheet({
      name,
      title,
      ds: TR,
      mark: "Text",
      encodings: [{ type: "text", column: col(TR, "none:Teks:nk") }],
      filters: [filter],
      slices: [filter.slice],
      tableStyle: `      <style-rule element="cell">
        <format attr="font-size" value="13" />
        <format attr="font-weight" value="bold" />
        <format attr="text-align" value="center" />
      </style-rule>`,
      paneStyle: `        <style>
          <style-rule element="mark">
            <format attr="mark-labels-show" value="true" />
            <format attr="mark-labels-cull" value="false" />
          </style-rule>
        </style>`,
    }),
  );
}
const arahFilter = filterMember(TR, "Jenis", "Prediksi");
const arahRegresiFilter = filterMember(TR, "Jenis", "Prediksi Regresi");
arahKpi("KPI Arah MA3", "ARAH MA3 DESEMBER", arahFilter);
arahKpi("KPI Arah Regresi", "ARAH REGRESI DESEMBER", arahRegresiFilter);

// --- prediksi: tabel bulanan
addSheet(
  sheet({
    name: "Tabel Bulanan",
    title: "TABEL MODEL BULANAN",
    ds: BT,
    mark: "Text",
    rows: col(BT, "none:Bulan:ok"),
    cols: col(BT, "none:Metrik:nk"),
    encodings: [{ type: "text", column: col(BT, "sum:Nilai:qk") }],
    sorts: [
      `      <manual-sort column="${col(BT, "none:Metrik:nk")}" direction="ASC">
        <dictionary>
          <bucket>"Pengeluaran"</bucket>
          <bucket>"Moving Average"</bucket>
          <bucket>"Prediksi"</bucket>
          <bucket>%all%</bucket>
        </dictionary>
      </manual-sort>`,
    ],
    tableStyle: `      <style-rule element="cell">
        <format attr="text-align" value="right" />
      </style-rule>`,
    paneStyle: `        <style>
          <style-rule element="mark">
            <format attr="mark-labels-show" value="true" />
          </style-rule>
        </style>`,
  }),
);

// --- prediksi: tabel perbandingan MA3 vs regresi linear
addSheet(
  sheet({
    name: "Perbandingan Model",
    title: "PERBANDINGAN MA3 VS REGRESI LINEAR",
    ds: M,
    mark: "Text",
    rows: col(M, "none:Metrik:nk"),
    cols: col(M, "none:Model:nk"),
    encodings: [{ type: "text", column: col(M, "none:NilaiTeks:nk") }],
    sorts: [
      `      <manual-sort column="${col(M, "none:Metrik:nk")}" direction="ASC">
        <dictionary>
          <bucket>"Prediksi"</bucket>
          <bucket>"Arah"</bucket>
          <bucket>"Selisih"</bucket>
          <bucket>"Persen"</bucket>
          <bucket>"MAE"</bucket>
          <bucket>"MAPE"</bucket>
          <bucket>"Dasar"</bucket>
          <bucket>%all%</bucket>
        </dictionary>
      </manual-sort>`,
    ],
    tableStyle: `      <style-rule element="cell">
        <format attr="text-align" value="right" />
      </style-rule>`,
    paneStyle: `        <style>
          <style-rule element="mark">
            <format attr="mark-labels-show" value="true" />
          </style-rule>
        </style>`,
  }),
);

// --- prediksi: KPI teks (difilter ke baris target)
const targetFilter = filterMember(B, "Target", "Ya");
function prediksiKpi(name, title, field, instance, fontSize = 16) {
  addSheet(
    sheet({
      name,
      title,
      ds: B,
      mark: "Text",
      encodings: [{ type: "text", column: col(B, instance) }],
      filters: [targetFilter],
      slices: [targetFilter.slice],
      tableStyle: `      <style-rule element="cell">
        <format attr="font-size" value="${fontSize}" />
        <format attr="font-weight" value="bold" />
        <format attr="text-align" value="center" />
      </style-rule>`,
      paneStyle: `        <style>
          <style-rule element="mark">
            <format attr="mark-labels-show" value="true" />
            <format attr="mark-labels-cull" value="false" />
          </style-rule>
        </style>`,
    }),
  );
}

prediksiKpi("KPI Bulan Target", "BULAN TARGET", "BulanLabel", "none:BulanLabel:nk", 20);
prediksiKpi("KPI Model", "MODEL MA3", "Status", "none:Status:nk", 14);
prediksiKpi("KPI Prediksi MA3 Desember", "PREDIKSI MA3 DESEMBER", "PrediksiTeks", "none:PrediksiTeks:nk", 20);
prediksiKpi("KPI Dasar Prediksi", "DASAR MA3", "Catatan", "none:Catatan:nk", 9);
prediksiKpi("KPI Regresi Desember", "REGRESI LINEAR DESEMBER", "PrediksiRegresiTeks", "none:PrediksiRegresiTeks:nk", 20);
prediksiKpi("KPI Dasar Regresi", "PERSAMAAN REGRESI", "CatatanRegresi", "none:CatatanRegresi:nk", 9);

/* ------------------------------------------------------------------ */
/* worksheet ringkasan per bulan (Oktober dan November terpisah)       */
/* ------------------------------------------------------------------ */

// Sheet-sheet ini awalnya dipakai satu dashboard "Ringkasan". Kita klon ke
// datasource per bulan, lalu hapus versi lama yang sudah tidak dipakai.
// "Kebutuhan vs Keinginan" versi lama tetap dipertahankan untuk dashboard detail.
const RINGKASAN_SHEET_DEF = [
  ["KPI Pemasukan", R, "r"],
  ["KPI Pengeluaran", R, "r"],
  ["KPI Selisih", R, "r"],
  ["KPI Rasio", R, "r"],
  ["KPI Mandiri", R, "r"],
  ["KPI GoPay", R, "r"],
  ["KPI SeaBank", R, "r"],
  ["KPI Total Saldo", R, "r"],
  ["Pengeluaran per Kategori", T, "t"],
  ["Pemasukan per Kategori", T, "t"],
  ["Kebutuhan vs Keinginan", T, "t"],
  ["Arus Kas Harian", H, "h"],
  ["Kumulatif Pengeluaran", H, "h"],
];
const TABUNGAN_SHEET_NAMES = ["KPI Progres Tabungan", "KPI Tabungan Terkumpul", "KPI Target Tabungan"];

function cloneSheet(originalName, newName, oldDs, newDs) {
  const src = sheets.find((s) => s.includes(`<worksheet `) && s.includes(`name="${originalName}"`));
  if (!src) throw new Error(`Sheet tidak ditemukan untuk diklon: ${originalName}`);
  let out = src.replace(`name="${originalName}"`, `name="${newName}"`);
  out = out.split(oldDs.name).join(newDs.name);
  out = out.replace(`caption="${oldDs.caption}"`, `caption="${newDs.caption}"`);
  out = out.replace(uuid("sheet:" + originalName), uuid("sheet:" + newName));
  return out;
}

const ringkasanByBulan = {};
for (const [sf, , label] of BULAN_SUMBER) {
  const dsBulan = {
    r: SOURCES[`ringkasan_${sf}`],
    t: SOURCES[`transaksi_${sf}`],
    h: SOURCES[`harian_${sf}`],
  };
  const peta = {};
  for (const [namaLama, dsLama, kind] of RINGKASAN_SHEET_DEF) {
    const namaBaru = `${namaLama} (${label})`;
    sheets.push(cloneSheet(namaLama, namaBaru, dsLama, dsBulan[kind]));
    peta[namaLama] = namaBaru;
  }
  for (const nama of TABUNGAN_SHEET_NAMES) peta[nama] = nama;
  ringkasanByBulan[sf] = peta;
}

// Buang sheet lama yang sudah tidak dipakai (digantikan versi per bulan).
// Kebutuhan vs Keinginan versi asli tetap dipakai dashboard "Transaksi dan Audit".
const NAMA_DIBUANG = new Set(
  RINGKASAN_SHEET_DEF.map(([n]) => n).filter((n) => n !== "Kebutuhan vs Keinginan"),
);
for (let i = sheets.length - 1; i >= 0; i -= 1) {
  const m = sheets[i].match(/<worksheet[^>]*name="([^"]+)"/);
  if (m && NAMA_DIBUANG.has(m[1])) sheets.splice(i, 1);
}

/* ------------------------------------------------------------------ */
/* dashboard                                                           */
/* ------------------------------------------------------------------ */

let zoneId = 10;
function z(name, x, y, w, h, extra = "") {
  return `        <zone h="${h}" id="${zoneId++}" name="${esc(name)}" w="${w}" x="${x}" y="${y}"${extra} />`;
}

function textZone(text, x, y, w, h, opts = {}) {
  const { size = 9, color = "#475569", bold = false } = opts;
  return `        <zone h="${h}" id="${zoneId++}" type-v2="text" w="${w}" x="${x}" y="${y}">
          <formatted-text>
            <run bold="${bold ? "true" : "false"}" fontcolor="${color}" fontsize="${size}">${esc(text)}</run>
          </formatted-text>
        </zone>`;
}

function titleZone(x, y, w, h) {
  return `        <zone h="${h}" id="${zoneId++}" type-v2="title" w="${w}" x="${x}" y="${y}" />`;
}

function dashboard({ name, title, size, zones, viewpoints }) {
  return `<dashboard name="${esc(name)}">
  <layout-options>
    <title>
      <formatted-text>
        <run>${esc(title)}</run>
      </formatted-text>
    </title>
  </layout-options>
  <size minheight="${size[1]}" minwidth="${size[0]}" />
  <zones>
    <zone h="100000" id="1" type-v2="layout-basic" w="100000" x="0" y="0">
${zones.join("\n")}
    </zone>
  </zones>
  <simple-id uuid="${uuid("dashboard:" + name)}" />
</dashboard>`;
}

/* --- dashboard Ringkasan: satu untuk Oktober, satu untuk November --- */

const CATATAN_RINGKASAN = {
  oktober: "DATA ASLI — Oktober 2026. Pemasukan Rp1.000.000, pengeluaran Rp960.000, surplus Rp40.000 (rasio 96%). Saldo GoPay Rp100.000; Rp357.944 dialihkan ke tabungan (target Rp4.000.000, progres 8,95%). Rekonsiliasi cocok. November 2026 ada di dashboard terpisah.",
  november: "November 2026 (15 baris). Pemasukan Rp1.000.000, pengeluaran Rp960.000, surplus Rp40.000 (rasio 96%). Saldo dihitung termasuk mutasi bulan ini dan tidak dipakai untuk rekonsiliasi. Dashboard ini sengaja dipisah dari Oktober.",
};

function makeRingkasanZones(m, catatan) {
  return [
    titleZone(0, 0, 100000, 5200),
    textZone(catatan, 1000, 5300, 98000, 5200, { size: 8, color: "#b45309" }),
    // KPI baris 1
    z(m["KPI Pemasukan"], 1000, 11000, 23500, 11000),
    z(m["KPI Pengeluaran"], 25500, 11000, 23500, 11000),
    z(m["KPI Selisih"], 50000, 11000, 23500, 11000),
    z(m["KPI Rasio"], 74500, 11000, 24500, 11000),
    // KPI baris 2
    z(m["KPI Mandiri"], 1000, 22500, 23500, 11000),
    z(m["KPI GoPay"], 25500, 22500, 23500, 11000),
    z(m["KPI SeaBank"], 50000, 22500, 23500, 11000),
    z(m["KPI Total Saldo"], 74500, 22500, 24500, 11000),
    // KPI baris 3 — tabungan
    z(m["KPI Progres Tabungan"], 1000, 34000, 31000, 9000),
    z(m["KPI Tabungan Terkumpul"], 33000, 34000, 31000, 9000),
    z(m["KPI Target Tabungan"], 65000, 34000, 34000, 9000),
    // grafik kategori
    z(m["Pengeluaran per Kategori"], 1000, 44000, 33000, 26000),
    z(m["Pemasukan per Kategori"], 34500, 44000, 33000, 26000),
    z(m["Kebutuhan vs Keinginan"], 68000, 44000, 31000, 26000),
    // grafik harian
    z(m["Arus Kas Harian"], 1000, 71000, 55000, 28000),
    z(m["Kumulatif Pengeluaran"], 56500, 71000, 42500, 28000),
  ];
}

function makeRingkasanViewpoints(m) {
  return [
    m["KPI Pemasukan"], m["KPI Pengeluaran"], m["KPI Selisih"], m["KPI Rasio"],
    m["KPI Mandiri"], m["KPI GoPay"], m["KPI SeaBank"], m["KPI Total Saldo"],
    m["KPI Progres Tabungan"], m["KPI Tabungan Terkumpul"], m["KPI Target Tabungan"],
    m["Pengeluaran per Kategori"], m["Pemasukan per Kategori"], m["Kebutuhan vs Keinginan"],
    m["Arus Kas Harian"], m["Kumulatif Pengeluaran"],
  ];
}

const oktoberZones = makeRingkasanZones(ringkasanByBulan.oktober, CATATAN_RINGKASAN.oktober);
const novemberZones = makeRingkasanZones(ringkasanByBulan.november, CATATAN_RINGKASAN.november);
const oktoberViewpoints = makeRingkasanViewpoints(ringkasanByBulan.oktober);
const novemberViewpoints = makeRingkasanViewpoints(ringkasanByBulan.november);

/* --- dashboard prediksi --- */

const predZones = [
  titleZone(0, 0, 100000, 5200),
  textZone(
    "PERHATIAN: September 2026 dan November 2026 melengkapi jendela model 3 bulan terakhir (Sep–Okt–Nov). Angka di dashboard ini adalah demo model, bukan ramalan finansial, dan tidak menimpa angka aktual.",
    1000, 5300, 98000, 2800, { size: 8, color: "#b45309" },
  ),
  textZone(
    "CARA BACA: Dashboard ini khusus memprediksi PENGELUARAN DESEMBER 2026 dengan MA3 = rata-rata 3 bulan terakhir: (Rp720.000 + Rp960.000 + Rp960.000) / 3 = Rp880.000. ARAH = TURUN Rp80.000 (8,33%) dibanding Nov 2026. Grafik utama 'Perbandingan Pengeluaran' berisi 5 batang: Sep/Okt/Nov = pengeluaran aktual, Des MA3 = kuning, Des regresi = ungu. Hijau = Okt, abu = Sep/Nov, kuning = MA3, ungu = regresi. Dashboard 'Perbandingan Model Prediksi' memuat penjelasan dan metrik kedua model.",
    1000, 8200, 98000, 6200, { size: 8, color: "#475569" },
  ),
  z("KPI Bulan Target", 1000, 14800, 15000, 11500),
  z("KPI Model", 17000, 14800, 16000, 11500),
  z("KPI Prediksi MA3 Desember", 34000, 14800, 24000, 11500),
  z("KPI Dasar Prediksi", 59000, 14800, 18000, 11500),
  z("KPI Arah MA3", 78000, 14800, 20000, 11500),
  z("Perbandingan Pengeluaran", 1000, 26800, 98000, 28000),
  z("Pengeluaran Bulanan", 1000, 55800, 48000, 20000),
  z("Moving Average", 50000, 55800, 49000, 20000),
  z("Tabel Bulanan", 1000, 76800, 98000, 21200),
];

const predViewpoints = [
  "KPI Bulan Target", "KPI Model", "KPI Prediksi MA3 Desember", "KPI Dasar Prediksi",
  "KPI Arah MA3", "Perbandingan Pengeluaran", "Pengeluaran Bulanan",
  "Moving Average", "Tabel Bulanan",
];

/* --- dashboard perbandingan dua model prediksi --- */

const modelZones = [
  titleZone(0, 0, 100000, 5200),
  textZone(
    "PERHATIAN: September 2026 dan November 2026 melengkapi jendela 3 bulan (Sep–Okt–Nov). Desember 2026 belum memiliki data aktual; kedua angka di bawah adalah hasil model, bukan ramalan finansial.",
    1000, 5300, 98000, 2800, { size: 8, color: "#b45309" },
  ),
  textZone(
    "DUA MODEL DESEMBER 2026 — MA3: (Rp720.000 + Rp960.000 + Rp960.000) / 3 = Rp880.000 (TURUN Rp80.000 / 8,33%). REGRESI LINEAR: y = Rp760.000 + Rp120.000 · t, t=0 di Sep, sehingga t=3 (Des) = Rp1.120.000 (NAIK Rp160.000 / 16,67%). Grafik 'Perbandingan Pengeluaran' memuat 5 batang: Sep/Okt/Nov aktual, Des MA3, dan Des regresi. Hijau = Okt, abu = Sep/Nov, kuning = MA3, ungu = regresi.",
    1000, 8200, 98000, 6200, { size: 8, color: "#475569" },
  ),
  textZone(
    "BAHAN ANALISIS: Error in-sample MA3 = MAE Rp106.667 / MAPE 12,96%; regresi = MAE Rp53.333 / MAPE 6,02%. Regresi lebih dekat ke data latih, tetapi dengan hanya 3 titik garis sangat sensitif. MA3 lebih stabil untuk dashboard keuangan pribadi; keputusan final tetap diambil setelah beberapa bulan data nyata tersedia.",
    1000, 14500, 98000, 2800, { size: 8, color: "#6d28d9", bold: true },
  ),
  z("KPI Bulan Target", 1000, 17800, 14000, 9500),
  z("KPI Prediksi MA3 Desember", 25000, 17800, 22000, 9500),
  z("KPI Arah MA3", 48000, 17800, 21000, 9500),
  z("KPI Regresi Desember", 70000, 17800, 29000, 9500),
  z("KPI Dasar Prediksi", 1000, 27800, 30000, 9200),
  z("KPI Arah Regresi", 31000, 27800, 26000, 9200),
  z("KPI Dasar Regresi", 58000, 27800, 41000, 9200),
  z("Perbandingan Pengeluaran", 1000, 37500, 98000, 26000),
  z("Moving Average", 1000, 64000, 48000, 17000),
  z("Regresi Linear", 50000, 64000, 49000, 17000),
  z("Perbandingan Model", 1000, 81500, 98000, 16500),
];

const modelViewpoints = [
  "KPI Bulan Target", "KPI Prediksi MA3 Desember", "KPI Arah MA3", "KPI Regresi Desember",
  "KPI Dasar Prediksi", "KPI Arah Regresi", "KPI Dasar Regresi",
  "Perbandingan Pengeluaran", "Moving Average", "Regresi Linear", "Perbandingan Model",
];

/* --- dashboard detail --- */

const detailZones = [
  titleZone(0, 0, 100000, 5200),
  textZone(
    "Transfer internal, dana titipan, dan penyesuaian rekonsiliasi tidak dihitung sebagai pemasukan/pengeluaran. Rekonsiliasi saldo memakai acuan per 31 Okt 2026.",
    1000, 5300, 98000, 4800, { size: 8, color: "#64748b" },
  ),
  z("Rincian Transaksi", 1000, 11000, 66000, 88000),
  z("Rekonsiliasi Saldo", 68000, 11000, 31000, 33000),
  z("Saldo Total Harian", 68000, 45000, 31000, 25000),
  z("Kebutuhan vs Keinginan", 68000, 71000, 31000, 28000),
];

const detailViewpoints = ["Rincian Transaksi", "Rekonsiliasi Saldo", "Saldo Total Harian", "Kebutuhan vs Keinginan"];

const dashboards = [
  dashboard({ name: "Ringkasan Oktober 2026", title: "Ringkasan Oktober 2026 - Data Asli", size: [1280, 1000], zones: oktoberZones, viewpoints: oktoberViewpoints }),
  dashboard({ name: "Ringkasan November 2026", title: "Ringkasan November 2026", size: [1280, 1000], zones: novemberZones, viewpoints: novemberViewpoints }),
  dashboard({ name: "Prediksi Moving Average", title: "Prediksi Pengeluaran Desember 2026 - MA3 3 Bulan Terakhir", size: [1280, 1000], zones: predZones, viewpoints: predViewpoints }),
  dashboard({ name: "Perbandingan Model Prediksi", title: "Prediksi Desember 2026 - MA3 vs Regresi Linear", size: [1280, 1000], zones: modelZones, viewpoints: modelViewpoints }),
  dashboard({ name: "Transaksi dan Audit", title: "Rincian Transaksi dan Audit Saldo", size: [1280, 1000], zones: detailZones, viewpoints: detailViewpoints }),
];

/* ------------------------------------------------------------------ */
/* windows                                                             */
/* ------------------------------------------------------------------ */

const dashboardWindows = [
  ["Ringkasan Oktober 2026", oktoberViewpoints],
  ["Ringkasan November 2026", novemberViewpoints],
  ["Prediksi Moving Average", predViewpoints],
  ["Perbandingan Model Prediksi", modelViewpoints],
  ["Transaksi dan Audit", detailViewpoints],
];

const windowXml = [];
for (const [name, vp] of dashboardWindows) {
  windowXml.push(`<window class="dashboard" name="${esc(name)}">
  <viewpoints>
${vp.map((v) => `    <viewpoint name="${esc(v)}">
      <zoom type="entire-view" />
    </viewpoint>`).join("\n")}
  </viewpoints>
  <active id="-1" />
  <simple-id uuid="${uuid("window:db:" + name)}" />
</window>`);
}

for (const ws of sheets) {
  const name = ws.match(/<worksheet[^>]*name="([^"]+)"/)[1];
  windowXml.push(`<window class="worksheet" name="${name}">
  <cards>
    <edge name="left">
      <strip size="160">
        <card type="pages" />
        <card type="filters" />
        <card type="marks" />
      </strip>
    </edge>
    <edge name="top">
      <strip size="2147483647">
        <card type="columns" />
      </strip>
      <strip size="2147483647">
        <card type="rows" />
      </strip>
    </edge>
  </cards>
  <viewpoint />
  <simple-id uuid="${uuid("window:ws:" + name)}" />
</window>`);
}

/* ------------------------------------------------------------------ */
/* workbook                                                            */
/* ------------------------------------------------------------------ */

const workbook = `<?xml version='1.0' encoding='utf-8' ?>
<workbook source-build='0.0.0 (0000.22.1219.1642)' source-platform='win' version='18.1' xmlns:user='http://www.tableausoftware.com/xml/user'>
  <document-format-change-manifest>
    <_.fcp.AccessibleZoneTabOrder.true...AccessibleZoneTabOrder />
    <_.fcp.AnimationOnByDefault.true...AnimationOnByDefault />
    <AutoCreateAndUpdateDSDPhoneLayouts />
    <_.fcp.ExplainData_AuthorControls.true...ExplainData_AuthorControls />
    <_.fcp.ExplainData_NullValueExplanation.true...ExplainData_NullValueExplanation />
    <MapboxVectorStylesAndLayers />
    <_.fcp.MarkAnimation.true...MarkAnimation />
    <_.fcp.ObjectModelEncapsulateLegacy.true...ObjectModelEncapsulateLegacy />
    <_.fcp.ObjectModelTableType.true...ObjectModelTableType />
    <_.fcp.SchemaViewerObjectModel.true...SchemaViewerObjectModel />
    <SetMembershipControl />
    <SheetIdentifierTracking />
    <SortTagCleanup />
    <WindowsPersistSimpleIdentifiers />
  </document-format-change-manifest>
  <preferences>
    <preference name='ui.discoverpane.stagingWebContentSwitch' value='1' />
    <preference name='ui.encoding.shelf.height' value='24' />
    <preference name='ui.shelf.height' value='26' />
  </preferences>
  <style>
    <_.fcp.MarkAnimation.true...style-rule element='animation'>
      <format attr='animation-on' value='ao-off' />
    </_.fcp.MarkAnimation.true...style-rule>
  </style>
  <datasources>
${Object.values(SOURCES).map(datasourceXml).join("\n")}
  </datasources>
  <worksheets>
${sheets.join("\n")}
  </worksheets>
  <dashboards>
${dashboards.join("\n")}
  </dashboards>
  <windows>
${windowXml.join("\n")}
  </windows>
  <_.fcp.ExplainData_AuthorControls.true...explain-data enabled-for-viewer="false" extreme-values-enabled-for-all="false">
    <explanation-types>
      <explanation-type enabled="true" type="number-of-records" />
      <explanation-type enabled="true" type="average-of-records" />
      <explanation-type enabled="true" type="aggregated-dimensions" />
      <explanation-type enabled="true" type="distribution-of-records" />
      <explanation-type enabled="true" type="unvisualized-measures" />
      <explanation-type enabled="true" type="extreme-values" />
      <_.fcp.ExplainData_NullValueExplanation.true...explanation-type enabled="true" type="null-value" />
      <explanation-type enabled="true" type="tvd-single-value" />
      <explanation-type enabled="true" type="ad-single-value" />
    </explanation-types>
  </_.fcp.ExplainData_AuthorControls.true...explain-data>
</workbook>
`;

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, workbook, "utf8");
console.log(`Workbook: ${OUT}`);
console.log(`Datasources: ${Object.keys(SOURCES).length}, worksheets: ${sheets.length}, dashboards: ${dashboards.length}`);
console.log(`Data directory: ${DATA_DIR}`);
