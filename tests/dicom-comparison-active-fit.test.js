/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const PhysioDicomViewportSettings = require('../apps/nextcloud_dicomplus/js/viewport-settings.js');

const source = readFileSync(join(__dirname, '../apps/nextcloud_dicomplus/js/multiview.js'), 'utf8');
const handlers = source.split('\n').filter(line => /get\('(zoom|fit)'\)\.addEventListener/.test(line));
assert.equal(handlers.length, 2);

function fixture() {
  const controlsCalled = [], fits = [], elements = new Map();
  const panels = [
    {id:'left', displayed:true, settings:{zoom:3,x:22,y:-16, window:{policy:'fixture-a'},invert:true}},
    {id:'right', displayed:true, settings:{zoom:2,x:-11,y:15, window:{policy:'fixture-b'},invert:false}},
  ];
  const get = id => {
    if (!elements.has(id)) elements.set(id, {value:'2',
      addEventListener(event, fn) { this[event]=fn; }});
    return elements.get(id);
  };
  const run = vm.runInNewContext(
    'let active=1;\n' + handlers.join('\n') + '\n({select(i){active=i;}})',
    {panels, controls:()=>controlsCalled.push('refresh'), fit:p=>fits.push(p.id),
     get, PhysioDicomViewportSettings},
  );
  return {panels, get, run, fits, controlsCalled};
}

test('Fit resets only pan and zoom for the selected panel after changing panels', () => {
  const f = fixture();
  const leftOriginal = structuredClone(f.panels[0].settings);
  f.get('zoom').value='3.6';
  f.get('zoom').input();
  assert.equal(f.panels[1].settings.zoom,3.6);
  assert.equal(f.get('zoom-label').textContent,'360%');
  f.get('fit').click();
  assert.deepEqual(f.panels[1].settings,
    {zoom:1,x:0,y:0,window:{policy:'fixture-b'},invert:false});
  assert.deepEqual(f.panels[0].settings,leftOriginal);

  f.run.select(0);
  f.get('fit').click();
  assert.deepEqual(f.panels[0].settings,
    {zoom:1,x:0,y:0,window:{policy:'fixture-a'},invert:true});
  assert.deepEqual(f.fits,['right','right','left']);
  assert.deepEqual(f.controlsCalled,['refresh','refresh']);
});

test('Fit and Zoom do not mutate a panel without a displayed preview', () => {
  const f = fixture();
  const before = structuredClone(f.panels.map(p=>p.settings));
  f.panels[1].displayed=false;
  f.get('zoom').input();
  f.get('fit').click();
  assert.deepEqual(f.panels.map(p=>p.settings),before);
  assert.deepEqual(f.fits,[]);
  assert.deepEqual(f.controlsCalled,[]);
});

test('zoom bounds are reflected in the label of the selected panel only', () => {
  const f = fixture();
  const leftOriginal = structuredClone(f.panels[0].settings);
  const rightOriginal = structuredClone(f.panels[1].settings);
  for (const [value, zoom, label] of [['9', 4, '400%'], ['0.2', 1, '100%'], ['2.25', 2.25, '225%']]) {
    f.get('zoom').value = value;
    f.get('zoom').input();
    assert.equal(f.get('zoom-label').textContent, label);
    assert.deepEqual(f.panels[1].settings, {...rightOriginal, zoom});
    assert.deepEqual(f.panels[0].settings, leftOriginal);
  }

  f.run.select(0);
  f.get('zoom').value = '8';
  f.get('zoom').input();
  assert.equal(f.get('zoom-label').textContent, '400%');
  assert.deepEqual(f.panels[0].settings, {...leftOriginal, zoom:4});
  assert.deepEqual(f.panels[1].settings, {...rightOriginal, zoom:2.25});
  assert.deepEqual(f.fits, ['right','right','right','left']);
});
