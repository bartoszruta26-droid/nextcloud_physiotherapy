/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(require.resolve('../apps/nextcloud_patients/js/patients.js'), 'utf8');
const start = source.indexOf(' const detailFields=');
const end = source.indexOf(' function readDetails()', start);
assert.ok(start >= 0 && end > start);

function form(kind) {
 const detailBox = {children: [], replaceChildren() { this.children = []; }};
 const mf = {elements: {kind: {value: kind}}};
 const hooks = [];
 const ctx = {
  document: {getElementById(id) { assert.equal(id, 'medical-details'); return detailBox; }},
  mf,
  el(parent, tag, text = '') {
   const node = {tag, text, children: [], dataset: {}, required: false, inputMode: ''};
   parent.children.push(node);
   return node;
  },
  PatientPainMap: {mount(panel, value) { assert.equal(panel, detailBox); hooks.push(value); }},
 };
 vm.runInNewContext(source.slice(start, end) + ';this.render = renderDetailInputs', ctx);
 function fields() {
  for (const label of detailBox.children) {
   assert.equal(label.tag, 'label');
   assert.ok(label.text.trim());
   assert.equal(label.children.length, 1);
  }
  return Object.fromEntries(detailBox.children.map(label => [label.children[0].dataset.detail, label.children[0]]));
 }
 return {fields, hooks, switchTo(next) { mf.elements.kind.value = next; ctx.render(); }};
}
const withProp = (fields, name, value) => Object.keys(fields).filter(key => fields[key][name] === value).sort();

test('measurement gives just the value a decimal keyboard and leaves region and side optional', () => {
 const view = form('measurement'); view.switchTo('measurement');
 const fields = view.fields();
 assert.deepEqual(withProp(fields, 'inputMode', 'decimal'), ['value']);
 assert.deepEqual(withProp(fields, 'required', true), ['method', 'metric', 'unit', 'value']);
 assert.equal(fields.side.tag, 'select');
});

test('scale uses decimal keyboards only for result and boundaries, not labels or optional context', () => {
 const view = form('functional_scale'); view.switchTo('functional_scale');
 const fields = view.fields();
 assert.deepEqual(withProp(fields, 'inputMode', 'decimal'), ['maximum', 'minimum', 'score']);
 assert.deepEqual(withProp(fields, 'required', true), ['instrument', 'instrumentVersion', 'maximum', 'method', 'minimum', 'score']);
 assert.equal(fields.context.tag, 'textarea');
 assert.equal(fields.context.required, false);
});

test('changing entry kind drops the previous required and numeric controls', () => {
 const view = form('functional_scale'); view.switchTo('functional_scale');
 const old = view.fields().score;
 view.switchTo('measurement');
 assert.equal(view.fields().score, undefined);
 assert.notEqual(view.fields().value, old);
 view.switchTo('history');
 assert.deepEqual(withProp(view.fields(), 'required', true), []);
 assert.deepEqual(withProp(view.fields(), 'inputMode', 'decimal'), []);
 assert.deepEqual(view.hooks, ['functional_scale', 'measurement', 'history']);
});
