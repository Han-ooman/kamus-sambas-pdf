# kamus-sambas-pdf

Kamus Bahasa Sambas (Sambas - Indonesia) bentuk PDF, digenerate otomatis dari
latest release dataset [sambasku/database](https://github.com/sambasku/database).

## Cara kerja

- GitHub Action jalan mingguan (Senin 00:00 WIB) + manual (`workflow_dispatch`)
- Ambil latest release dataset, verifikasi SHA256, build PDF via Typst
- Rilis PDF di repo ini dengan tag = versi dataset (`v8`, `v9`, ...)
- Dataset belum berubah (tag sudah ada) = skip, tidak buat rilis duplikat

## Struktur

| File | Fungsi |
|------|--------|
| `scripts/build-pdf.mjs` | Baca `database.sqlite` (`node:sqlite`), susun entri, tulis `out/data.json`, panggil Typst |
| `template.typ` | Layout PDF: sampul, isi 2 kolom, header per huruf, kolofon |
| `.github/workflows/generate-release.yml` | Download dataset, build, rilis mingguan |

## Isi kamus

- Kata, peribahasa, ungkapan, idiom (status published), urut abjad per huruf
- Per entri: lemma, IPA (jika ada), varian, label pemakaian (kasar, informal, dll),
  kelas kata, padanan Indonesia, definisi, contoh kalimat (jika ada)
- Kata published tanpa makna terbit (16 dari 2735 di v8) tidak ikut dimuat

## Kredit & lisensi

- Halaman kontributor: nama diambil dari API publik produksi
  `api.sambasku.com/api/v1/users/contributors` saat build (kalau gagal, PDF tetap
  jadi tanpa daftar nama)
- Data kamus dilisensikan CC BY-SA 4.0 (repo `sambasku/database`);
  PDF = karya turunan, berbagi lisensi yang sama
- Logo: `assets/logo.png`

## Build lokal

```bash
mkdir -p dataset
gh release download latest -R sambasku/database --dir dataset \
  --pattern database.sqlite.gz --pattern manifest.json --pattern SHA256SUMS
gunzip dataset/database.sqlite.gz

# typst di PATH, atau arahkan TYPST_BIN
npm run build
```

Butuh Node >= 24 (`node:sqlite`) dan binary [Typst](https://github.com/typst/typst/releases).
Hasil: `out/Kamus-Bahasa-Sambas-v{N}.pdf`.
