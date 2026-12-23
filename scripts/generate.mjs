#!/usr/bin/env node
// Build from the official release without overwriting a local SQLite database.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { gunzipSync } from "node:zlib";

const root = path.resolve(import.meta.dirname, "..");
const repo = "https://github.com/sambasku/database/releases";
const dir = mkdtempSync(path.join(tmpdir(), "kamus-sambas-"));
const run = (...args) => execFileSync(process.execPath, args, { cwd: root, stdio: "inherit" });

async function get(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(120_000) });
  if (!res.ok) throw new Error(`Unduhan gagal: HTTP ${res.status} (${url})`);
  return Buffer.from(await res.arrayBuffer());
}

try {
  const meta = await get(`${repo}/latest/download/manifest.json`);
  const { release_version: version, database } = JSON.parse(meta);
  if (!Number.isSafeInteger(version) || version <= 0 || database?.file !== "database.sqlite.gz") {
    throw new Error("Manifest rilis kamus tidak sesuai.");
  }
  // Pin both files to the same tag even if a new latest release appears.
  const url = `${repo}/download/v${version}`;
  const [compressed, checksums] = await Promise.all([
    get(`${url}/database.sqlite.gz`), get(`${url}/SHA256SUMS`),
  ]);
  const digest = createHash("sha256").update(compressed).digest("hex");
  const expected = checksums.toString().match(/^([\da-f]{64})\s+\*?database\.sqlite\.gz\s*$/m)?.[1];
  if (digest !== expected || digest !== database.sha256 || compressed.length !== database.size) {
    throw new Error("Ukuran atau SHA256 dataset berbeda dari rilis resmi.");
  }

  const db = path.join(dir, "database.sqlite");
  const manifest = path.join(dir, "manifest.json");
  writeFileSync(db, gunzipSync(compressed));
  writeFileSync(manifest, meta);
  run("scripts/build-pdf.mjs", "--db", db, "--manifest", manifest);
  if (process.argv.includes("--check")) run("scripts/check-pdf.mjs");

  mkdirSync(path.join(root, "site"), { recursive: true });
  copyFileSync(path.join(root, "out", `Kamus-Bahasa-Sambas-v${version}.pdf`),
    path.join(root, "site", "Kamus-Bahasa-Sambas.pdf"));
  console.log("Selesai. Buka site/Kamus-Bahasa-Sambas.pdf");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
