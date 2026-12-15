/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = readFileSync(path.join(__dirname,'../apps/nextcloud_dicomplus/js/multiview.js'),'utf8');
function harness(count) {
  const events = {};
  const grid = {dataset:{}, addEventListener(type, callback) { events[type] = callback; }};
  const toggle = {addEventListener(type, callback) { events[type] = callback; }};
  const fitCalls = [];
  let controls = 0, overlays = 0;
  const click = source.match(/^\s*get\('expand'\)\.addEventListener\('click'.*$/m)?.[0];
  const keyboard = source.match(/^\s*grid\.addEventListener\('keydown'.*$/m)?.[0];
  assert.ok(click && keyboard, 'expected real multiview event handlers');
  vm.runInNewContext(`let expanded=false, active=1;\n${click}\n${keyboard}`, {
    count, grid, get:id => {assert.equal(id,'expand'); return toggle;},
    panels:Array.from({length:count}, (_, i) => i),
    fit:id => fitCalls.push(id), controls:() => controls++, overlays:() => overlays++,
  });
  return {grid,events,fitCalls,calls:() => [controls,overlays]};
}

test('Escape restores the comparison grid once and leaves other keys alone', () => {
  const app = harness(3);
  app.events.click();
  assert.equal(app.grid.dataset.expanded,'2');
  assert.deepEqual(app.fitCalls,[0,1,2]);
  assert.deepEqual(app.calls(),[1,1]);
  app.events.keydown({key:'ArrowDown'});
  assert.equal(app.grid.dataset.expanded,'2');
  assert.deepEqual(app.calls(),[1,1]);
  app.events.keydown({key:'Escape'});
  assert.equal(Object.hasOwn(app.grid.dataset,'expanded'),false);
  assert.deepEqual(app.fitCalls,[0,1,2,0,1,2]);
  assert.deepEqual(app.calls(),[2,2]);
  app.events.keydown({key:'Escape'});
  assert.deepEqual(app.fitCalls,[0,1,2,0,1,2]);
  assert.deepEqual(app.calls(),[2,2]);
});

test('single panel does not enter or leave the expanded comparison state', () => {
  const app = harness(1);
  app.events.click();
  app.events.keydown({key:'Escape'});
  assert.equal(Object.hasOwn(app.grid.dataset,'expanded'),false);
  assert.deepEqual(app.fitCalls,[]);
  assert.deepEqual(app.calls(),[0,0]);
});
