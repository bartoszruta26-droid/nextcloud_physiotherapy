/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const PhysioPlanPlayer = require('../js/plan-player-core.js');
const source = fs.readFileSync(path.join(__dirname, '../js/plan-player.js'), 'utf8');

function events(properties = {}) {
  const handlers = new Map();
  return {
    ...properties,
    addEventListener(name, handler) { handlers.set(name, handler); },
    emit(name, event) { handlers.get(name)?.(event); },
  };
}

for (const [hideEvent, restoreEvent] of [
  ['visibilitychange', 'visibilitychange'], ['pagehide', 'visibilitychange'], ['pagehide', 'pageshow'],
]) {
  test(hideEvent + ' stops speech; ' + restoreEvent + ' restores controls without restarting speech', () => {
    const nodes = new Map(), spoken = [];
    let cancelled = 0;
    function node(id) {
      if (!nodes.has(id)) {
        nodes.set(id, events({hidden: true, checked: false, value: '1', focus() {}, contains() { return false; }}));
      }
      return nodes.get(id);
    }
    const get = id => node('physio-player-' + id);
    const document = events({hidden: false, getElementById: node});
    const window = events({
      speechSynthesis: events({
        getVoices: () => [{localService: true, lang: 'pl-PL'}],
        speak(utterance) { spoken.push(utterance); },
        cancel() { cancelled++; },
      }),
      SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
    });
    vm.runInNewContext(source, {
      document, window, PhysioPlanPlayer, performance: {now: () => 0},
      setInterval() { assert.fail('manual step must not start a timer'); },
      clearInterval() { assert.fail('manual step has no timer'); },
    });
    window.PhysioPlayerUI.open({items: [{title: 'Fikcyjny krok', instructions: 'Fikcyjna instrukcja'}]});
    get('voice').checked = true;
    get('voice').emit('change');
    get('start').emit('click');
    get('read-instruction').emit('click');
    const active = spoken.at(-1);
    assert.equal(active.text, 'Fikcyjna instrukcja');
    assert.match(get('status').textContent, /Krok bez czasu/);
    const count = spoken.length, beforeHide = cancelled;

    document.hidden = hideEvent === 'visibilitychange';
    (hideEvent === 'pagehide' ? window : document).emit(hideEvent);
    assert.equal(cancelled, beforeHide + 1);
    assert.equal(get('repeat-voice').disabled, true);
    assert.equal(get('read-instruction').disabled, true);
    window.speechSynthesis.emit('voiceschanged');
    assert.equal(get('repeat-voice').disabled, true);
    assert.equal(get('read-instruction').disabled, true);
    get('repeat-voice').emit('click');
    get('read-instruction').emit('click');
    active.onend();
    assert.equal(get('voice-status').textContent, 'Odczyt zatrzymany.');
    assert.equal(spoken.length, count);

    document.hidden = false;
    if (restoreEvent === 'pageshow') {
      window.emit('pageshow', {persisted: false});
      assert.equal(get('repeat-voice').disabled, true, 'initial pageshow is not a cache restore');
      window.emit('pageshow', {persisted: true});
    } else document.emit('visibilitychange');
    assert.equal(get('repeat-voice').disabled, false);
    assert.equal(get('read-instruction').disabled, false);
    assert.match(get('status').textContent, /Krok bez czasu/);
    assert.equal(spoken.length, count);
    get('read-instruction').emit('click');
    assert.equal(spoken.length, count + 1);
    assert.match(get('voice-status').textContent, /Odczytywanie/);
    active.onerror();
    assert.match(get('voice-status').textContent, /Odczytywanie/);
  });
}
