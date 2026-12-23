// All distances are measured by Typst in points, including the heading of
// each new letter. A break is only allowed between two complete entries.
export function paginate({ height, heights }, starts) {
  const n = heights.length;
  const targetGap = 8;
  const minGap = 4.7;
  if (!n || !(height > 0)) throw new Error("Kamus kosong atau ukuran halaman tidak valid");
  heights.forEach((h, i) => {
    if (!(h > 0 && h <= height)) {
      throw new Error(`Entri ke-${i + 1} tidak muat di satu kolom. PDF tidak diterbitkan.`);
    }
  });

  // Minimise variations in spacing across the whole book. Track parity so
  // the final page has two columns, unless there is only one short column.
  const best = Array.from({ length: n + 1 }, () => [null, null]);
  best[0][0] = { cost: 0 };
  for (let from = 0; from < n; from++) {
    let used = 0;
    for (let end = from + 1; end <= n; end++) {
      used += heights[end - 1];
      const gaps = end - from - 1;
      const rest = height - used;
      if (rest < gaps * minGap) break;
      const gap = gaps ? Math.min(11, rest / gaps) : 0;
      const slack = rest - gap * gaps;
      const cost = (gap - targetGap) ** 2 + (slack / 6) ** 2
        + (starts.has(from) ? 0 : 17)
        + (end < n && starts.has(end - 1) && !starts.has(end) ? 18 : 0);
      for (const parity of [0, 1]) {
        const prev = best[from][parity];
        if (!prev) continue;
        const total = prev.cost + cost;
        if (total < (best[end][1 - parity]?.cost ?? Infinity)) {
          best[end][1 - parity] = { cost: total, from, gap };
        }
      }
    }
  }

  const columns = [];
  let parity = best[n][0] && best[n][0].cost <= (best[n][1]?.cost ?? Infinity) + 600 ? 0 : 1;
  for (let end = n; end > 0; parity = 1 - parity) {
    const { from, gap } = best[end][parity];
    columns.push({ from, end, gap: Math.floor(gap * 1000) / 1000 });
    end = from;
  }
  return columns.reverse();
}
