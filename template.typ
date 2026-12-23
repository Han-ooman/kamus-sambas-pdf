// Data dan rencana kolom dibuat oleh scripts/build-pdf.mjs.
#let data = json(sys.inputs.at("data", default: "out/data.json"))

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

#let navy = rgb("122b50")
#let blue = rgb("143d69")
#let ink = rgb("202e3a")
#let muted = rgb("46596b")
#let teal = rgb("086666")
#let brass = rgb("885814")
#let gold = rgb("e8b958")
#let line-color = rgb("c9d2d9")
#let linen = rgb("faf7f0")
#let serif = ("Lora", "Libertinus Serif")
#let col-width = (210mm - 2 * 43pt - 31pt) / 2
#let depth = 297mm - 122pt
#set text(font: ("DM Sans", "Libertinus Serif"), size: 10.15pt, lang: "id", region: "ID",
  fill: ink, hyphenate: false, ligatures: false, top-edge: "cap-height", bottom-edge: "baseline")
#set par(justify: false, leading: 6.2pt, spacing: 0pt, linebreaks: "optimized")
#show heading: it => it.body

#let items = data.groups.enumerate().map(((gi, g)) =>
  g.entries.enumerate().map(((i, e)) => (e: e, gi: gi, first: i == 0))
).flatten()
#let flower(w) = image("assets/bunga.svg", width: w, alt: "")
#let destination(i) = label("huruf-" + str(i))
#let title(s, size) = text(font: serif, size: size, weight: "bold", fill: navy, s)
#let aside(s, color: muted) = text(size: 9.45pt, fill: color, s)
#let caption(s) = text(size: 9.5pt, style: "italic", fill: brass, s)
#let section(gi) = {
  let group = data.groups.at(gi)
  block(height: 48pt, width: 100%, inset: (top: 5pt), spacing: 0pt)[
    #grid(columns: (auto, 1fr, auto), align: horizon, column-gutter: 11pt,
      [#heading(level: 1, title(group.letter, if group.letter.len() > 1 { 17pt } else { 34pt }))#destination(gi)],
      grid(columns: (1fr, auto, 1fr), align: horizon, column-gutter: 5pt,
        line(length: 100%, stroke: .6pt + gold), flower(32pt),
        line(length: 100%, stroke: .6pt + gold)),
      text(size: 9.6pt, weight: "bold", fill: teal)[#group.entries.len() entri])
  ]
}
#let meaning(s) = {
  if s.cls != "" {
    text(size: 9.6pt, style: "italic", fill: teal)[(#s.cls)]
    h(3.5pt)
  }
  let gloss = s.trans.join("; ")
  if s.def == "" {
    gloss
  } else {
    if s.trans.len() > 0 {
      strong(gloss)
      [#h(2pt):#h(2.6pt)]
    }
    text(fill: rgb("334656"), size: 9.95pt, s.def)
  }
}
#let entry(row) = block(width: col-width, inset: (top: 2pt, bottom: 4.5pt), spacing: 0pt, breakable: false)[
  // Jaga bentuk ulang dan alternatif bertanda / tetap dalam satu baris jika muat.
  #show regex("\\S+[-/]\\S+"): token => context {
    if measure(token).width < col-width - 28pt { box(token) } else { token }
  }
  #let e = row.e
  #if row.first { section(row.gi) }
  #stack(dir: ttb, spacing: 6.5pt,
    [
      #text(size: 11.8pt, font: serif, weight: "bold", fill: blue, e.lemma)
      #for ipa in e.ipa { h(5pt); text(size: 9.6pt, style: "italic", fill: teal)[/#ipa/] }
      #if e.type != "" { h(5pt); caption([(#e.type)]) }
      #if e.usage.len() > 0 { h(5pt); caption([(#e.usage.join(", "))]) }
      #if e.variants.len() > 0 { h(5pt); aside([var.: #e.variants.join(", ")]) }
    ],
    ..e.senses.enumerate().map(((i, s)) =>
      pad(left: 8pt, if e.senses.len() == 1 { meaning(s) } else {
        grid(columns: (if e.senses.len() >= 10 { 19pt } else { 13.5pt }, 1fr),
          text(size: 9.5pt, weight: "bold", fill: brass)[#(i + 1).], meaning(s))
      })
    ),
    ..e.examples.map(ex => pad(left: 8pt, block(stroke: (left: 1.2pt + gold), inset: (left: 6pt))[
      #text(size: 9.3pt, weight: "bold", style: "italic", fill: brass)[contoh:]
      #text(size: 9.8pt, style: "italic", fill: teal, ex.first())
      #if ex.last() != "" { aside([\= #ex.last()]) }
    ])),
  )
]
#let metrics() = context {
  let heights = items.map(row => measure(entry(row), width: col-width).height.pt())
  [#metadata((heights: heights, height: depth.pt())) <metrics>]
}
// Halaman pembuka dan penutup menggunakan ukuran A4 yang sama dengan isi.
#let at-y(y, body) = place(top + center, dy: y, body)
#let catalog() = page(paper: "a4", margin: 0pt, fill: rgb("102745"))[
  #set text(fill: white)
  #at-y(55pt, link("https://sambasku.com", image("assets/logo-horizontal.png", width: 158pt, alt: "SambasKu")))
  #at-y(159pt, grid(columns: (60pt, auto, 60pt), align: horizon, column-gutter: 19pt,
    line(length: 60pt, stroke: gold + .6pt),
    text(size: 10.7pt, fill: rgb("f2cf88"), weight: "bold", tracking: 3.1pt)[KAMUS DWIBAHASA],
    line(length: 60pt, stroke: gold + .6pt)))
  #at-y(197pt, link(<indeks>, text(font: "Cormorant Garamond", size: 76.5pt, weight: "bold")[Kamus Bahasa]))
  #at-y(268pt, link(<indeks>, text(font: "Cormorant Garamond", size: 122pt, weight: "bold", fill: rgb("f9cf76"))[Sambas]))
  #at-y(389pt, text(font: serif, size: 18.4pt, tracking: .35pt)[Sambas - Indonesia])
  #at-y(442pt, image("assets/tenun.svg", width: 100%, alt: "Ornamen tenun"))
  #at-y(743pt, block(width: 210mm - 112pt)[
    #text(size: 10.8pt)[Dataset v#data.version (#data.released)]#h(1fr)#text(size: 11.2pt, weight: "bold")[#data.entryCount entri]
    #v(15pt)
    #line(length: 100%, stroke: rgb("516070") + .6pt)
    #v(17pt)
    #align(center, text(size: 10.1pt, fill: rgb("d4deea"))[
      Dihasilkan otomatis dari dataset terbuka sambasku.com, dibuat #data.built
    ])
  ])
  #metadata("cover") <sampul>
]
#let guide(name) = context {
  let t = text(font: serif, size: 11pt, weight: "bold", fill: blue, name)
  let w = measure(t).width
  if w > 172pt { scale(x: 172pt / w * 100%, y: 100%, reflow: true, t) } else { t }
}
#let header(first: "", last: "") = block(width: 100%)[
  #grid(columns: (1fr, auto, 1fr), align: (left + horizon, center + horizon, right + horizon),
    guide(first),
    link(<sampul>, text(weight: "bold", size: 9.7pt, tracking: .58pt, fill: muted, data.title)),
    guide(last))
  #v(5pt)
  #grid(columns: (1fr, auto, 1fr), align: horizon, column-gutter: 5pt,
    line(length: 100%, stroke: .6pt + line-color), flower(25pt),
    line(length: 100%, stroke: .6pt + line-color))
]
#let footer(index: false) = context {
  let num = counter(page).get().first()
  let site = link("https://sambasku.com", text(size: 9.1pt, fill: muted)[SambasKu - sambasku.com])
  let folio = title(str(num), 12.3pt)
  let nav = text(weight: "bold", size: 9.2pt, fill: teal, if index { link(<sampul>)[Sampul] } else { link(<indeks>)[Indeks] })
  line(length: 100%, stroke: .6pt + line-color)
  v(11pt)
  grid(columns: (1fr, auto, 1fr), align: (left + horizon, center + horizon, right + horizon),
    if calc.even(num) { folio } else { site },
    nav,
    if calc.even(num) { site } else { folio })
}
#let margins = (x: 43pt, top: 60pt, bottom: 57pt)
#let index-page() = page(paper: "a4", margin: margins, header: header(), footer: footer(index: true),
  header-ascent: 11pt, footer-descent: 16pt)[
  #v(10pt)
  #heading(level: 1, title("Indeks huruf", 33pt)) <indeks>
  #v(18pt)
  #text(size: 11pt, fill: muted)[Pilih huruf untuk membuka bagiannya. Pilih Indeks di kaki halaman untuk kembali.]
  #v(22pt)
  #let row-h = calc.min(25.25pt, 556pt / data.groups.len())
  #let labels = ("HURUF", "RENTANG KATA", "ENTRI", "HALAMAN")
  #table(
    columns: (48pt, 1fr, 62pt, 103pt), rows: (27pt, row-h),
    stroke: (x, y) => (bottom: .5pt + line-color),
    fill: (_, y) => if y == 0 {navy},
    align: (center + horizon, left + horizon, right + horizon, right + horizon),
    inset: (x: 14pt, y: 0pt),
    table.header(..labels.enumerate().map(((i, s)) => table.cell(
      inset: if i == 0 {0pt} else {(x: 14pt, y: 0pt)},
      text(size: 8.35pt, weight: "bold", fill: white, tracking: 1.05pt, s)))),
    ..data.groups.enumerate().map(((i, g)) => {
      let dest = destination(i)
      let names = g.entries.first().lemma
      if g.entries.len() > 1 { names += "   –   " + g.entries.last().lemma }
      (
        table.cell(inset: 0pt, link(dest, title(g.letter, if g.letter.len() > 1 {9pt} else {14.4pt}))),
        link(dest, text(size: 10.8pt, names)),
        link(dest, text(size: 10.35pt, fill: muted, str(g.entries.len()))),
        context link(dest, text(size: 11pt, fill: teal, weight: "bold", str(counter(page).at(dest).first()))),
      )
    }).flatten(),
  )
  #v(21pt)
  #pad(x: 14pt)[
    #link(<kredit>, text(size: 10.9pt, weight: "bold", fill: navy)[Kontributor, lisensi, dan sumber data])
    #h(1fr)
    #context link(<kredit>, text(size: 11pt, weight: "bold", fill: teal, str(counter(page).at(<kredit>).first())))
  ]
]
#let column(col) = stack(dir: ttb, spacing: col.gap * 1pt, ..items.slice(col.from, col.end).map(entry))
#let tabs(first, last) = context {
  let right-side = calc.odd(counter(page).get().first())
  let step = (depth - 28pt) / calc.max(1, data.groups.len() - 1)
  for i in range(first, last + 1) {
    let l = data.groups.at(i).letter
    place(top + (if right-side {right} else {left}), dy: 60pt + i * step,
      link(destination(i),
        block(width: 22pt, height: calc.min(28pt, step - 1pt), fill: blue, stroke: (bottom: 2pt + gold))[
          #align(center + horizon, text(font: serif, size: 11.2pt, fill: white, weight: "bold", if l.len() == 1 {l} else {"…"}))
        ]))
  }
}
#let dictionary() = {
  for i in range(0, data.columns.len(), step: 2) {
    let cols = data.columns.slice(i, calc.min(i + 2, data.columns.len()))
    let first = items.at(cols.first().from)
    let last = items.at(cols.last().end - 1)
    page(paper: "a4", margin: margins, header: header(first: first.e.lemma, last: last.e.lemma),
      footer: footer(), header-ascent: 11pt, footer-descent: 16pt, foreground: tabs(first.gi, last.gi))[
      #grid(columns: (col-width, 31pt, col-width), align: (left, center, left),
        column(cols.first()), line(end: (0pt, depth), stroke: .45pt + rgb("d7dfe1")),
        if cols.len() > 1 { column(cols.last()) })
    ]
  }
}
#let web(url) = link("https://" + url, text(size: 11.3pt, weight: "bold", fill: teal, url))
#let notes() = page(paper: "a4", margin: margins, fill: linen, footer: footer(), footer-descent: 16pt,
  background: place(top, image("assets/tepi.svg", width: 100%, alt: "")))[
  #set text(size: 11.8pt)
  #v(28pt)
  #align(center)[
    #link("https://sambasku.com", image("assets/logo-horizontal-light.png", width: 177pt, alt: "SambasKu"))
    #v(28pt)
    #heading(level: 1, title(data.title, 30.5pt)) <kredit>
    #v(24pt)
    #text(size: 11.4pt, fill: muted)[Dataset v#data.version, data dirilis #data.released, PDF dibuat #data.built.]
    #v(12pt)
    #text(size: 11.4pt, fill: muted)[#data.entryCount entri: kata, peribahasa, dan idiom Bahasa Sambas dengan padanan Indonesia.]
  ]
  #v(34pt)
  #pad(x: 19pt)[
    #grid(columns: (1fr, auto, 1fr), align: horizon, column-gutter: 6pt,
      line(length: 100%, stroke: .6pt + gold), flower(38pt), line(length: 100%, stroke: .6pt + gold))
    #if data.contributorCount > 0 [
      #v(32pt)
      #title("Kontributor", 21pt)
      #v(20pt)
      Disusun bersama warga Sambas
      #for (i, name) in data.contributors.enumerate() [
        #v(15pt)
        #text(weight: "bold", fill: brass)[#(i+1).] #h(6pt) #text(weight: "bold", fill: blue, name)
      ]
    ]
    #v(45pt)
    #title("Lisensi", 21pt)
    #v(21pt)
    Data kamus (c) SambasKu, dilisensikan CC BY-SA 4.0.
    #v(14pt)
    #web("creativecommons.org/licenses/by-sa/4.0")
    #v(14pt)
    PDF ini karya turunan dan berbagi lisensi yang sama dengan datanya.
    #v(45pt)
    #title("Sumber", 21pt)
    #v(21pt)
    #grid(columns: (101pt, 1fr), row-gutter: 16pt,
      [Sumber data:], web("github.com/sambasku/database"),
      [Generator PDF:], web("github.com/sambasku/kamus-sambas-pdf"))
    #v(16pt)
    #web("sambasku.com")
  ]
]
#if "measure" in sys.inputs {
  metrics()
} else {
  catalog()
  index-page()
  dictionary()
  notes()
}
