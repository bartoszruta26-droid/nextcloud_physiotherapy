/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(require.resolve('../js/catalogue.js'), 'utf8');
const areaStart = source.indexOf(' function chooseArea(');
const areaEnd = source.indexOf(" atlas.addEventListener('click',", areaStart);
const resetStart = source.indexOf(" get('catalogue-reset').addEventListener", areaEnd);
const resetEnd = source.indexOf('\n', resetStart + 1);
assert.ok(areaStart >= 0 && areaEnd > areaStart && resetStart > areaEnd && resetEnd > resetStart);

function fixture() {
 const fields = Object.fromEntries(['search','filter','region','difficulty','scope']
  .map(key => [key, {value: 'fixture-' + key}]));
 const equipment = {checked: true}, sort = {value: 'recent'};
 const draft = {title: 'Niezapisany szkic testowy', id: 'fixture'};
 const form = {
  elements: {id: {value:draft.id}, title: {value:draft.title}},
  reset() { this.elements.id.value = ''; this.elements.title.value = ''; },
 };
 const pressed = {arm: true, torso: false}, selected = {arm: true, torso: false};
 const frames = [];
 const nodes = areas => Object.keys(areas).map(area => ({dataset: {area},
  setAttribute(name, value) {assert.equal(name, 'aria-pressed'); areas[area] = value === 'true';},
  classList: {toggle(name, value) {assert.equal(name, 'selected'); areas[area] = value;}},
 }));
 let click;
 const context = {...fields, form, equipment, sort, area: 'arm', pageIndex: 4,
  atlas: {querySelectorAll(selector) {
   if (selector === 'button[data-area]') return nodes(pressed);
   assert.equal(selector, 'svg [data-area]'); return nodes(selected);
  }},
  get(id) {assert.equal(id, 'catalogue-reset');return {addEventListener(type, cb) {
   assert.equal(type, 'click'); click = cb;
  }};},
  render() {
   frames.push({fields: Object.values(fields).map(f => f.value), equipment: equipment.checked, sort: sort.value,
    area: context.area, page: context.pageIndex, pressed: {...pressed}, selected: {...selected}});
  },
 };
 vm.runInNewContext(source.slice(areaStart, areaEnd) + source.slice(resetStart, resetEnd), context);
 return {click: () => click(), frames, draft: () => ({id: form.elements.id.value, title: form.elements.title.value})};
}

const reset = {fields: ['', '', '', '', ''], equipment:false, sort:'title', area:'', page:0,
 pressed:{arm:false,torso:false}, selected:{arm:false,torso:false}};

test('reset clears every filter and both atlas indicators before rendering the first page', () => {
 const v = fixture();
 v.click();
 assert.deepEqual(v.frames, [reset]);
});

test('repeating reset leaves the same filters and does not change the form draft', () => {
 const v = fixture();
 v.click(); v.click();
 assert.deepEqual(v.frames, [reset, reset]);
 assert.deepEqual(v.draft(), {title:'Niezapisany szkic testowy',id:'fixture'});
});
