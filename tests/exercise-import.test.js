const assert=require('node:assert/strict');
const {map}=require('../js/exercise-import.js');
const x=map({name:'Sample',category:'stretching',level:'beginner',instructions:['A','B'],primaryMuscles:['shoulders'],images:['unlicensed.jpg'],owner:'other'});
assert.equal(x.category,'gymnastics');assert.equal(x.instructions,'A\nB');assert.equal(x.mediaReference,'');assert.equal(x.bodyRegion,'shoulders');assert.equal(x.owner,undefined);assert.equal(x.sets,0);
assert.throws(()=>map({name:''}));
console.log('Import mapping OK');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const source = fs.readFileSync(path.join(__dirname, '../js/import-ui.js'), 'utf8');

function preview() {
  const elements = new Map([
    ['physio-app', {dataset: {api: '/synthetic'}}],
    ['physio-import-preview', {children: [], replaceChildren() { this.children = []; }, append(n) { this.children.push(n); }}],
    ['physio-import-status', {textContent: ''}],
  ]);
  const handler = () => ({files: [], addEventListener(_type, fn) { this.run = fn; }});
  elements.set('physio-import-file', handler());
  elements.set('physio-import-save', handler());
  const file = elements.get('physio-import-file');
  const list = elements.get('physio-import-preview');
  const status = elements.get('physio-import-status');
  const button = elements.get('physio-import-save');
  vm.runInNewContext(source, {
    PhysioImport: {map}, fetch: () => { throw new Error('No network is permitted'); },
    document: {
      getElementById: id => elements.get(id),
      createElement: () => ({children: [], append(...nodes) { this.children.push(...nodes); }}),
      createTextNode: value => value,
    },
  });
  return {
    select(...files) { file.files = files; return file.run(); },
    labels: () => list.children.map(label => label.children[1]),
    status: () => status.textContent,
    disabled: () => button.disabled,
  };
}

function fixture(name) {
  return {size: 40, text: async () => JSON.stringify([{name}])};
}

test('the most recently chosen file owns the preview', async () => {
  const view = preview();
  let resolve;
  const old = view.select({size: 40, text: () => new Promise(r => { resolve = r; })});
  await view.select(fixture('Nowsze ćwiczenie'));
  const ready = view.status();
  resolve(await fixture('Starsze ćwiczenie').text());
  await old;
  assert.deepEqual(view.labels(), [' Nowsze ćwiczenie – ']);
  assert.equal(view.status(), ready);
  assert.equal(view.disabled(), false);
});

test('a stale read error cannot overwrite a newer successful preview', async () => {
  const view = preview();
  let reject;
  const old = view.select({size: 40, text: () => new Promise((_r, j) => { reject = j; })});
  await view.select(fixture('Nowsze ćwiczenie'));
  const ready = view.status();
  reject(new Error('stale fixture error'));
  await old;
  assert.equal(view.status(), ready);
  assert.equal(view.disabled(), false);
});

test('clearing file selection invalidates a preview that is still loading', async () => {
  const view = preview();
  let resolve;
  const old = view.select({size: 40, text: () => new Promise(r => { resolve = r; })});
  await view.select();
  resolve(await fixture('Starsze ćwiczenie').text());
  await old;
  assert.deepEqual(view.labels(), []);
  assert.equal(view.disabled(), true);
});
