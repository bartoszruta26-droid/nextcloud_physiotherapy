/* SPDX-License-Identifier: MIT */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../js/plans.js"), "utf8");
const start = source.indexOf(" function downloadText(");
const end = source.indexOf(" async function load(", start);
assert.ok(start >= 0 && end > start);

function fixture(confirmed = true) {
  const created = [], revoked = [], clicks = [], jobs = [];
  const status = { textContent: "" };
  let fail = true;
  const exports = vm.runInNewContext(source.slice(start, end) + "\n({ download, downloadText })", {
    Blob, status,
    confirm: () => confirmed,
    PhysioPlanText: { format: p => p.title },
    URL: {
      createObjectURL(blob) { created.push(blob); return "blob:fake-" + created.length; },
      revokeObjectURL(url) { revoked.push(url); }
    },
    document: {
      createElement(tag) {
        assert.equal(tag, "a");
        return { click() {
          clicks.push([this.href, this.download]);
          if (fail) throw new Error("synthetic download failure");
        } };
      }
    },
    setTimeout(run, delay) { assert.ok(delay > 0); jobs.push(run); }
  });
  return { exports, created, revoked, clicks, jobs, status, allowClick() { fail = false; } };
}

for (const [format, handler] of [["json", "download"], ["txt", "downloadText"]]) {
  test(format + " release is scoped to the failed and retried download respectively", () => {
    const h = fixture();
    const plan = { id: "fake", title: "Fikcyjny konspekt", revision: 3 };
    assert.throws(() => h.exports[handler](plan), /synthetic download failure/);
    assert.equal(h.status.textContent, "");
    assert.equal(h.jobs.length, 1);
    h.allowClick();
    h.exports[handler](plan);
    assert.equal(h.created.length, 2);
    assert.deepEqual(h.clicks, [
      ["blob:fake-1", "konspekt." + format],
      ["blob:fake-2", "konspekt." + format]
    ]);
    assert.deepEqual(h.revoked, []);
    assert.equal(h.jobs.length, 2);
    h.jobs[0]();
    assert.deepEqual(h.revoked, ["blob:fake-1"]);
    h.jobs[1]();
    assert.deepEqual(h.revoked, ["blob:fake-1", "blob:fake-2"]);
  });
}

test("cancelled text export never creates a URL or schedules cleanup", () => {
  const h = fixture(false);
  h.exports.downloadText({ title: "Nie zapisuj" });
  assert.deepEqual([h.created.length, h.jobs.length, h.clicks.length], [0, 0, 0]);
  assert.equal(h.status.textContent, "");
});
