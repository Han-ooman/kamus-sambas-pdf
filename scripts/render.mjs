import { mkdtempSync, rmSync, writeFileSync, copyFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { paginate } from "./paginate.mjs";

const root = path.resolve(import.meta.dirname, "..");

// The intermediate data stays inside the Typst root even if --out points
// elsewhere. Do not read a previous build's out/data.json by accident.
export function render(data, outDir, typstBin) {
  const stage = mkdtempSync(path.join(root, ".kamus-"));
  const input = path.join(stage, "data.json");
  const options = [
    "--root", root, "--font-path", path.join(root, "assets/fonts"),
    "--ignore-system-fonts", "--input", `data=${path.basename(stage)}/data.json`,
  ];
  function typst(...args) {
    const run = spawnSync(typstBin, args, {
      cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], maxBuffer: 16 * 1024 * 1024,
    });
    if (run.error?.code === "ENOENT") throw new Error("Typst tidak ditemukan. Instal Typst 0.15.1 atau atur TYPST_BIN.");
    if (run.error) throw run.error;
    if (run.status !== 0) throw new Error(`Typst ${args[0]} gagal (exit ${run.status})`);
    return run.stdout;
  }

  try {
    if (!Number.isSafeInteger(data.version) || data.version < 1) throw new Error("Versi dataset tidak valid");
    const starts = new Set();
    let count = 0;
    for (const group of data.groups) {
      starts.add(count);
      count += group.entries.length;
    }
    if (!count || count !== data.entryCount) throw new Error("Jumlah entri tidak sesuai");
    writeFileSync(input, JSON.stringify(data));
    const metrics = JSON.parse(typst("eval", ...options, "--in", "template.typ",
      "--input", "measure=yes", "query(<metrics>).first().value"));
    if (metrics.heights.length !== count) throw new Error("Pengukuran entri tidak lengkap");
    const columns = paginate(metrics, starts);
    writeFileSync(input, JSON.stringify({ ...data, columns }, null, 1));
    const filename = `Kamus-Bahasa-Sambas-v${data.version}.pdf`;
    typst("compile", ...options, "template.typ", path.join(stage, filename));
    copyFileSync(input, path.join(outDir, "data.json"));
    copyFileSync(path.join(stage, filename), path.join(outDir, filename));
    console.log(path.join(outDir, filename));
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}
