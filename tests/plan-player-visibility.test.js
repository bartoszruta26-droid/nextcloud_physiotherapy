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
    emit(name, event) { return listeners.get(name)?.(event); },
  };
}

for (const [event, restore] of [
  ['visibilitychange', 'visibilitychange'], ['pagehide', 'visibilitychange'], ['pagehide', 'pageshow'],
]) {
  test(event + ' pauses the countdown; ' + restore + ' does not resume it', () => {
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
    if (restore === 'pageshow') window.emit('pageshow', {persisted: true});
    else document.emit('visibilitychange');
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

{
function startFixture(now=0,durationSeconds=5,enabled=true){
 const nodes=new Map(),timers=new Map(),spoken=[];let nextTimer=0;
 const root={hidden:true,contains:()=>false};
 function node(id){if(id==='physio-plan-player')return root;if(!nodes.has(id))nodes.set(id,events({focus(){}}));return nodes.get(id);}
 const get=id=>node('physio-player-'+id);
 const document=events({hidden:false,getElementById:node});
 const window=events({speechSynthesis:{cancel(){},getVoices:()=>[{localService:true,lang:'pl-PL'}],speak(u){spoken.push(u.text);}},SpeechSynthesisUtterance:class{constructor(text){this.text=text;}}});
 get('voice').checked=enabled;
 vm.runInNewContext(source,{document,window,PhysioPlanPlayer,performance:{now:()=>now},setInterval(fn){timers.set(++nextTimer,fn);return nextTimer;},clearInterval(id){timers.delete(id);}});
 window.PhysioPlayerUI.open({items:[{title:'Synthetic exercise',durationSeconds}]});
 return {get,spoken,timers,set(v){now=v;},start(){get('start').emit('click');},pause(){get('pause').emit('click');}};
}
for(const bad of [NaN,Infinity,-Infinity,Number.MAX_VALUE])test('no voice on failed timed start '+bad,()=>{const h=startFixture(bad);h.start();assert.equal(h.spoken.length,0);assert.equal(h.timers.size,0);assert.equal(h.get('start').disabled,false);});
test('successful timed start speaks once',()=>{const h=startFixture();h.start();assert.equal(h.spoken.length,1);assert.equal(h.timers.size,1);});
test('manual step can speak without a clock',()=>{const h=startFixture(NaN,0);h.start();assert.equal(h.spoken.length,1);assert.equal(h.timers.size,0);});
test('voice disabled remains silent',()=>{const h=startFixture(0,5,false);h.start();assert.equal(h.spoken.length,0);assert.equal(h.timers.size,1);});
test('valid retry after failed start speaks only once',()=>{const h=startFixture(NaN);h.start();h.set(0);h.start();assert.equal(h.spoken.length,1);assert.equal(h.timers.size,1);});
test('resume does not repeat the title',()=>{const h=startFixture();h.start();h.set(1000);h.pause();h.set(5000);h.start();assert.equal(h.spoken.length,1);assert.equal(h.timers.size,1);});
test('repeated start does not repeat the title',()=>{const h=startFixture();h.start();h.start();assert.equal(h.spoken.length,1);assert.equal(h.timers.size,1);});
}
