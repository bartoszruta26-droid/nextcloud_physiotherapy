/* SPDX-License-Identifier: MIT */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../apps/nextcloud_dicomplus/js/multiview.js"), "utf8");
const start = source.indexOf("  function activate(");
const end = source.indexOf("\n  function invalidate(", start);
assert.ok(start >= 0 && end > start);

function fixture(expanded = true) {
  const calls = [];
  const labels = [];
  const activeClasses = [];
  const anchor = {};
  const grid = { dataset: expanded ? {expanded: "1"} : {} };
  const panels = Array.from({length: 4}, (_, number) => ({
    number,
    element: { classList: { toggle(name, on) { assert.equal(name, "is-active"); activeClasses[number] = on; } } },
    surface: { setAttribute(name, value) { assert.equal(name, "aria-label"); labels[number] = value; } }
  }));
  const harness = vm.runInNewContext(source.slice(start, end) + `
    ({ activate, snapshot: () => [active, referenceDrag] })
  `, {
    panels, grid, expanded, active: 0, count: 2, referenceDrag: anchor,
    fit: panel => calls.push("fit:" + panel.number),
    controls: () => calls.push("controls"),
    overlays: () => calls.push("overlays")
  });
  return { ...harness, calls, labels, activeClasses, grid, anchor };
}

test("changing active panel updates the enlarged panel and the accessible active label together", () => {
  const h = fixture();
  h.activate(1);
  assert.deepEqual(Array.from(h.snapshot()), [1, null]);
  assert.equal(h.grid.dataset.expanded, "2");
  assert.deepEqual(h.activeClasses, [false, true, false, false]);
  assert.deepEqual(h.labels, [
    "Okno 1; strzałki zmieniają obraz", "Okno 2, aktywne; strzałki zmieniają obraz",
    "Okno 3; strzałki zmieniają obraz", "Okno 4; strzałki zmieniają obraz"
  ]);
  assert.deepEqual(h.calls, ["fit:0", "fit:1", "fit:2", "fit:3", "controls", "overlays"]);
});

test("focus in the same panel does not cancel the current reference gesture", () => {
  const h = fixture(false);
  h.activate(0);
  assert.deepEqual(Array.from(h.snapshot()), [0, h.anchor]);
  assert.equal(h.grid.dataset.expanded, undefined);
  assert.deepEqual(h.activeClasses, [true, false, false, false]);
  assert.deepEqual(h.calls, ["controls", "overlays"]);
});

test("hidden panels cannot take over an expanded viewport or change the current label", () => {
  const h = fixture();
  h.activate(2);
  h.activate(-1);
  assert.deepEqual(Array.from(h.snapshot()), [0, h.anchor]);
  assert.equal(h.grid.dataset.expanded, "1");
  assert.deepEqual(h.activeClasses, []);
  assert.deepEqual(h.labels, []);
  assert.deepEqual(h.calls, []);
});
