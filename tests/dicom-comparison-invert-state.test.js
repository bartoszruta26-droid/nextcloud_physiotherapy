/* SPDX-License-Identifier: MIT */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const source = fs.readFileSync(path.join(__dirname, "../apps/nextcloud_dicomplus/js/multiview.js"), "utf8");
const start = source.indexOf("  function controls()");
const end = source.indexOf("  function invalidate(", start);
const input = source.split("\n").find(line => line.includes("get('invert').addEventListener('change'"));
assert.ok(start >= 0 && end > start && input);

test("comparison panels keep independent negative-display states", () => {
  const controls = new Map(), renders = [];
  const panels = [0,1].map(number => ({
    number, displayed: true, settings: {invert: false, zoom: 1},
    element: {classList: {toggle(){}}}, surface: {setAttribute(){}}
  }));
  const activeLabel = {};
  function get(id) {
    if (!controls.has(id)) controls.set(id, {
      setAttribute(){}, addEventListener(name, callback){this[name] = callback;}
    });
    return controls.get(id);
  }
  const activate = vm.runInNewContext(`
    let active = 0, referenceDrag = null;
    const count = 2, expanded = false, building = false, statsBusy = false, volume = null;
    function overlays(){}
    ${source.slice(start,end)}
    ${input}
    controls();
    activate
  `, {panels, activeLabel, get, enqueue(panel){renders.push(panel.number);}});

  get("invert").checked = true;
  get("invert").change();
  assert.deepEqual(panels.map(p => p.settings.invert), [true,false]);
  activate(1);
  assert.equal(activeLabel.textContent, "Aktywne okno: 2");
  assert.equal(get("invert").checked, false);
  activate(0);
  assert.equal(get("invert").checked, true);
  assert.deepEqual(renders, [0], "switching panels alone does not enqueue a render");

  panels[1].displayed = false;
  activate(1);
  assert.equal(get("invert").disabled, true);
  get("invert").checked = true;
  get("invert").change(); // synthetic invocation; a disabled control must not update state
  assert.deepEqual(panels.map(p => p.settings.invert), [true,false]);
  assert.deepEqual(renders, [0]);
});
