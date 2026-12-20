/* SPDX-License-Identifier: MIT */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');
const PhysioPlanPlayer = require('../js/plan-player-core.js');
const script = fs.readFileSync(require.resolve('../js/plan-player.js'), 'utf8');

function fixture(seconds) {
    const nodes = new Map(), intervals = new Map(), spoken = [];
    let now = NaN, nextInterval = 0;
    const document = {hidden: false, activeElement: null, addEventListener() {},
        getElementById(id) {
            if (!nodes.has(id)) nodes.set(id, {
                checked: false, hidden: true, contains: () => false,
                addEventListener(event, fn) { this[event] = fn; },
                focus() { document.activeElement = this; }
            });
            return nodes.get(id);
        }};
    const window = {addEventListener() {},
        SpeechSynthesisUtterance: function Utterance(text) {this.text = text;},
        speechSynthesis: {
            getVoices: () => [{lang: 'pl-PL', localService: true}],
            speak(value) { spoken.push(value.text); },
            cancel() {}
        }};
    vm.runInNewContext(script, {
        document, window, PhysioPlanPlayer, performance: {now: () => now},
        setInterval(fn) { intervals.set(++nextInterval, fn); return nextInterval; },
        clearInterval(id) { intervals.delete(id); }
    });
    const get = id => document.getElementById('physio-player-' + id);
    get('voice').checked = true;
    window.PhysioPlayerUI.open({items: [{title: 'Fikcyjna próba', durationSeconds: seconds}]});
    get('start').focus();
    return {get, intervals, spoken, focus: () => document.activeElement, setNow: value => {now = value;}};
}

test('rejected timed start leaves focus on Start and stays silent until a successful retry', () => {
    const view = fixture(5), {get, intervals, spoken} = view;
    get('start').click();
    assert.equal(view.focus(), get('start'));
    assert.equal(get('start').disabled, false);
    assert.equal(get('pause').disabled, true);
    assert.equal(get('clock').textContent, '0:05');
    assert.match(get('status').textContent, /Gotowe do rozpoczęcia/);
    assert.equal(intervals.size, 0);
    assert.deepEqual(spoken, []);

    view.setNow(1000);
    get('start').click();
    assert.equal(view.focus(), get('pause'));
    assert.equal(get('start').disabled, true);
    assert.equal(intervals.size, 1);
    assert.deepEqual(spoken, ['Fikcyjna próba']);
    view.setNow(2000);
    [...intervals.values()][0]();
    assert.equal(get('clock').textContent, '0:04');
});

test('a step without a timer can start from the keyboard with the same invalid clock', () => {
    const view = fixture(0), {get, intervals, spoken} = view;
    get('start').click();
    assert.equal(view.focus(), get('next'));
    assert.equal(get('start').disabled, true);
    assert.equal(get('pause').disabled, true);
    assert.match(get('status').textContent, /Krok bez czasu/);
    assert.equal(intervals.size, 0);
    assert.deepEqual(spoken, ['Fikcyjna próba']);
});
