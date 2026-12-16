/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const PhysioPlanPlayer = require('../js/plan-player-core.js');
const source = fs.readFileSync(path.join(__dirname, '../js/plan-player.js'), 'utf8');

test('voice changes leave the clock running and do not repeat the current title', () => {
 let now = 0, sequence = 0, cancels = 0;
 const nodes = new Map(), timers = new Map(), spoken = [];
 function eventTarget(props = {}) {
  const listeners = new Map();
  return {...props, addEventListener(type, fn) { listeners.set(type, fn); },
   emit(type) { return listeners.get(type)?.(); }};
 }
 const root = {hidden: true, contains: () => false};
 function node(id) {
  if (id === 'physio-plan-player') return root;
  if (!nodes.has(id)) nodes.set(id, eventTarget({focus() {}}));
  return nodes.get(id);
 }
 const get = id => node('physio-player-' + id);
 const win = eventTarget({
  SpeechSynthesisUtterance: class { constructor(text) { this.text = text; }},
  speechSynthesis: eventTarget({
   getVoices: () => [{lang: 'pl-PL', localService: true}],
   cancel() { cancels++; },
   speak(utterance) { spoken.push(utterance.text); },
  }),
 });
 get('voice').checked = true;
 vm.runInNewContext(source, {
  document: eventTarget({getElementById: node}),
  window: win, PhysioPlanPlayer, performance: {now: () => now},
  setInterval(fn) { const id = ++sequence; timers.set(id, fn); return id; },
  clearInterval(id) { timers.delete(id); },
 });
 win.PhysioPlayerUI.open({items: [
  {title: 'Fikcyjny krok A', durationSeconds: 5, notes: 'Tylko tekst'},
  {title: 'Fikcyjny krok B', durationSeconds: 3},
 ]});
 get('start').emit('click');
 assert.deepEqual(spoken, ['Fikcyjny krok A']);
 assert.equal(timers.size, 1);
 const originalTimer = [...timers.keys()][0];
 const before = cancels;

 get('voice').checked = false;
 get('voice').emit('change');
 assert.equal(cancels, before + 1);
 assert.equal(get('voice-status').textContent, '');
 assert.deepEqual([...timers.keys()], [originalTimer]);
 now = 2000;
 timers.get(originalTimer)();
 assert.equal(get('clock').textContent, '0:03');

 get('voice').checked = true;
 get('voice').emit('change');
 assert.match(get('voice-status').textContent, /Dostępny lokalny polski głos/);
 assert.deepEqual(spoken, ['Fikcyjny krok A']);
 assert.deepEqual([...timers.keys()], [originalTimer]);

 get('next').emit('click');
 get('start').emit('click');
 assert.deepEqual(spoken, ['Fikcyjny krok A', 'Fikcyjny krok B']);
 assert.equal(timers.size, 1);
});
