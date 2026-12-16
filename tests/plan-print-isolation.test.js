/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const source = fs.readFileSync(path.join(__dirname, '../js/plans.js'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, '../css/catalogue.css'), 'utf8');

test('local print marks only the selected plan and clears both markers on failure', () => {
  const match = source.match(/button\(controls,'Drukuj \/ PDF',([\s\S]*?)\);button\(controls,'Usuń'/);
  assert.ok(match, 'print handler before delete control');
  function node() {
    const classes = new Set();
    return {classes, classList:{add:name=>classes.add(name), remove:name=>classes.delete(name)}};
  }
  const body = node(), first = node(), second = node();
  let calls = 0, selected = first, fail = true;
  const sandbox = vm.createContext({confirm:()=>true, document:{body}, window:{print(){
    ++calls;
    assert.deepEqual([...body.classes], ['physio-printing']);
    assert.deepEqual([...selected.classes], ['physio-print-target']);
    assert.equal((selected === first ? second : first).classes.size, 0);
    if (fail) throw Error('synthetic print failure');
  }}});
  sandbox.a = selected;
  assert.throws(() => vm.runInContext('(' + match[1] + ')()', sandbox), /synthetic print failure/);
  assert.equal(first.classes.size, 0);
  assert.equal(body.classes.size, 0);
  fail = false;
  selected = second;
  sandbox.a = selected;
  vm.runInContext('(' + match[1] + ')()', sandbox);
  assert.deepEqual([first.classes.size, second.classes.size, body.classes.size, calls], [0,0,0,2]);
});

test('print stylesheet hides unrelated content and plan action buttons', () => {
  const print = css.match(/@media\s+print\s*\{((?:[^{}]+\{[^{}]*\})+)\}/)?.[1];
  assert.ok(print, 'print rules exist');
  const hide = /body\.physio-printing\s+\*\s*\{\s*visibility:\s*hidden\s*!important/.exec(print);
  const show = /body\.physio-printing\s+\.physio-print-target,\s*body\.physio-printing\s+\.physio-print-target\s+\*\s*\{\s*visibility:\s*visible\s*!important/.exec(print);
  assert.ok(hide && show && hide.index < show.index);
  assert.match(print, /body\.physio-printing\s+\.physio-plan-controls\s*\{\s*display:\s*none\s*!important/);
});
