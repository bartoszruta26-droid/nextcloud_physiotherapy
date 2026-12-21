/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const PhysioCatalogueFilter = require('../js/catalogue-filter.js');

const source = readFileSync(path.join(__dirname, '../js/catalogue.js'), 'utf8');
function element(tag = '') {
  const attributes = new Map(), listeners = new Map(), classes = new Set();
  return {
    tag, value: '', checked: false, dataset: {}, children: [], disabled: false,
    setAttribute: (k, v) => attributes.set(k, v),
    getAttribute: k => attributes.get(k),
    classList: {
      toggle: (k, enabled) => enabled ? classes.add(k) : classes.delete(k),
      contains: k => classes.has(k),
    },
    append(...children) { this.children.push(...children); },
    replaceChildren(...children) { this.children = children; },
    get options() { return this.children; },
    addEventListener: (name, listener) => listeners.set(name, listener),
    emit(name, event = {}) { listeners.get(name)(event); },
  };
}

const cases = [
  ["#physio-area-arm", "arm", ["Łokieć"]],
  ["#physio-area-torso", "torso", ["Klatka"]],
  ["#physio-area-leg", "", ["Klatka", "Kolano", "Łokieć"]],
  ["#physio-area-arm?search=próba", "", ["Klatka", "Kolano", "Łokieć"]],
  ["#physio-area-torso-extra", "", ["Klatka", "Kolano", "Łokieć"]],
];
for (const [hash, selected, titles] of cases) {
  test("catalogue atlas handles only exact area fragments: " + hash, async () => {
    const nodes = new Map();
    const get = id => {
      if (!nodes.has(id)) nodes.set(id, element());
      return nodes.get(id);
    };
    const atlas = get("atlas");
    atlas.open = false;
    const items = ["arm", "torso", "leg"].map(area => {
      const button = element("button"), shape = element("path");
      button.dataset.area = shape.dataset.area = area;
      button.setAttribute("aria-pressed", "false");
      return { area, button, shape };
    });
    atlas.querySelectorAll = selector => items.map(item =>
      selector.startsWith("button") ? item.button : item.shape);
    const rows = [
      { id:"a", title:"Łokieć", bodyRegion:"Łokieć" },
      { id:"t", title:"Klatka", bodyRegion:"Klatka piersiowa" },
      { id:"l", title:"Kolano", bodyRegion:"Kolano" },
    ].map(row => Object.freeze({ ...row, category:"fitness" }));
    const requests = [];
    get("app").dataset.api = "/synthetic/catalogue";
    vm.runInNewContext(source, {
      document: {
        getElementById: id => get(id.replace(/^physio-/, "")),
        createElement: element,
      },
      location: { hash },
      OC: { requestToken: "fixture" },
      PhysioCatalogueFilter,
      fetch: async (url, { method }) => {
        requests.push([url, method]);
        return {ok:true, json:async () => rows};
      },
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(atlas.open, Boolean(selected));
    for (const {area, button, shape} of items) {
      assert.equal(button.getAttribute("aria-pressed"), String(area === selected));
      assert.equal(shape.classList.contains("selected"), area === selected);
    }
    assert.deepEqual(get("list").children.filter(node => node.tag === "article")
      .map(node => node.children[0].textContent), titles);
    assert.equal(get("search").value, "");
    assert.deepEqual(requests, [["/synthetic/catalogue", "GET"]]);
  });
}
