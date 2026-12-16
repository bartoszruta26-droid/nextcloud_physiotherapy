/* SPDX-License-Identifier: MIT */
const assert = require("node:assert/strict");
const test = require("node:test");
const { prepareCsv } = require("../js/exercise-import.js");

const fields = [
  ["description", 12000, "Źródło: lokalny CSV (licencja niezweryfikowana)."],
  ["precautions", 6000, "Zweryfikuj instrukcje i przydatność ćwiczenia przed użyciem."]
];
for (const [column, limit, notice] of fields) {
  test(`CSV ${column} reserves room for its notice and counts Unicode code points`, () => {
    const capacity = limit - Array.from(notice).length - 1;
    const exact = "🟦".repeat(capacity - 2) + "\nZ";
    const csv = [
      `title,category,${column}`,
      `Próba A,fitness,"${exact}"`,
      `Próba B,fitness,"${exact}Z"`,
      "Próba C,fitness,"
    ].join("\r\n");
    const result = prepareCsv(csv);
    assert.deepEqual(result.items.map(row => row.title), ["Próba A", "Próba C"]);
    assert.equal(result.rejected, 1);
    assert.equal(result.rejectionReasons.other, 1);
    assert.equal(result.duplicates, 0);
    assert.equal(Array.from(result.items[0][column]).length, limit);
    assert.equal(result.items[0][column], notice + "\n" + exact);
    assert.equal(result.items[1][column], notice);
  });
}
