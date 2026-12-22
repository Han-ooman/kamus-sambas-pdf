#!/usr/bin/env node
// Kamus Bahasa Sambas - PDF builder.
// Input : dataset/database.sqlite + dataset/manifest.json (release repo sambasku/database)
// Output: out/data.json + out/Kamus-Bahasa-Sambas-v{N}.pdf (dikompilasi Typst)

import { DatabaseSync } from "node:sqlite";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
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

// Huruf matematika unicode (mis. "𝘣𝘢𝘵𝘶") tidak punya glyph di font PDF -> NFKC
// jadi huruf biasa; en dash disamakan jadi hyphen ASCII.
const cleanText = (s) => (s || "").normalize("NFKC").replace(/\u2013/g, "-").trim();

// Halaman kredit sengaja dikosongkan dari daftar per nama (keputusan Tuan):
// daftar role-based dari API publik (/users/contributors, /users/verifiers,
// /about/team) bukan atribusi penyusun kamus ini dan masih berisi akun
// sistem/test. Sekarang cuma satu baris kolektif. Ganti dengan sumber nyata
// saat sqlite dataset sudah ekspor atribusi per-entri (created_by).
const credits = { contributors: ["Warga Sambas"] };

async function main() {
  // Cloudflare Pages (Git integration) menjalankan `npm run build` via
  // auto-detect, tanpa dataset (dataset hanya diunduh di CI GitHub). Situs
  // di CF statis (output dir site/), jadi build tanpa dataset = no-op sukses,
  // bukan error. Tidak pakai env CF_PAGES/CI - build system CF baru tidak
  // men-setnya. CI GitHub tidak kena guard: dataset selalu diunduh duluan,
  // dan kalau download gagal job berhenti sebelum sampai sini.
  if (!existsSync(manifestPath) && existsSync(path.join(root, "site", "index.html"))) {
    console.log("Build: dataset tidak ada - skip (di CF Pages memang tidak ada; lokal: unduh dataset dulu, lihat README).");
    return;
  }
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

const payload = {
  title: "Kamus Bahasa Sambas",
  version: manifest.release_version,
  released: (manifest.released_at || "").slice(0, 10),
  built: new Date().toISOString().slice(0, 10),
  entryCount: list.length,
  contributorCount: credits.contributors.length,
  contributors: credits.contributors,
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
