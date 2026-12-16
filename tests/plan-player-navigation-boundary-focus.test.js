/* SPDX-License-Identifier: MIT */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const PhysioPlanPlayer = require("../js/plan-player-core.js");
const source = fs.readFileSync(path.join(__dirname, "../js/plan-player.js"), "utf8");

function emitter(fields) {
  const listeners = new Map();
  return Object.assign(fields, {
    addEventListener(type, fn) { listeners.set(type, fn); },
    click() { listeners.get("click")?.(); }
  });
}

for (const action of ["next", "previous", "unrelated"]) {
  test("Step navigation transfers only the focus of a disabled control: " + action, () => {
    const nodes = new Map();
    const root = { hidden: true, contains: () => false };
    const document = emitter({ activeElement: null, getElementById: getNode });
    function getNode(id) {
      if (id === "physio-plan-player") return root;
      if (!nodes.has(id)) nodes.set(id, emitter({ focus() { document.activeElement = this; } }));
      return nodes.get(id);
    }
    const get = name => getNode("physio-player-" + name);
    const window = emitter({});
    vm.runInNewContext(source, { document, window, PhysioPlanPlayer, performance: { now: () => 0 } });
    window.PhysioPlayerUI.open({ items: [
      { title: "Fikcyjny krok A", durationSeconds: 5 },
      { title: "Fikcyjny krok B", durationSeconds: 2 }
    ] });
    get("next").focus();
    get("next").click();
    assert.equal(get("title").textContent, "Fikcyjny krok B");
    assert.equal(document.activeElement, get("next"), "an enabled button keeps its focus");

    if (action === "previous") {
      get("previous").focus();
      get("previous").click();
      assert.equal(get("previous").disabled, true);
      assert.equal(get("title").textContent, "Fikcyjny krok A");
      assert.equal(document.activeElement, get("title"));
      return;
    }
    const unrelated = { id: "fixture-outside" };
    if (action === "unrelated") document.activeElement = unrelated;
    get("next").click();
    assert.equal(get("next").disabled, true);
    assert.equal(document.activeElement, action === "unrelated" ? unrelated : get("title"));
  });
}
