/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(require.resolve('../js/plans.js'), 'utf8');
const signature = source.match(/^ function draftSignature\(\).*$/m)?.[0];
const guard = source.match(/^ function warnBeforeUnload\(e\).*$/m)?.[0];
const bind = source.match(/^ window.addEventListener\('beforeunload',warnBeforeUnload\);$/m)?.[0];
assert.ok(signature && guard && bind);

function editor() {
 const initial = [{title:'Fikcyjna A',notes:'pierwszy opis'},
                  {title:'Fikcyjna B',notes:'drugi opis'}];
 const context = {
  draft: structuredClone(initial),
  form: {elements: {id:{value:'fixture'},title:{value:'Próba'},description:{value:''}}},
  window: {addEventListener(name, fn) {assert.equal(name, 'beforeunload'); this.listener = fn;}},
 };
 vm.runInNewContext(signature + '\n' + guard + '\n' + bind + '\nthis.baseline=draftSignature()', context);
 return {
  changeOrder() {context.draft.reverse();},
  description(value) {context.form.elements.description.value = value;},
  check() {
   let prevented = false;
   const event = {preventDefault() {prevented = true;}};
   context.window.listener(event);
   return [prevented, Object.hasOwn(event, 'returnValue') ? event.returnValue : null];
  },
 };
}

test('reordering is a draft change, but restoring the original order no longer blocks departure', () => {
 const e = editor();
 assert.deepEqual(e.check(), [false, null]);
 e.changeOrder();
 assert.deepEqual(e.check(), [true, '']);
 e.changeOrder();
 assert.deepEqual(e.check(), [false, null]);
});

test('description-only edits are protected until their original value is restored', () => {
 const e = editor();
 e.description('Nowy fikcyjny opis');
 assert.deepEqual(e.check(), [true, '']);
 e.description('');
 assert.deepEqual(e.check(), [false, null]);
});
