/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
const start = source.indexOf(' const fields=');
const middle = source.indexOf('\n async function load(){', start);
const submit = source.indexOf(" form.addEventListener('submit'", middle);
const end = source.indexOf('\n function closeMedical', submit);
assert.ok(start >= 0 && middle > start && submit > middle && end > submit);

for (const clicked of [0, 1]) {
  test('same displayed name uses the clicked row identity and revision: ' + clicked, async () => {
    const rows = [
      {id: 'synthetic first', revision: 7, givenName: 'Fikcyjny', familyName: 'Wiersz'},
      {id: 'synthetic second', revision: 13, givenName: 'Fikcyjny', familyName: 'Wiersz'},
    ];
    function node() {
      return {
        children: [],
        events: new Map(),
        append(child) { this.children.push(child); },
        replaceChildren() { this.children = []; },
        addEventListener(name, fn) { this.events.set(name, fn); },
      };
    }
    const list = node();
    const button = {disabled: false};
    let focus = 0, refreshes = 0;
    const form = Object.assign(node(), {
      elements: Object.fromEntries(
        ['id','revision','givenName','familyName','birthDate','phone','email',
          'preferredName','preferredLanguage','preferredContact'].map(key => [key, {value: ''}]),
      ),
      querySelector: () => button,
      reset() {},
    });
    form.elements.givenName.focus = () => { focus++; };
    const requests = [];
    const context = {
      api: '/offline-fixture', rows, list, form, status: {}, pageLoaded: true,
      search: {value: 'Fikcyjny Wiersz', dataset: {}}, state: {value: 'active'},
      document: {createElement: node}, OC: {requestToken: 'offline'},
      load: async () => { refreshes++; },
      fetch: async (url, init) => {
        requests.push([url, init.method, JSON.parse(init.body)]);
        return {ok: true, json: async () => ({})};
      },
    };
    vm.runInNewContext(source.slice(start, middle) + '\n' + source.slice(submit, end) + '\nrender();', context);
    assert.equal(list.children.length, 2);
    assert.equal(list.children[0].children[0].textContent, list.children[1].children[0].textContent);
    const edit = list.children[clicked].children.find(child => child.textContent === 'Edytuj');
    await edit.events.get('click')();
    assert.equal(focus, 1);
    assert.deepEqual(requests, [], 'opening an edit must not write');
    assert.equal(form.elements.id.value, rows[clicked].id);
    assert.equal(form.elements.revision.value, rows[clicked].revision);
    form.elements.preferredName.value = 'Fikcyjny szkic';
    await form.events.get('submit')({preventDefault() {}});
    assert.equal(requests.length, 1);
    const [url, method, body] = requests[0];
    assert.equal(url, '/offline-fixture/' + encodeURIComponent(rows[clicked].id));
    assert.equal(method, 'PUT');
    assert.equal(body.revision, rows[clicked].revision);
    assert.equal(body.patient.preferredName, 'Fikcyjny szkic');
    assert.equal(refreshes, 1);
    assert.equal(button.disabled, false);
  });
}
