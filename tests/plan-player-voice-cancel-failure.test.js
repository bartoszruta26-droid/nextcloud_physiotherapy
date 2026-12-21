/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');
const PhysioPlanPlayer = require('../js/plan-player-core.js');
const source = fs.readFileSync(require.resolve('../js/plan-player.js'), 'utf8');

function fixture(program = source) {
 const timers = new Map(), nodes = new Map(), spoken = [];
 let now = 0, id = 0, fail = false;
 function target(properties = {}) {
  const handlers = new Map();
  return {...properties, addEventListener(type, cb) { handlers.set(type, cb); },
   emit(type) { handlers.get(type)?.(); }};
 }
 const root = {hidden: true, contains: () => false};
 function node(id) {
  if (id === 'physio-plan-player') return root;
  if (!nodes.has(id)) nodes.set(id, target({focus() {}}));
  return nodes.get(id);
 }
 const get = part => node('physio-player-' + part);
 const win = target({
  SpeechSynthesisUtterance: class {constructor(text) {this.text = text;}},
  speechSynthesis: target({
   getVoices: () => [{lang: 'pl-PL', localService: true}],
   cancel() {if (fail) throw new Error('synthetic cancellation refused');},
   speak(utterance) {spoken.push(utterance);},
  }),
 });
 get('voice').checked = true;
 vm.runInNewContext(program, {
  document: target({getElementById: node, hidden: false}), window: win,
  PhysioPlanPlayer, performance: {now: () => now},
  setInterval(cb) {timers.set(++id, cb); return id;},
  clearInterval(key) {timers.delete(key);},
 });
 win.PhysioPlayerUI.open({items: [{title: 'Próba A', durationSeconds: 5}]});
 get('start').emit('click');
 assert.equal(spoken.length, 1);
 return {get, spoken, timers, refuseCancel(value) {fail = value;},
  advance(ms) {now += ms; for (const tick of timers.values()) tick();}};
}

test('repeating speech after a cancellation error does not queue a second utterance or stop the clock', () => {
 const v = fixture();
 const original = [...v.timers.keys()];
 v.refuseCancel(true);
 v.get('repeat-voice').emit('click');
 assert.equal(v.spoken.length, 1);
 assert.equal(v.get('voice-status').textContent, 'Nie można zatrzymać poprzedniego głosu.');
 v.advance(2000);
 assert.deepEqual([...v.timers.keys()], original);
 assert.equal(v.get('clock').textContent, '0:03');
});

test('retry after cancellation recovers; a delayed completion from the old attempt is ignored', () => {
 const v = fixture(), old = v.spoken[0];
 v.refuseCancel(true);
 v.get('repeat-voice').emit('click');
 old.onend();
 assert.equal(v.get('voice-status').textContent, 'Nie można zatrzymać poprzedniego głosu.');
 v.refuseCancel(false);
 v.get('repeat-voice').emit('click');
 assert.deepEqual(v.spoken.map(x => x.text), ['Próba A', 'Próba A']);
 old.onerror();
 assert.equal(v.get('voice-status').textContent, 'Odczytywanie…');
 v.spoken[1].onend();
 assert.equal(v.get('voice-status').textContent, 'Zakończono odczyt.');
});
