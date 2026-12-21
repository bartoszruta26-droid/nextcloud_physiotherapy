/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '../js/plans.js'), 'utf8');
const snapshot = title => JSON.stringify({
  format: 'nextcloud-physiotherapy-plan', version: 1,
  plan: { title, items: [{ title: 'Fikcyjne ćwiczenie' }] }
});

async function start() {
  const nodes = new Map();
  const writes = [];
  function element(tag = '') {
    return {
      tag, children: [], dataset: {}, textContent: '', value: '',
      append(child) { this.children.push(child); },
      replaceChildren() { this.children = []; },
      before() {}, focus() {}, setAttribute() {},
      addEventListener(type, callback) { this[type] = callback; }
    };
  }
  function get(id) {
    if (!nodes.has(id)) nodes.set(id, element());
    return nodes.get(id);
  }
  get('physio-app').dataset = { plansApi: '/fictional/plans', api: '/fictional/exercises' };
  get('physio-plan-form').elements={id:element(),title:element(),description:element()};
  get('physio-plan-form').querySelector=()=>({disabled:false});
  vm.runInNewContext(source, {
    document: { getElementById: get, createElement: element }, window: {PhysioSectionTemplates:require('../js/plan-section-templates.js'),addEventListener(){}},
    OC: { requestToken: 'fictional' }, confirm: () => true,
    fetch: async (url, request) => {
      if (request.method === 'POST') {
        assert.equal(url, '/fictional/plans/import-snapshot');
        writes.push(JSON.parse(request.body).document.plan.title);
      } else {
        assert.equal(request.method, 'GET');
      }
      return { ok: true, json: async () => [] };
    }
  });
  await new Promise(resolve => setImmediate(resolve));
  const file = get('physio-plan-import-file');
  const preview = get('physio-plan-import-preview');
  return {
    writes, preview, file, save: get('physio-plan-import-save'),
    choose(text, name = 'fictional.json') {
      file.value = name;
      file.files = [{ size: 100, text }];
      return file.change();
    }
  };
}

for (const [kind, finishOld] of [
  ['valid older document', value => value.resolve(snapshot('Stary plan'))],
  ['unreadable older document', value => value.reject(new Error('Błąd starego odczytu'))]
]) {
  test(kind + ' cannot replace the latest preview or selected import document', async () => {
    const view = await start();
    let settle;
    const older = view.choose(() => new Promise((resolve, reject) => { settle = { resolve, reject }; }));
    await view.choose(async () => snapshot('Nowy plan'));
    assert.equal(view.preview.children[0].textContent, 'Nowy plan');
    assert.equal(view.save.disabled, false);

    finishOld(settle);
    await older;
    assert.deepEqual(view.preview.children.filter(row => row.tag === 'h3').map(row => row.textContent),
      ['Nowy plan']);
    assert.equal(view.save.disabled, false);
    assert.equal(view.file.value, 'fictional.json');
    assert.deepEqual(view.writes, []);
    await view.save.click();
    assert.deepEqual(view.writes, ['Nowy plan']);
  });
}

for (const [label, text] of [
  ['read error', async () => { throw Error('Błąd fikcyjnego odczytu'); }],
  ['invalid JSON', async () => '{'],
]) {
  test(label + ' allows choosing the same local filename again', async () => {
    const view = await start();
    await view.choose(text, 'retry.json');
    assert.equal(view.file.value, '');
    assert.equal(view.save.disabled, true);
    assert.deepEqual(view.writes, []);
    assert.equal(view.preview.children[0].tag, 'p');
    await view.choose(async () => snapshot('Poprawiony konspekt'), 'retry.json');
    assert.equal(view.file.value, 'retry.json');
    assert.equal(view.preview.children[0].textContent, 'Poprawiony konspekt');
    assert.equal(view.save.disabled, false);
  });
}
