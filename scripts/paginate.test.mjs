import { test } from "node:test";
import assert from "node:assert/strict";
import { paginate } from "./paginate.mjs";

test("Satu entri dan kolom yang persis penuh", () => {
  assert.deepEqual(paginate({ height: 720, heights: [720] }, new Set([0])),
    [{ from: 0, end: 1, gap: 0 }]);
});

test("Seluruh entri tetap berurutan dan muat, termasuk saat jumlah entri berubah", () => {
  for (const n of [1, 2, 37, 625, 2685, 3107]) {
    const heights = Array.from({ length: n }, (_, i) => 30 + (i * 27) % 50 + (i % 110 === 0 ? 180 : 0));
    const starts = new Set(heights.map((_, i) => i).filter(i => i % 110 === 0));
    const cols = paginate({ height: 720, heights }, starts);
    let next = 0;
    for (const col of cols) {
      assert.equal(col.from, next);
      assert.ok(col.end > col.from);
      const content = heights.slice(col.from, col.end).reduce((a, b) => a + b);
      assert.ok(content + (col.end - col.from - 1) * col.gap <= 720 + 1e-6);
      next = col.end;
    }
    assert.equal(next, n);
  }
});

test("Data kosong atau entri terlalu tinggi menghentikan pembuatan PDF", () => {
  for (const heights of [[], [721], [60, NaN], [0]]) {
    assert.throws(() => paginate({ height: 720, heights }, new Set([0])));
  }
});
