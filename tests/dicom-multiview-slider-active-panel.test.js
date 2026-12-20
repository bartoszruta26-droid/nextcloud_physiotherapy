/* SPDX-License-Identifier: MIT */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const folder = "../apps/nextcloud_dicomplus/js/";
const source = fs.readFileSync(path.join(__dirname, folder, "multiview.js"), "utf8");
const PhysioDicomMultiState = require(folder + "multiview-state.js");

function between(start, end) {
  const a = source.indexOf(start), b = source.indexOf(end, a + start.length);
  assert.ok(a >= 0 && b > a);
  return source.slice(a, b);
}
const controls = between("  function controls()", "  function invalidate(");
const navigate = between("  function navigate(", "  function jumpFrom(");
const sliderHandler = between("   slider.addEventListener('input'", "   populate(p);");

function fixture() {
  const attributes = new Map(), requests = [];
  const node = () => ({ setAttribute() {} });
  const byId = new Map();
  const get = id => {
    if (!byId.has(id)) byId.set(id, node());
    return byId.get(id);
  };
  const activeLabel = {};
  const panels = [0, 1].map(number => ({
    number, index: 0, group: { items: [10, 11, 12] },
    settings: { zoom: 1 },
    element: { classList: { toggle(name, active) {
      assert.equal(name, "is-active"); attributes.set(number, active);
    } } }, surface: node()
  }));
  const handlers = [];
  for (const panel of panels) panel.slider = { value: "1", addEventListener(name, fn) {
    assert.equal(name, "input"); handlers[panel.number] = fn;
  } };
  vm.runInNewContext(`
    let active = 0, count = 2, expanded = false, referenceDrag = null;
    let volume = null, building = false, statsBusy = false;
    const overlays = () => {};
    const enqueue = panel => { record(panel.number, panel.index); controls(); };
    ${controls}
    ${navigate}
    for (const [i, p] of panels.entries()) { const slider = p.slider; ${sliderHandler} }
  `, { panels, get, activeLabel, PhysioDicomMultiState, record: (...args) => requests.push(args) });

  return {attributes, requests, get, activeLabel, panels, handlers};
}

test("moving the second comparison slider activates that panel without changing the first", () => {
  const {attributes, requests, get, activeLabel, panels, handlers} = fixture();
  const handler = handlers[1];
  panels[1].slider.value = "3";
  handler();
  assert.deepEqual(requests, [[1, 2]]);
  assert.deepEqual(panels.map(panel => panel.index), [0, 2]);
  assert.deepEqual([...attributes.entries()], [[0, false], [1, true]]);
  assert.equal(activeLabel.textContent, "Aktywne okno: 2");
  assert.equal(get("next").disabled, true);
  assert.equal(get("previous").disabled, false);

  handler();
  panels[1].slider.value = "4";
  handler();
  assert.deepEqual(requests, [[1, 2]]);
  assert.deepEqual(panels.map(panel => panel.index), [0, 2]);
});

test("alternating between sliders restores the selected panel's own navigation limits", () => {
  const {requests, get, activeLabel, panels, handlers} = fixture();
  panels[1].slider.value = "3";
  handlers[1]();
  assert.equal(get("next").disabled, true);

  panels[0].slider.value = "2";
  handlers[0]();
  assert.equal(activeLabel.textContent, "Aktywne okno: 1");
  assert.equal(get("previous").disabled, false);
  assert.equal(get("next").disabled, false);
  assert.deepEqual(panels.map(panel => panel.index), [1, 2]);

  // Activating the second panel at its current frame does not request it again.
  handlers[1]();
  assert.equal(activeLabel.textContent, "Aktywne okno: 2");
  assert.equal(get("next").disabled, true);
  assert.deepEqual(requests, [[1, 2], [0, 1]]);
});
