/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const {test} = require('node:test');
const vm = require('node:vm');
const state = require('../apps/nextcloud_dicomplus/js/multiview-state.js');

const source = readFileSync(path.join(__dirname, '../apps/nextcloud_dicomplus/js/multiview.js'), 'utf8');
const start = source.indexOf('  function setLayout(){');
const end = source.indexOf('\n  function reset(){', start);
assert.ok(start >= 0 && end > start);

function harness(code = source.slice(start, end)) {
  const body={id:'body'}, layoutControl={id:'layout'};
  const document={body,activeElement:layoutControl};
  const moved=[];
  const panels = Array.from({length: 4}, (_, number) => ({
    number, surface:{id:'surface-'+number, focus(options){document.activeElement=this;moved.push([number,options.preventScroll]);}},
    element: {hidden: false, contains(node){return node?.id==='surface-'+number||node?.id==='control-'+number;}},
    group: number === 2 ? null : {name: 'Fixture ' + number},
    index: number === 1 ? 2 : 0,
  }));
  const groups = [{}, {}, {}];
  const grid = {dataset: {count: '4', expanded: '4'}};
  const layout = {value: '4'};
  const calls = [];
  const ui = vm.runInNewContext(
    'let count=4, active=3, expanded=true, referenceDrag={};\n' + code +
    '\n({setLayout, setActive: i => {active=i;}, snapshot: () => [active,expanded,referenceDrag]})',
    { panels, groups, grid, layout, document, PhysioDicomMultiState: state,
      invalidate: p => {
        calls.push(['invalidate',p.number]);
        if(p.element.contains(document.activeElement))document.activeElement=body;
      },
      enqueue: p => calls.push(['refresh', p.number, p.index]),
      selectSeries: (p, i) => calls.push(['assign', p.number, Number(i)]),
      fit: () => {},
      activate: i => {calls.push(['activate', i]); ui.setActive(i);},
    },
  );
  // The real activate updates the shared index; inject the same state change
  // for resize sequences without invoking rendering or image code.
  return {panels, grid, calls, document, layoutControl, moved, resize: n => {layout.value = String(n); ui.setLayout();},
    snapshot: () => Array.from(ui.snapshot())};
}

function shrink(h) {
  h.resize(1);
  assert.deepEqual(h.panels.map(p => p.element.hidden), [false,true,true,true]);
  assert.deepEqual(h.calls.filter(([action]) => action === 'invalidate'),
                   [['invalidate',1],['invalidate',2],['invalidate',3]]);
  assert.deepEqual(h.snapshot(), [0,false,null]);
  assert.equal(Object.hasOwn(h.grid.dataset,'expanded'), false);
}

test('reducing comparison layout invalidates hidden panels and leaves a visible active panel', () => {
  const h = harness();
  shrink(h);
});

test('restoring comparison layout refreshes the previous assignment without resetting its index', () => {
  const h = harness();
  shrink(h);
  h.calls.length = 0;
  h.resize(4);
  assert.deepEqual(h.panels.map(p => p.element.hidden), [false,false,false,false]);
  assert.deepEqual(h.calls, [['refresh',1,2],['assign',2,2],['refresh',3,0],['activate',0]]);
  assert.equal(h.panels[1].group.name, 'Fixture 1');
});

test('layout test detects if hidden panels are no longer invalidated', () => {
  const original = source.slice(start,end);
  const changed = original.replace('if(p.element.hidden)invalidate(p);', 'if(p.element.hidden){}');
  assert.notEqual(changed, original);
  assert.throws(() => shrink(harness(changed)), assert.AssertionError);
});

test('shrinking moves focus from a control in a hidden comparison panel to the active visible panel',()=>{
 const h=harness();
 h.document.activeElement={id:'control-3'};
 shrink(h);
 assert.equal(h.document.activeElement,h.panels[0].surface);
 assert.deepEqual(h.moved,[[0,true]]);
 h.resize(4);
 assert.equal(h.document.activeElement,h.panels[0].surface);
 assert.deepEqual(h.moved,[[0,true]]);
});

test('shrinking does not steal focus from the layout selector or a surviving panel',()=>{
 for(const focus of ['layout','visible']){
  const h=harness();
  const target=focus==='layout'?h.layoutControl:{id:'control-0'};
  h.document.activeElement=target;
  shrink(h);
  assert.equal(h.document.activeElement,target);
  assert.deepEqual(h.moved,[]);
 }
});
