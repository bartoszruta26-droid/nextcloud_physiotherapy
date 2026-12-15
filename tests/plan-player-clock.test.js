/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {Player, queue} = require('../js/plan-player-core.js');

test('repeated pauses preserve the accumulated active time of a step', () => {
    let now = 100;
    const player = new Player(queue({items: [{title: 'A', durationSeconds: 7}]}), () => now);
    player.start();
    now += 1_000;
    player.pause();
    assert.equal(player.remaining, 6_000);
    now += 50_000;
    assert.equal(player.tick(), 6_000);
    player.start();
    now += 2_500;
    player.pause();
    assert.equal(player.remaining, 3_500);
    now += 100_000;
    player.start();
    now += 3_499;
    assert.equal(player.tick(), 1);
    assert.equal(player.state, 'running');
    now += 1;
    assert.equal(player.tick(), 0);
    assert.equal(player.state, 'elapsed');
    assert.equal(player.index, 0);
});

test('moving forward or backward discards the previous clock deadline', () => {
    let now = 0;
    const player = new Player(queue({items: [
        {title: 'A', durationSeconds: 3},
        {title: 'B', durationSeconds: 6}
    ]}), () => now);
    player.start();
    now = 2_000;
    player.next();
    now = 100_000;
    assert.equal(player.tick(), 6_000);
    assert.equal(player.state, 'ready');
    assert.equal(player.deadline, null);
    player.start();
    now += 1_000;
    assert.equal(player.tick(), 5_000);
    assert.equal(player.previous(), true);
    assert.equal(player.tick(), 3_000);
    assert.equal(player.deadline, null);
});

{
function fixture(value=1000,seconds=5){let now=value;const p=new Player([{seconds},{seconds:2}],()=>now);return {p,set(v){now=v;}};}
test('backward clock never adds remaining time',()=>{let {p,set}=fixture();p.start();set(2000);assert.equal(p.tick(),4000);set(1500);assert.equal(p.tick(),4000);});
test('NaN clock during playback preserves remaining',()=>{let {p,set}=fixture();p.start();set(NaN);assert.equal(p.tick(),5000);});
test('infinite clock during playback is ignored',()=>{let {p,set}=fixture();p.start();set(Infinity);assert.equal(p.tick(),5000);assert.equal(p.state,'running');});
test('invalid clock cannot start timer',()=>{let {p}=fixture(NaN);p.start();assert.equal(p.state,'ready');assert.equal(p.deadline,null);});
test('unrepresentable deadline cannot start timer',()=>{let {p}=fixture(Number.MAX_VALUE);p.start();assert.equal(p.state,'ready');});
test('pause on invalid reading preserves time',()=>{let {p,set}=fixture();p.start();set(NaN);p.pause();assert.equal(p.remaining,5000);assert.equal(p.state,'paused');});
test('valid clock recovery continues countdown',()=>{let {p,set}=fixture();p.start();set(NaN);p.tick();set(3000);assert.equal(p.tick(),3000);});
test('manual step does not depend on clock',()=>{let {p}=fixture(NaN,0);p.start();assert.equal(p.state,'manual');});
test('normal countdown and elapsed unchanged',()=>{let {p,set}=fixture();p.start();set(6000);assert.equal(p.tick(),0);assert.equal(p.state,'elapsed');});
test('moving to next step resets duration',()=>{let {p,set}=fixture();p.start();set(3000);p.tick();p.next();assert.equal(p.remaining,2000);assert.equal(p.deadline,null);});
}

test('a failed resume keeps paused time for the next valid resume', () => {
    let now = 0;
    const player = new Player(queue({items: [{title: 'A', durationSeconds: 5}]}), () => now);
    player.start();
    now = 2_000;
    player.pause();
    now = NaN;
    player.start();
    assert.equal(player.state, 'paused');
    assert.equal(player.deadline, null);
    assert.equal(player.remaining, 3_000);
    now = 20_000;
    player.start();
    now = 22_999;
    assert.equal(player.tick(), 1);
    now = 23_000;
    assert.equal(player.tick(), 0);
    assert.equal(player.state, 'elapsed');
});

test('pausing exactly at the deadline does not reopen or advance a step', () => {
    let now = 0;
    const player = new Player(queue({items: [
        {title: 'A', durationSeconds: 2},
        {title: 'B', durationSeconds: 3}
    ]}), () => now);
    player.start();
    now = 2_000;
    player.pause();
    assert.equal(player.state, 'elapsed');
    assert.equal(player.remaining, 0);
    assert.equal(player.deadline, null);
    assert.equal(player.index, 0);
    player.start();
    assert.equal(player.state, 'elapsed');
    assert.equal(player.index, 0);
    player.next();
    assert.equal(player.state, 'ready');
    assert.equal(player.remaining, 3_000);
});
