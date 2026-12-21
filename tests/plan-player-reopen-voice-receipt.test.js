/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {test} = require('node:test');
const vm = require('node:vm');
const PhysioPlanPlayer = require('../js/plan-player-core.js');
const source = fs.readFileSync(path.join(__dirname, '../js/plan-player.js'), 'utf8');

function fixture() {
  const spoken = [], nodes = new Map();
  const events = fields => {
    const listeners = new Map();
    return {
      ...fields,
      addEventListener(name, fn) { listeners.set(name, fn); },
      fire(name) { listeners.get(name)?.(); },
    };
  };
  function node(id) {
    if (!nodes.has(id)) nodes.set(id, events({
      hidden: true, checked: false, value: '1', focus() {}, contains() { return false; },
    }));
    return nodes.get(id);
  }
  const get = id => node('physio-player-' + id);
  const window = events({
    speechSynthesis: events({
      getVoices: () => [{localService: true, lang: 'pl-PL'}],
      speak(utterance) { spoken.push(utterance); },
      cancel() {},
    }),
    SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
  });
  const document = events({hidden: false, getElementById: node});
  vm.runInNewContext(source, {
    document, window, PhysioPlanPlayer, performance: {now: () => 0},
    setInterval() { assert.fail('manual steps should not start a timer'); },
    clearInterval() { assert.fail('manual steps have no timer'); },
  });
  return {get, spoken, open: title => window.PhysioPlayerUI.open({
    items: [{title, instructions: 'Instrukcja: ' + title}],
  })};
}

for (const closeFirst of [false, true]) {
  const route = closeFirst ? 'closing and reopening' : 'replacing an open plan';
  test('voice callbacks from the old plan are inert after ' + route, () => {
    const {get, spoken, open} = fixture();
    open('Fikcyjny konspekt A');
    get('voice').checked = true;
    get('voice').fire('change');
    get('read-instruction').fire('click');
    assert.equal(spoken.length, 1);
    const old = spoken[0];
    assert.equal(old.text, 'Instrukcja: Fikcyjny konspekt A');

    if (closeFirst) get('close').fire('click');
    open('Fikcyjny konspekt B');
    assert.equal(spoken.length, 1, 'opening does not start speech automatically');
    get('read-instruction').fire('click');
    assert.equal(spoken.length, 2);
    const current = spoken[1];
    assert.equal(current.text, 'Instrukcja: Fikcyjny konspekt B');

    old.onend();
    old.onerror();
    assert.equal(get('voice-status').textContent, 'Odczytywanie…');
    current.onend();
    assert.equal(get('voice-status').textContent, 'Zakończono odczyt.');
    current.onerror();
    assert.equal(get('voice-status').textContent, 'Zakończono odczyt.');
    assert.equal(get('title').textContent, 'Fikcyjny konspekt B');
    assert.equal(spoken.length, 2);
  });
}
