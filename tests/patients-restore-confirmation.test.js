/* SPDX-License-Identifier: MIT */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../apps/nextcloud_patients/js/patients.js"), "utf8");
const start = source.indexOf("button(a,'Przywróć',async()=>");
const end = source.indexOf(");}}", source.indexOf("await load();", start) + 13);
assert.ok(start >= 0 && end > start);
const restoreBinding = source.slice(start, end + 1);

function fixture(confirmed) {
  const events = [];
  let callback, settle;
  const pending = new Promise(resolve => { settle = resolve; });
  const context = {
    a: {}, r: { id: "fixture-one", revision: 6 }, medicalPatient: { id: "fixture-one" },
    button(_element, label, run) { assert.equal(label, "Przywróć"); callback = run; },
    confirm() { events.push(["confirm"]); return confirmed; },
    req(url, method, payload) {
      events.push([url, method, payload.revision]);
      return pending;
    },
    closeMedical() { events.push(["close"]); context.medicalPatient = null; },
    async load() { events.push(["load"]); }
  };
  vm.runInNewContext(restoreBinding, context);
  return { events, context, settle, run: callback };
}

test("declining restore leaves the open card and list untouched", async () => {
  const h = fixture(false);
  await h.run();
  assert.deepEqual(h.events, [["confirm"]]);
  assert.equal(h.context.medicalPatient.id, "fixture-one");
});

for (const switched of [false, true]) {
  test("restore refreshes after confirmation and only closes its own card: switched=" + switched, async () => {
    const h = fixture(true);
    const running = h.run();
    const request = ["/fixture-one/restore", "POST", 6];
    assert.deepEqual(h.events, [["confirm"], request]);
    if (switched) h.context.medicalPatient = { id: "fixture-two" };
    h.settle();
    await running;
    assert.deepEqual(h.events, switched
      ? [["confirm"], request, ["load"]]
      : [["confirm"], request, ["close"], ["load"]]);
    assert.equal(h.context.medicalPatient?.id ?? null, switched ? "fixture-two" : null);
  });
}
