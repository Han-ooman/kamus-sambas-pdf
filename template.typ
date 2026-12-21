// Kamus Bahasa Sambas - template PDF. Data dibaca dari out/data.json (lihat scripts/build-pdf.mjs).
#let data = json("out/data.json")

#set document(
  title: "Kamus Bahasa Sambas",
  author: "SambasKu",
  description: "Kamus dwibahasa Sambas - Indonesia: kata, peribahasa, dan idiom Bahasa Sambas dengan padanan Bahasa Indonesia. Dihasilkan dari dataset terbuka SambasKu.",
  keywords: (
    "kamus bahasa sambas",
    "bahasa sambas",
    "kamus sambas",
    "kamus bahasa daerah",
    "kamus dwibahasa",
    "kosakata sambas",
    "peribahasa sambas",
    "SambasKu",
  ),
)

#set text(font: "Libertinus Serif", size: 9pt, lang: "id", region: "ID", hyphenate: true)
#set par(justify: false, leading: 0.62em)

#let navy = rgb("#14356b")
#let muted = rgb("#4a5a6e")
#let ink = rgb("#141c26")
#let hairline = rgb("#c8d2de")
#let state-letter = state("kamus-letter", "")

// ---------- Sampul ----------
#page(margin: (x: 2.2cm, y: 2.5cm), fill: navy, numbering: none)[
  #v(0.5fr)
  #align(center)[#image("assets/logo-horizontal.png", width: 8cm)]
  #v(3.5fr)
  #text(size: 11pt, fill: rgb("#b9d2f2"), tracking: 0.18em)[KAMUS DWIBAHASA]
  #v(0.4em)
  #text(size: 44pt, weight: "bold", fill: white)[Kamus#linebreak()Bahasa Sambas]
  #v(0.6em)
  #text(size: 13pt, fill: rgb("#dce8f7"))[Sambas - Indonesia]
  #v(4fr)
  #text(size: 10.5pt, fill: rgb("#dce8f7"))[
    Dataset v#data.version (#data.released) #h(1fr) #data.entryCount entri
  ]
  #v(0.6em)
  #line(length: 100%, stroke: 0.5pt + rgb("#5a7cb5"))
  #v(0.5em)
  #text(size: 9pt, fill: rgb("#9fb6d8"))[
    Dihasilkan otomatis dari dataset terbuka sambasku.com, dibuat #data.built
  ]
]

// ---------- Isi kamus ----------
#pagebreak()

#set page(
  paper: "a4",
  columns: 2,
  margin: (top: 2cm, bottom: 1.8cm, x: 1.4cm),
  header: context {
    let l = state-letter.get()
    if l != "" [
      #set text(size: 8pt, fill: muted)
      #grid(columns: (1fr, auto), [Kamus Bahasa Sambas], [#l])
      #v(-0.55em)
      #line(length: 100%, stroke: 0.35pt + hairline)
    ]
  },
  footer: context [
    #set text(size: 7.5pt, fill: muted)
    #grid(
      columns: (1fr, auto),
      align: (left, right),
      [SambasKu - sambasku.com],
      [#counter(page).display()],
    )
  ],
)

#counter(page).update(1)

#let sense-line(i, multi, s) = pad(left: 1.2em)[
  #par(hanging-indent: 1.7em)[
    #if multi [#text(weight: "bold", fill: navy)[#(i + 1).]#h(0.45em)]
    #if s.cls != "" [#text(style: "italic", fill: muted, size: 0.86em)[(#s.cls)]#h(0.4em)]
    #if s.trans.len() > 0 [#text(weight: "bold", fill: ink)[#s.trans.join("; ")]]
    #if s.def != "" [
      #if s.trans.len() > 0 [#h(0.35em)#text(fill: muted)[:]#h(0.35em)] #text(fill: muted, size: 0.93em)[#s.def]
    ]
  ]
]

#let entry(e) = block(above: 0.85em, below: 0.85em, breakable: true)[
  #set par(justify: false, hanging-indent: 1.2em, leading: 0.62em, spacing: 0.62em)
  #text(size: 1.1em, weight: "bold", fill: navy)[#e.lemma]
  #if e.ipa.len() > 0 [#h(0.4em)#text(size: 0.86em, style: "italic", fill: muted)[#e.ipa.map(i => "/" + i + "/").join(" ")]]
  #if e.type != "" [#h(0.4em)#text(size: 0.86em, style: "italic", fill: muted)[(#e.type)]]
  #if e.usage.len() > 0 [#h(0.4em)#text(size: 0.86em, style: "italic", fill: muted)[(#e.usage.join(", "))]]
  #if e.variants.len() > 0 [#h(0.4em)#text(size: 0.86em, fill: muted)[var.: #e.variants.join(", ")]]
  #linebreak()
  #for (i, s) in e.senses.enumerate() [#sense-line(i, e.senses.len() > 1, s)]
  #for ex in e.examples [
    #pad(left: 1.2em)[
      #par[
        #text(style: "italic", fill: muted)[contoh:]#h(0.4em)#ex.at(0)
        #if ex.at(1) != "" [#h(0.4em)#text(fill: muted)[\= #ex.at(1)]]
      ]
    ]
  ]
]

#let letter-heading(l) = block(above: 1.1em, below: 0.85em, width: 100%, breakable: false)[
  #align(center)[#text(size: 14.5pt, weight: "bold", fill: navy)[#l]]
]

#for g in data.groups [
  #state-letter.update(g.letter)
  #letter-heading(g.letter)
  #for e in g.entries [#entry(e)]
]

// ---------- Halaman kredit & kontributor ----------
// Pakai #page(columns: 1): #columns(1) tidak mengembalikan lebar penuh di
// halaman 2 kolom (konten tetap terkurung satu kolom halaman, kolom seksi
// jadi sempit dan nama wrap).
#if data.contributorCount + data.verifierCount + data.teamCount > 0 [
  #page(columns: 1)[
    #v(2.2cm)
    #align(center)[
      #image("assets/logo-horizontal-light.png", width: 6.5cm)
      #v(0.8em)
      #text(size: 16pt, weight: "bold", fill: navy)[Kontributor]
      #v(0.5em)
      #text(size: 9.5pt, fill: muted)[
        Disusun bersama warga Sambas, #data.verifierCount verifikator, dan #data.teamCount tim inti komunitas SambasKu
      ]
    ]
    #v(1.2em)

    #let section-title(t) = block(above: 0.9em, below: 0.35em)[
      #text(size: 10.5pt, weight: "bold", fill: navy)[#t]
    ]
    // columns() itu flow, bukan balance: list pendek (tim, verifikator) numpuk
    // di kolom 1. Untuk itu pakai grid row-major. columns() dipakai kontributor
    // karena daftarnya bisa ratusan nama (isi per kolom, turun lalu ke kanan).
    #let grid-rows(rows, ncols, fmt) = block(width: 100%, breakable: true)[
      #set text(size: 8pt)
      #set par(justify: false)
      #grid(
        columns: (1fr,) * ncols,
        column-gutter: 1em,
        row-gutter: 0.5em,
        ..rows.enumerate().map(((i, n)) => [
          #text(fill: muted)[#(i + 1).]#h(0.35em)#fmt(n)
        ])
      )
    ]
    #let num-rows(rows, ncols, fmt) = block(width: 100%, breakable: true)[
      #set text(size: 8pt)
      #set par(justify: false)
      #columns(ncols)[
        #for (i, n) in rows.enumerate() [
          #block(above: 0.28em, below: 0.28em)[
            #text(fill: muted)[#(i + 1).]#h(0.35em)#fmt(n)
          ]
        ]
      ]
    ]

    #if data.teamCount > 0 [
      #section-title[Tim SambasKu]
      #grid-rows(data.team, 2, (n) => [#n.name#h(0.5em)#text(size: 0.88em, fill: muted)[#n.role]])
    ]
    #if data.verifierCount > 0 [
      #section-title[Verifikator]
      #grid-rows(data.verifiers, 3, (n) => [#n])
    ]
    #if data.contributorCount > 0 [
      #section-title[Kontributor]
      #num-rows(data.contributors, 4, (n) => [#n])
    ]
    #v(1.5fr)
  ]
]

// ---------- Kolofon ----------
#state-letter.update("")
#page(columns: 1)[
  #v(1fr)
  #align(center)[
    #image("assets/logo-horizontal-light.png", width: 5cm)
    #v(0.9em)
    #text(size: 12pt, weight: "bold", fill: navy)[Kamus Bahasa Sambas]
    #v(0.6em)
    #text(size: 9pt, fill: muted)[
      Dataset v#data.version, data dirilis #data.released, PDF dibuat #data.built. #linebreak()
      #data.entryCount entri: kata, peribahasa, dan idiom Bahasa Sambas dengan padanan Indonesia. #linebreak()
      #linebreak()
      Data kamus (c) SambasKu, dilisensikan CC BY-SA 4.0. #linebreak()
      creativecommons.org/licenses/by-sa/4.0 #linebreak()
      PDF ini karya turunan dan berbagi lisensi yang sama dengan datanya. #linebreak()
      #linebreak()
      Sumber data: github.com/sambasku/database #linebreak()
      Generator PDF: github.com/sambasku/kamus-sambas-pdf #linebreak()
      sambasku.com
    ]
  ]
  #v(2fr)
]
