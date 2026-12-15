/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');
const PhysioPlanPlayer = require('../js/plan-player-core.js');

const source = fs.readFileSync(path.join(__dirname, '../js/plan-player.js'), 'utf8');

function events(fields = {}) {
  const listeners = new Map();
  return {
    ...fields,
    addEventListener(name, handler) { listeners.set(name, handler); },
    emit(name) { return listeners.get(name)?.(); },
  };
}

for (const event of ['visibilitychange', 'pagehide']) {
  test(event + ' pauses the displayed countdown until explicit resume', () => {
    const nodes = new Map();
    const timers = new Map();
    let now = 0, nextTimer = 0, voiceStops = 0;
    const root = { hidden: true, contains: () => false };
    function node(id) {
      if (id === 'physio-plan-player') return root;
      if (!nodes.has(id)) nodes.set(id, events({ focus() {} }));
      return nodes.get(id);
    }
    const get = id => node('physio-player-' + id);
    const document = events({ hidden: false, getElementById: node });
    const window = events({ speechSynthesis: { cancel() { voiceStops++; } } });
    vm.runInNewContext(source, {
      document, window, PhysioPlanPlayer, performance: { now: () => now },
      setInterval(handler) { timers.set(++nextTimer, handler); return nextTimer; },
      clearInterval(id) { assert.equal(timers.delete(id), true); },
    });

    window.PhysioPlayerUI.open({ items: [{ title: 'Fikcyjny krok', durationSeconds: 5 }] });
    get('start').emit('click');
    assert.equal(timers.size, 1);
    now = 2250;
    const stops = voiceStops;
    if (event === 'visibilitychange') {
      document.hidden = true;
      document.emit(event);
    } else {
      window.emit(event);
    }
    assert.equal(voiceStops, stops + 1);
    assert.equal(timers.size, 0);
    assert.equal(get('clock').textContent, '0:03');
    assert.match(get('status').textContent, /Pauza/);
    assert.equal(get('start').disabled, false);

    now = 15000;
    document.hidden = false;
    document.emit('visibilitychange');
    assert.equal(timers.size, 0, 'return to the visible page is not a resume command');
    assert.equal(get('clock').textContent, '0:03');
    get('start').emit('click');
    assert.equal(timers.size, 1);
    now = 17749;
    [...timers.values()][0]();
    assert.equal(get('clock').textContent, '0:01');
    now = 17750;
    [...timers.values()][0]();
    assert.equal(timers.size, 0);
    assert.match(get('status').textContent, /Czas minął/);
  });
}
