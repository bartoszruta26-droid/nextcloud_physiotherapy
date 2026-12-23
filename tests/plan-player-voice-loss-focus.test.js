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
  return {ui, timers, spoken, active: () => document.activeElement, discover(entries) {
    voices = entries;
    speechEvents.get('voiceschanged')();
  }};
}


for (const name of ['repeat-voice','voice-rate','next']) {
  test(`losing the local voice leaves a reachable focus from ${name}`, () => {
    const f = fixture();
    f.discover([local]);
    assert.equal(f.ui('repeat-voice').disabled,false);
    assert.equal(f.ui('voice-rate').disabled,false);
    const target=f.ui(name);
    target.focus();
    f.discover([remote]);
    assert.equal(f.ui('repeat-voice').disabled,true);
    assert.equal(f.ui('voice-rate').disabled,true);
    assert.equal(f.active(),name==='next'?target:f.ui('voice'));
    assert.equal(f.ui('voice').checked,true);
    f.discover([local]);
    assert.equal(f.active(),name==='next'?target:f.ui('voice'));
    assert.equal(f.spoken.length,0);
    assert.equal(f.timers.size,0);
  });
}
