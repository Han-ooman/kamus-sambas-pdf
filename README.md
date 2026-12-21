# Kamus Bahasa Sambas - Kamus Dwibahasa Sambas Indonesia (PDF)

Kamus Bahasa Sambas bentuk PDF: kata, peribahasa, ungkapan, dan idiom Bahasa
Sambas (Kalimantan Barat) dengan padanan Bahasa Indonesia. Gratis, teksnya
bisa dicari (bukan hasil scan), dan diupdate otomatis setiap minggu dari
dataset terbuka [sambasku/database](https://github.com/sambasku/database).

- PDF versi terbaru (URL stabil): <https://kamus.sambasku.com/Kamus-Bahasa-Sambas.pdf>
- Landing page: <https://kamus.sambasku.com/>
- Arsip per versi dataset: [releases](https://github.com/sambasku/kamus-sambas-pdf/releases)
- Ribuan entri, ratusan kontributor komunitas, CC BY-SA 4.0

## Isi kamus

- Kata, peribahasa, dan idiom (status published; `ungkapan` sengaja dikecualikan), urut abjad per huruf
- Per entri: lemma, ucap baca IPA (jika ada), varian kata, label pemakaian
  (kasar, informal, halus, dll), kelas kata, padanan Indonesia, definisi,
  dan contoh kalimat (jika ada)
- Halaman kredit: tiga seksi bernomor - tim inti (API `/about/team`, dengan
  peran), verifikator (`/users/verifiers`), dan satu baris kolektif
  "Warga Sambas" di seksi Kontributor. Daftar user per nama sengaja
  dikosongkan dulu: endpoint `/users/contributors` role-based (bukan atribusi
  penyusun kamus) dan masih berisi akun sistem/test; menunggu atribusi
  per-entri tersedia di dataset. Kalau fetch API gagal, PDF tetap jadi
  (seksi kosong dilewati)

## Cara kerja

- GitHub Action mingguan (Senin 00:00 WIB) + manual (`workflow_dispatch`)
- Ambil latest release dataset, verifikasi SHA256, build PDF via Typst
  (font Libertinus Serif), rilis di repo ini dengan tag = versi dataset
  (`v8`, `v9`, ...). Dataset belum berubah (tag sudah ada) = skip,
  tidak buat rilis duplikat
- Saat rilis baru: PDF terbaru juga dideploy ke GitHub Pages dengan custom domain
  `kamus.sambasku.com` (URL stabil, bisa diindex mesin pencari); metadata PDF
  (title, description, keywords) diisi target pencarian "kamus bahasa sambas"
- Prasyarat domain (sekali saja): DNS Cloudflare record CNAME `kamus` ->
  `sambasku.github.io` dengan status "DNS only" (jangan proxy/orange cloud,
  supaya sertifikat HTTPS GitHub bisa terbit), lalu aktifkan "Enforce HTTPS"
  di Settings > Pages setelah deploy pertama

## Struktur

| File | Fungsi |
|------|--------|
| `scripts/build-pdf.mjs` | Baca `database.sqlite` (`node:sqlite`), susun entri, tulis `out/data.json`, panggil Typst |
| `template.typ` | Layout PDF: sampul, isi 2 kolom, header per huruf, kontributor, kolofon, metadata SEO |
| `site/index.html` | Landing page GitHub Pages (SEO + link PDF stabil) |
| `assets/logo-horizontal.png` | Logo SambasKu versi horizontal untuk latar gelap |
| `.github/workflows/generate-release.yml` | Download dataset, build, rilis mingguan, deploy Pages |

## Kredit & lisensi

- Data kamus dilisensikan CC BY-SA 4.0 (repo `sambasku/database`);
  PDF = karya turunan, berbagi lisensi yang sama
- Logo: sumber `assets/logo/logo_horizontal_alpha_dark.png` (superroot),
  diresample 1024px lebar

## Build lokal

```bash
mkdir -p dataset
gh release download latest -R sambasku/database --dir dataset \
  --pattern database.sqlite.gz --pattern manifest.json --pattern SHA256SUMS
gunzip dataset/database.sqlite.gz

# typst di PATH, atau arahkan TYPST_BIN
npm run build
# dengan halaman kontributor:
node scripts/build-pdf.mjs --contributors https://api.sambasku.com/api/v1/users/contributors
```

Butuh Node >= 24 (`node:sqlite`) dan binary [Typst](https://github.com/typst/typst/releases).
Hasil: `out/Kamus-Bahasa-Sambas-v{N}.pdf`.

Kata kunci: kamus bahasa sambas, bahasa sambas, kamus sambas, kosakata
sambas, dialek sambas, kamus bahasa daerah kalimantan barat, kamus dwibahasa,
peribahasa sambas, unduh kamus pdf.
