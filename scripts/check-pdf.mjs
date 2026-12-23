#!/usr/bin/env node
// Compare every page of the final PDF with the JSON passed to Typst.
// Ignore line wrapping and spacing, but retain accents, punctuation and case.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

const dir = path.resolve(process.argv[2] ?? path.join(import.meta.dirname, "../out"));
const data = JSON.parse(readFileSync(path.join(dir, "data.json"), "utf8"));
const pdf = path.join(dir, `Kamus-Bahasa-Sambas-v${data.version}.pdf`);
const pages = execFileSync("pdftotext", ["-raw", "-enc", "UTF-8", pdf, "-"], {
  encoding: "utf8", maxBuffer: 64 * 1024 * 1024,
}).trim().split("\f");
const compact = s => s.replace(/\s/gu, "");
const rows = data.groups.flatMap(g => g.entries.map((e, i) => ({ g, e, first: i === 0 })));
const columns = data.columns;
assert.equal(pages.length, Math.ceil(columns.length / 2) + 3, "Jumlah halaman tidak sesuai");
assert.equal(rows.length, data.entryCount);

function entry({ g, e, first }) {
  const text = [first ? g.letter + g.entries.length + "entri" : "", e.lemma];
  for (const ipa of e.ipa) text.push(`/${ipa}/`);
  if (e.type) text.push(`(${e.type})`);
  if (e.usage.length) text.push(`(${e.usage.join(", ")})`);
  if (e.variants.length) text.push("var.:", e.variants.join(", "));
  e.senses.forEach((s, i) => {
    if (e.senses.length > 1) text.push(`${i + 1}.`);
    if (s.cls) text.push(`(${s.cls})`);
    text.push(s.trans.join("; "));
    if (s.def && s.trans.length) text.push(":");
    text.push(s.def);
  });
  for (const [source, target] of e.examples) text.push("contoh:", source, target ? "=" + target : "");
  return text.join("");
}

let cursor = 0;
for (let i = 0; i < columns.length; i += 2) {
  const num = i / 2 + 3;
  const start = cursor;
  for (const col of columns.slice(i, i + 2)) {
    assert.equal(col.from, cursor);
    assert.ok(col.end > cursor && col.end <= rows.length);
    cursor = col.end;
  }
  const group = rows.slice(start, cursor);
  const head = group[0].e.lemma + data.title + group.at(-1).e.lemma;
  const target = compact(head + group.map(entry).join(""));
  const actual = compact(pages[num - 1]);
  if (!actual.startsWith(target)) {
    let j = 0;
    while (j < target.length && actual[j] === target[j]) j++;
    throw new Error(`Teks berbeda di halaman ${num}. Data “${target.slice(j, j + 35)}”, PDF “${actual.slice(j, j + 35)}”.`);
  }
  for (const { first, g } of group) {
    if (!first) continue;
    const last = g.entries.length > 1 ? "–" + g.entries.at(-1).lemma : "";
    const item = g.letter + g.entries[0].lemma + last + g.entries.length + num;
    assert.ok(compact(pages[1]).includes(compact(item)), `Indeks huruf ${g.letter} salah`);
  }
}
assert.equal(cursor, rows.length);
console.log(`PDF terverifikasi. ${cursor} entri, ${data.groups.length} kelompok, ${pages.length} halaman.`);
