#!/usr/bin/env node
// Kamus Bahasa Sambas - PDF builder.
// Input : dataset/database.sqlite + dataset/manifest.json (release repo sambasku/database)
// Output: out/data.json + out/Kamus-Bahasa-Sambas-v{N}.pdf (dikompilasi Typst)

import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

const opt = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};
const dbPath = path.resolve(opt("db", path.join(root, "dataset", "database.sqlite")));
const manifestPath = path.resolve(opt("manifest", path.join(root, "dataset", "manifest.json")));
const outDir = path.resolve(opt("out", path.join(root, "out")));
const typstBin = opt("typst", process.env.TYPST_BIN || "typst");
const contributorsBase = opt("contributors", process.env.KAMUS_CONTRIBUTORS_API || "");

// Huruf matematika unicode (mis. "𝘣𝘢𝘵𝘶") tidak punya glyph di font PDF -> NFKC
// jadi huruf biasa; en dash disamakan jadi hyphen ASCII.
const cleanText = (s) => (s || "").normalize("NFKC").replace(/\u2013/g, "-").trim();

// Nama kontributor dibersihkan: buang emoji (font PDF tidak punya glyph emoji)
// + variation selector/zero-width joiner, rapikan spasi.
const cleanName = (s) =>
  (s || "")
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();

// Daftar kontributor dari API publik produksi (nama tampilan saja, tanpa data akun lain).
async function fetchContributors(base) {
  const names = [];
  let cursor = "";
  for (let page = 0; page < 20; page++) {
    const url = `${base}?limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`;
    const res = await fetch(url, {
      headers: { "user-agent": "kamus-sambas-pdf (+https://github.com/sambasku/kamus-sambas-pdf)" },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const d = (await res.json()).data;
    for (const it of d.items) names.push(cleanName(it.display_name) || cleanName(it.username));
    if (!d.has_more || !d.next_cursor) return names;
    cursor = d.next_cursor;
  }
  throw new Error("halaman kontributor lebih dari 20");
}

async function main() {
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const db = new DatabaseSync(dbPath, { readOnly: true });
const all = (sql, ...params) => db.prepare(sql).all(...params);

const langId = all("SELECT id FROM languages WHERE code = ?", "IDN")[0]?.id;
if (!langId) throw new Error("Bahasa IDN tidak ditemukan di database");

const group = (rows, key, pick) => {
  const m = new Map();
  for (const r of rows) (m.get(r[key]) ?? m.set(r[key], []).get(r[key])).push(pick(r));
  return m;
};

// Senses: words (published) x meanings (published) x word_classes.
// Ungkapan dikecualikan dari kamus (permintaan Tuan); idiom & peribahasa tetap.
const senseRows = all(`
  SELECT w.id, w.lemma, w.word_type, w.usage_labels,
         m.id AS meaning_id, m.order_index, m.definition,
         wc.code AS class_code
  FROM words w
  JOIN meanings m ON m.word_id = w.id AND m.status = 'published'
  LEFT JOIN word_classes wc ON wc.id = m.word_class_id
  WHERE w.status = 'published' AND w.word_type != 'ungkapan'
  ORDER BY m.order_index`);

const transByMeaning = group(
  all("SELECT meaning_id, translation_text FROM meaning_translations WHERE language_id = ?", langId),
  "meaning_id",
  (r) => cleanText(r.translation_text),
);
const ipaByWord = group(
  all("SELECT word_id, value FROM pronunciations WHERE status = 'published' AND notation = 'ipa'"),
  "word_id",
  (r) => cleanText(r.value),
);
const examplesByMeaning = group(
  all("SELECT meaning_id, source_sentence, target_sentence FROM examples WHERE status = 'published'"),
  "meaning_id",
  (r) => [cleanText(r.source_sentence), cleanText(r.target_sentence || "")],
);
const variantsByWord = group(
  all("SELECT word_id, form FROM word_variants ORDER BY form"),
  "word_id",
  (r) => cleanText(r.form),
);

// Definisi yang isinya cuma label kelas kata ("kata sifat (ks)") = noise, buang.
const classNoise =
  /^(kb|ks|kk|kp|kata (benda|kerja|sifat|keterangan|ganti|depan|bilangan|sambung|seru|sandang|tugas|pakai))( \((kb|ks|kk|kp)\))?\.?$/i;
const norm = (s) => s.toLowerCase().replace(/\s+/g, " ").trim();

const entries = new Map();
for (const r of senseRows) {
  let e = entries.get(r.id);
  if (!e) {
    const lemma = cleanText(r.lemma);
    let usage = [];
    try {
      usage = JSON.parse(r.usage_labels || "[]");
    } catch {
      usage = [];
    }
    e = {
      lemma,
      type: r.word_type === "word" ? "" : cleanText(r.word_type),
      usage,
      ipa: [...new Set(ipaByWord.get(r.id) ?? [])],
      variants: [...new Set(variantsByWord.get(r.id) ?? [])].filter(
        (v) => norm(v) !== norm(lemma),
      ),
      senses: [],
      examples: [],
    };
    entries.set(r.id, e);
  }

  let def = cleanText(r.definition);
  const translations = transByMeaning.get(r.meaning_id) ?? [];
  if (def === "-" || def === "") def = "";
  if (def && classNoise.test(def)) def = "";
  if (def && translations.some((t) => norm(t) === norm(def))) def = "";
  if (def === "" && translations.length === 0) continue;

  e.senses.push({
    cls: r.class_code && r.class_code !== "umum" ? r.class_code : "",
    def,
    trans: translations,
  });
  for (const ex of examplesByMeaning.get(r.meaning_id) ?? []) e.examples.push(ex);
}

const list = [...entries.values()].filter((e) => e.senses.length > 0);

// Urut abjad: lowercase, buang diakritik + apostrof (glottal stop Sambas)
const fold = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/['`]/g, "")
    .trim();
list.sort(
  (a, b) =>
    fold(a.lemma).localeCompare(fold(b.lemma), "id") ||
    a.lemma.localeCompare(b.lemma, "id"),
);

const groupsMap = new Map();
for (const e of list) {
  const ch = e.lemma[0];
  const letter = /[a-z]/i.test(ch) ? ch.toUpperCase() : "Lainnya";
  if (!groupsMap.has(letter)) groupsMap.set(letter, []);
  groupsMap.get(letter).push(e);
}
const groups = [...groupsMap].map(([letter, es]) => ({ letter, entries: es }));

mkdirSync(outDir, { recursive: true });

let contributors = [];
if (contributorsBase) {
  try {
    const raw = (await fetchContributors(contributorsBase)).filter(Boolean);
    const seen = new Set();
    contributors = raw.filter((n) => {
      const k = n.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    // API sudah urut abjad; jaga-jaga kalau tidak
    contributors.sort((a, b) => a.localeCompare(b, "id"));
  } catch (err) {
    console.warn(`kontributor gagal diambil (${err.message}), PDF tanpa daftar nama`);
  }
}

const payload = {
  title: "Kamus Bahasa Sambas",
  version: manifest.release_version,
  released: (manifest.released_at || "").slice(0, 10),
  built: new Date().toISOString().slice(0, 10),
  entryCount: list.length,
  contributorCount: contributors.length,
  contributors,
  groups,
};
writeFileSync(path.join(outDir, "data.json"), JSON.stringify(payload, null, 1));
console.log(
  `entri: ${list.length} | huruf: ${groups.length} | dataset: v${manifest.release_version}`,
);

const pdfPath = path.join(outDir, `Kamus-Bahasa-Sambas-v${manifest.release_version}.pdf`);
const run = spawnSync(
  typstBin,
  ["compile", "--root", root, path.join(root, "template.typ"), pdfPath],
  { stdio: "inherit" },
);
if (run.error || run.status !== 0) {
  console.error(`typst gagal: ${run.error ?? `exit ${run.status}`}`);
  process.exit(1);
}
console.log(pdfPath);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
