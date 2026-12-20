/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const PhysioPlanPlayer = require('../js/plan-player-core.js');

const source = readFileSync(join(__dirname, '../js/plan-player.js'), 'utf8');
const remote = { localService: false, lang: 'pl-PL' };
const local = { localService: true, lang: 'pl-PL' };

function fixture() {
  let voices = [remote];
  let handle = 0;
  const speechEvents = new Map(), nodes = new Map(), timers = new Map(), spoken = [];
  const get = id => {
    if (!nodes.has(id)) {
      const events = new Map();
      nodes.set(id, {hidden: true, checked: false,
        addEventListener(name, fn) { events.set(name, fn); },
        click() { events.get('click')(); },
        focus() { document.activeElement = this; },
      });
    }
    return nodes.get(id);
  };
  const document = {activeElement: null, getElementById: get, addEventListener() {}};
  const window = {
    addEventListener() {},
    SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
    speechSynthesis: {
      getVoices: () => voices, cancel() {},
      speak: utterance => spoken.push(utterance),
      addEventListener: (name, fn) => speechEvents.set(name, fn),
    },
  };
  vm.runInNewContext(source, {document, window, PhysioPlanPlayer, performance: {now: () => 0},
    setInterval(fn) { timers.set(++handle, fn); return handle; },
    clearInterval(id) { timers.delete(id); },
  });
  const ui = name => get('physio-player-' + name);
  ui('voice').checked = true;
  window.PhysioPlayerUI.open({items: [
    {title: 'Pierwsza próba', durationSeconds: 5, notes: 'Notatka fikcyjna'},
    {title: 'Druga próba', durationSeconds: 5},
  ]});
  return {ui, timers, spoken, discover(entries) {
    voices = entries;
    speechEvents.get('voiceschanged')();
  }};
}

test('late local voice discovery never speaks an already running step', () => {
  const f = fixture();
  f.ui('start').click();
  assert.equal(f.spoken.length, 0);
  const active = [...f.timers.keys()];
  assert.equal(active.length, 1);
  f.discover([remote, local]);
  assert.match(f.ui('voice-status').textContent, /Dostępny lokalny polski głos/);
  assert.equal(f.spoken.length, 0);
  assert.deepEqual([...f.timers.keys()], active);
  f.ui('next').click();
  f.ui('start').click();
  assert.deepEqual(f.spoken.map(x => x.text), ['Druga próba']);
  assert.equal(f.spoken[0].voice, local);
});

test('late voice notifications do not update a closed player', () => {
  const f = fixture();
  assert.match(f.ui('voice-status').textContent, /Brak lokalnego/);
  f.ui('close').click();
  f.discover([local]);
  assert.equal(f.ui('voice-status').textContent, '');
  assert.equal(f.spoken.length, 0);
  assert.equal(f.timers.size, 0);
});

test('voice discovery requires an exact Polish language tag even in a mixed local list', () => {
  const f = fixture();
  const nonPolish = [
    {localService: true, lang: 'en-GB'},
    {localService: true, lang: 'plx'},
    {localService: true, lang: undefined},
  ];
  const basePolish = {localService: true, lang: 'PL'};
  f.discover([remote, ...nonPolish]);
  assert.match(f.ui('voice-status').textContent, /Brak lokalnego/);
  f.ui('start').click();
  assert.equal(f.spoken.length, 0);
  f.discover([remote, ...nonPolish, basePolish]);
  assert.equal(f.spoken.length, 0);
  f.ui('next').click();
  f.ui('start').click();
  assert.equal(f.spoken.length, 1);
  assert.equal(f.spoken[0].voice, basePolish);
});
