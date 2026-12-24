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

for (const elapsed of [false, true]) {
  test("Pause puts focus on the next usable action at the deadline boundary: " + elapsed, () => {
    let now = 0;
    let id = 0;
    const nodes = new Map(), timers = new Map();
    const root = { hidden: true, contains: () => false };
    const document = emitter({ activeElement: null, getElementById: getNode });
    function getNode(id) {
      if (id === "physio-plan-player") return root;
      if (!nodes.has(id)) nodes.set(id, emitter({ focus() { document.activeElement = this; } }));
      return nodes.get(id);
    }
    const get = name => getNode("physio-player-" + name);
    const window = emitter({});
    vm.runInNewContext(source, {
      document, window, PhysioPlanPlayer, performance: { now: () => now },
      setInterval(fn) { timers.set(++id, fn); return id; },
      clearInterval(timer) { assert.equal(timers.delete(timer), true); }
    });
    window.PhysioPlayerUI.open({ items: [
      { title: "Krok fikcyjny A", durationSeconds: 5 },
      { title: "Krok fikcyjny B", durationSeconds: 2 }
    ] });
    get("start").focus();
    get("start").click();
    assert.equal(document.activeElement, get("pause"));
    assert.equal(timers.size, 1);

    now = elapsed ? 5000 : 4999;
    get("pause").click();
    assert.equal(get("pause").disabled, true);
    assert.equal(timers.size, 0);
    assert.equal(get("title").textContent, "Krok fikcyjny A");
    assert.equal(get("clock").textContent, elapsed ? "0:00" : "0:01");
    assert.match(get("status").textContent, elapsed ? /Czas minął/ : /Pauza/);
    assert.equal(document.activeElement, elapsed ? get("next") : get("start"));
  });
}

for (const action of ["restart", "reset"]) {
  test(action+" only moves focus if it was on the now disabled Pause",()=>{
    for (const move of [true,false]) {
      let id=0;
      const nodes=new Map(), timers=new Map();
      const root={hidden:true,contains:()=>false};
      const document=emitter({activeElement:null,getElementById:getNode});
      function getNode(id){
        if(id==="physio-plan-player")return root;
        if(!nodes.has(id))nodes.set(id,emitter({focus(){document.activeElement=this;}}));
        return nodes.get(id);
      }
      const get=name=>getNode("physio-player-"+name);
      const window=emitter({});
      vm.runInNewContext(source,{
        document,window,PhysioPlanPlayer,performance:{now:()=>0},
        setInterval(fn){timers.set(++id,fn);return id;},
        clearInterval(timer){assert.equal(timers.delete(timer),true);}
      });
      window.PhysioPlayerUI.open({items:[
        {title:"Krok fikcyjny A",durationSeconds:5},
        {title:"Krok fikcyjny B",durationSeconds:2}
      ]});
      get("next").click();
      get("start").focus();
      get("start").click();
      assert.equal(document.activeElement,get("pause"));
      assert.equal(timers.size,1);

      const external=getNode("outside-control");
      if(!move)external.focus();
      get(action).click();
      assert.equal(timers.size,0);
      assert.equal(get("pause").disabled,true);
      assert.equal(get("start").disabled,false);
      assert.equal(document.activeElement,move?get("start"):external);
      assert.equal(get("title").textContent,action==="reset"?"Krok fikcyjny A":"Krok fikcyjny B");
    }
  });
}
