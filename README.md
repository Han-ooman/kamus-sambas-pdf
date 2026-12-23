# Kamus Bahasa Sambas

Generator kamus dwibahasa Sambas–Indonesia. PDF memuat dua kolom, indeks huruf yang bisa diklik, kata pertama dan terakhir di setiap halaman, serta penanda huruf di tepi. Pilih **Indeks** di kaki halaman untuk kembali ke daftar huruf.

[PDF di situs SambasKu](https://kamus.sambasku.com/Kamus-Bahasa-Sambas.pdf) · [Dataset](https://github.com/sambasku/database) · [Arsip rilis](https://github.com/sambasku/kamus-sambas-pdf/releases)

## Buat PDF terbaru di komputer

Pasang [Node.js 24](https://nodejs.org/) atau lebih baru dan [Typst 0.15.1](https://github.com/typst/typst/releases/tag/v0.15.1). Pastikan perintah `typst --version` berjalan atau tentukan lokasi program melalui variabel `TYPST_BIN`. Font dan ornamen sudah tersedia dalam folder `assets`.

Buka terminal di folder yang memuat `package.json` dan jalankan satu perintah.

```sh
npm run generate
```

Skrip mengambil rilis terbaru dari `sambasku/database`, memeriksa ukuran dan SHA256, lalu memanggil `scripts/build-pdf.mjs`. Unduhan sementara dibersihkan setelah proses selesai. Database lokal tetap utuh.

| Hasil | Kegunaan |
| --- | --- |
| `site/Kamus-Bahasa-Sambas.pdf` | PDF siap dibuka dan disajikan di situs |
| `out/Kamus-Bahasa-Sambas-v{N}.pdf` | PDF dengan nomor versi dataset |
| `out/data.json` | Isi kamus dan susunan kolom berdasarkan ukuran teks |

Untuk pemeriksaan teks sebelum menyalin PDF ke folder situs, pasang Poppler dengan utilitas `pdftotext`, lalu jalankan `npm run generate -- --check`. Pemeriksaan ini dijalankan otomatis di GitHub Actions.

## Pasang di repositori

1. Salin isi folder proyek ini ke direktori utama repositori. Sertakan folder tersembunyi `.github`, folder `assets` dan `scripts`, berkas `template.typ`, `package.json`, `.gitattributes`, `.gitignore`, serta berkas di `site`. Pertahankan direktori `.git` milik repositori tujuan.
2. Tinjau perubahan, lalu masukkan perubahan ke cabang `main`. GitHub Actions memerlukan izin untuk membuat rilis dan memperbarui berkas PDF di cabang itu.
3. Buka **Actions → Generate & Release Kamus PDF** untuk memeriksa hasil. Pemicu manual tersedia melalui **Run workflow**. Gunakan cabang `main` untuk memperbarui situs. Pemicu manual di cabang lain hanya menguji pembuatan PDF.

Alur kerja berjalan setiap Senin pukul 00.00 WIB. Perubahan templat, font, ornamen, skrip, konfigurasi npm, atau alur kerja di `main` juga memicu pembuatan ulang PDF. Jadwal mingguan melewati penerbitan jika tag dataset sudah tersedia. Perubahan desain dan pemicu manual dapat memperbarui PDF situs untuk versi yang sama sambil mempertahankan arsip rilis lama.

Integrasi Git Cloudflare Pages yang digunakan proyek ini menyajikan folder `site` dari cabang `main`. Perubahan pada PDF di folder itu saja tidak memicu pembuatan ulang.

## Gunakan dataset lokal

Untuk membangun ulang tanpa mengunduh data, letakkan `database.sqlite` dan `manifest.json` dari rilis yang sama di `dataset`, lalu jalankan `npm run build`. Hasilnya berada di `out`. Jika kedua berkas tidak ada, perintah ini melewati pembuatan PDF agar penerapan situs statis tetap berjalan. Gunakan `npm run generate` untuk selalu mengambil data terbaru.

Lokasi masukan dan keluaran dapat ditentukan secara terpisah.

```sh
node scripts/build-pdf.mjs --db dataset/database.sqlite --manifest dataset/manifest.json --out out
npm run verify
npm test
```

## Cara kerja dan pemeriksaan

- `scripts/build-pdf.mjs` mempertahankan pemilihan entri dari generator asli. Kata, idiom, dan peribahasa dengan status terbit disertakan. Kategori `ungkapan` tetap dikecualikan. Jumlah entri PDF karena itu dapat berbeda dari jumlah seluruh baris di database.
- `template.typ` menentukan desain sampul, isi, indeks, kredit, dan lisensi. Ubah berkas ini untuk menyesuaikan tampilan.
- `scripts/render.mjs` meminta Typst mengukur teks setiap entri. `scripts/paginate.mjs` menghitung batas kolom dan jarak antarkata tanpa memisahkan satu entri. Jumlah halaman mengikuti data. Jika satu entri melebihi tinggi satu kolom, proses berhenti dengan nomor entri agar teks tidak terpotong.
- `scripts/check-pdf.mjs` membandingkan teks di setiap halaman dengan data hasil penyusunan dan memeriksa nomor halaman di indeks. Spasi dan pergantian baris diabaikan. Ejaan, kapitalisasi, aksen, dan tanda baca diperiksa.
- `npm test` menguji pembagian kolom pada berbagai ukuran data. `npm run verify` memeriksa PDF yang sudah ada di folder `out`.

## Kredit dan lisensi

Warga Sambas menyusun data kamus. SambasKu menyediakan dataset dengan lisensi [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). PDF menggunakan lisensi yang sama. Edisi ini memperbarui tata letak dan menambahkan navigasi.

Kedua logo horizontal berasal dari proyek SambasKu. Berkas lisensi SIL Open Font License untuk Cormorant Garamond, Lora, dan DM Sans berada di `assets/fonts`.
