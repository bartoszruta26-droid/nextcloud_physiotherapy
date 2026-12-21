/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname,'../apps/nextcloud_dicomplus/js/multiview.js'),'utf8');
const first = source.indexOf("   surface.addEventListener('wheel'");
const last = source.indexOf("   surface.addEventListener('keydown'",first);
const seriesStart = source.indexOf('  function selectSeries(');
const seriesEnd = source.indexOf('  function navigate(',seriesStart);
assert.ok(first >= 0 && last > first && seriesStart >= 0 && seriesEnd > seriesStart);

function harness() {
  const navigations = [];
  let now = 0;
  const context = vm.createContext({ performance:{now:()=>now},
    navigate:(panel, command)=>navigations.push([panel.id,command]),
    groups:[{items:[{},{}]},{items:[{},{},{}]}],
    PhysioDicomViewportSettings:{defaults:()=>({})},enqueue:()=>{} });
  const setup = vm.runInContext(`let active=0;
    function wire(surface,i,p){${source.slice(first,last)}}
    ${source.slice(seriesStart,seriesEnd)}
    ({wire,selectSeries,activate(index){active=index;}})`,context);
  const panels = [0,1].map(id=>({id,group:{items:[{},{}]},select:{},lastWheel:-Infinity}));
  const callbacks = [];
  for (const p of panels) {
    setup.wire({addEventListener(name,handler,options) {
      assert.equal(name,'wheel'); assert.equal(options.passive,false);
      callbacks[p.id]=handler;
    }},p.id,p);
  }
  return {panels,navigations,activate:setup.activate,selectSeries(index,value){setup.selectSeries(panels[index],value);},send(index,at,changes={}) {
    now=at;
    let prevented=false;
    callbacks[index]({deltaY:3,deltaX:0,preventDefault(){prevented=true;},...changes});
    return prevented;
  }};
}

test('wheel rate limit belongs to the active panel, not the comparison grid', () => {
  const h=harness();
  assert.equal(h.send(1,1000),false);
  assert.equal(h.send(0,1000),true);
  h.activate(1);
  assert.equal(h.send(1,1050,{deltaY:-3}),true);
  h.activate(0);
  assert.equal(h.send(0,1099),true);
  assert.equal(h.send(0,1100,{deltaY:-3}),true);
  assert.deepEqual(h.navigations,[[0,'next'],[1,'previous'],[0,'previous']]);
});

test('wheel events reserved for horizontal scroll or modifiers remain untouched', () => {
  const h=harness();
  for(const change of [{ctrlKey:true},{shiftKey:true},{metaKey:true},
    {deltaX:5,deltaY:5},{deltaX:4,deltaY:0}]) {
    assert.equal(h.send(0,2000,change),false);
  }
  h.panels[0].group.items.length=1;
  assert.equal(h.send(0,2000),false);
  assert.deepEqual(h.navigations,[]);
  assert.equal(h.panels[0].lastWheel,-Infinity);
});

test('wheel events already handled by an enclosing control do not scroll a series', () => {
  const h=harness();
  assert.equal(h.send(0,2000,{defaultPrevented:true}),false);
  assert.deepEqual(h.navigations,[]);
  assert.equal(h.panels[0].lastWheel,-Infinity);
  assert.equal(h.send(0,2001),true);
  assert.deepEqual(h.navigations,[[0,'next']]);
});
test('Alt wheel does not navigate the active comparison panel or consume its next wheel step', () => {
  const h=harness();
  h.activate(1);
  assert.equal(h.send(1,3000,{altKey:true}),false);
  assert.equal(h.panels[1].lastWheel,-Infinity);
  assert.deepEqual(h.navigations,[]);
  assert.equal(h.send(1,3001,{deltaY:-3}),true);
  assert.deepEqual(h.navigations,[[1,'previous']]);
});

test('wheel leaves the active drag in place without consuming the next frame step', () => {
  const h=harness();
  h.panels[0].drag={id:7};
  assert.equal(h.send(0,4000),false);
  assert.equal(h.panels[0].lastWheel,-Infinity);
  assert.deepEqual(h.navigations,[]);
  h.panels[0].drag=null;
  assert.equal(h.send(0,4001),true);
  assert.deepEqual(h.navigations,[[0,'next']]);
});

test('a drag in another panel does not consume wheel input in the active panel', () => {
  const h=harness();
  h.panels[0].drag={id:7};
  h.activate(1);
  assert.equal(h.send(1,5000,{deltaY:-3}),true);
  assert.deepEqual(h.navigations,[[1,'previous']]);
});

test('changing one comparison series resets only its wheel delay', () => {
  const h=harness();
  assert.equal(h.send(0,1000),true);
  h.activate(1);
  assert.equal(h.send(1,1010),true);
  h.activate(0);
  h.selectSeries(0,'1');
  assert.equal(h.panels[0].group.items.length,3);
  assert.equal(h.panels[0].index,0);
  assert.equal(h.send(0,1020),true);
  assert.equal(h.send(0,1021),true);
  h.activate(1);
  assert.equal(h.send(1,1022),true);
  assert.deepEqual(h.navigations,[[0,'next'],[1,'next'],[0,'next']]);
  assert.equal(h.send(1,1110),true);
  assert.deepEqual(h.navigations,[[0,'next'],[1,'next'],[0,'next'],[1,'next']]);
});
