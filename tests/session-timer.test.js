const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname,'../js/session-timer.js'),'utf8');
function fixture(value='5'){
 let now=0,id=0;const callbacks=new Map(),events={};
 const input={value},output={textContent:''};
 const root={querySelector(selector){if(selector==='input')return input;if(selector==='output')return output;return {addEventListener(_,fn){events[selector]=fn;}};}};
 vm.runInNewContext(source,{document:{getElementById:()=>root},performance:{now:()=>now},setInterval(fn){const next=id++;callbacks.set(next,fn);return next;},clearInterval(i){callbacks.delete(i);}});
 return {input,output,click(name){events['[data-'+name+']']();},advance(ms){now+=ms;for(const fn of [...callbacks.values()])fn();},active:()=>callbacks.size};
}
const f=fixture();
assert.equal(f.output.textContent,'0:00'); // 1 initial
f.click('start');assert.equal(f.output.textContent,'0:05'); // 2 start
f.click('start');assert.equal(f.active(),1); // 3 repeated start, including handle zero
f.advance(1000);assert.equal(f.output.textContent,'0:04'); // 4 tick
f.click('pause');f.advance(10000);assert.equal(f.output.textContent,'0:04');assert.equal(f.active(),0); // 5 pause
f.input.value='invalid';f.click('start');assert.equal(f.active(),1);assert.equal(f.output.textContent,'0:04'); // 6 resume snapshot
f.advance(4000);assert.equal(f.output.textContent,'0:00');assert.equal(f.active(),0); // 7 completion
f.input.value='2';f.click('start');assert.equal(f.output.textContent,'0:02'); // 8 restart
f.click('reset');assert.equal(f.active(),0);assert.equal(f.output.textContent,'0:00'); // 9 reset
for(const v of ['0','-1','1.5','86401','NaN','']){f.input.value=v;f.click('start');assert.equal(f.active(),0);} // 10 invalid new durations
console.log('Standalone session timer: 10 scenarios OK');

const fractional=fixture('5');
fractional.click('start');
for(let cycle=0;cycle<4;cycle++){
 fractional.advance(250); fractional.click('pause');
 fractional.advance(20000); assert.equal(fractional.active(),0);
 fractional.click('start');
}
assert.equal(fractional.output.textContent,'0:04');
fractional.advance(3999); assert.equal(fractional.output.textContent,'0:01');
fractional.advance(1); assert.equal(fractional.output.textContent,'0:00');
assert.equal(fractional.active(),0);
const boundary=fixture('1');
boundary.click('start');boundary.advance(999);boundary.click('pause');boundary.click('start');
boundary.advance(1); assert.equal(boundary.output.textContent,'0:00');
assert.equal(boundary.active(),0);
console.log("Fractional pause and one-millisecond boundary passed");

{
// Deterministic queued-callback fixtures; no real timer.
function timer(value='5'){
 let now=0,id=0,events={},callbacks=new Map(),history=[];
 const input={value},output={textContent:''};
 const root={querySelector(q){return q==='input'?input:q==='output'?output:{addEventListener(_,fn){events[q]=fn;}};}};
 vm.runInNewContext(source,{document:{getElementById:()=>root},performance:{now:()=>now},setInterval(fn){const h=id++;callbacks.set(h,fn);history.push(fn);return h;},clearInterval(h){callbacks.delete(h);}});
 return {input,output,click(n){events['[data-'+n+']']();},advance(ms){now+=ms;for(const fn of [...callbacks.values()])fn();},stale(i){history[i]();},active:()=>callbacks.size};
}
const cases=[
 ['initial',()=>{let h=timer();assert.equal(h.output.textContent,'0:00');}],
 ['start',()=>{let h=timer();h.click('start');assert.equal(h.output.textContent,'0:05');}],
 ['duplicate start',()=>{let h=timer();h.click('start');h.click('start');assert.equal(h.active(),1);}],
 ['pause snapshot',()=>{let h=timer();h.click('start');h.advance(1000);h.click('pause');h.advance(1000);assert.equal(h.output.textContent,'0:04');}],
 ['stale pause tick',()=>{let h=timer();h.click('start');h.advance(1000);h.click('pause');h.advance(1000);h.stale(0);assert.equal(h.output.textContent,'0:04');}],
 ['stale reset tick',()=>{let h=timer();h.click('start');h.click('reset');h.stale(0);assert.equal(h.output.textContent,'0:00');}],
 ['restart after reset',()=>{let h=timer();h.click('start');h.click('reset');h.input.value='2';h.click('start');h.stale(0);assert.equal(h.output.textContent,'0:02');}],
 ['resume snapshot',()=>{let h=timer();h.click('start');h.advance(1000);h.click('pause');h.input.value='bad';h.click('start');assert.equal(h.output.textContent,'0:04');}],
 ['natural expiry',()=>{let h=timer('1');h.click('start');h.advance(1000);h.stale(0);assert.equal(h.active(),0);assert.equal(h.output.textContent,'0:00');}],
 ['invalid input',()=>{let h=timer('0');h.click('start');assert.equal(h.active(),0);}]];
for(const [name,check] of cases){check();console.log('PASS',name);}
}

{
const test=require('node:test');
function clockFixture(value='5',start=0){
 let now=start,id=0;const callbacks=new Map(),events={},input={value},output={textContent:''};
 const root={querySelector(q){return q==='input'?input:q==='output'?output:{addEventListener(_,fn){events[q]=fn;}};}};
 vm.runInNewContext(source,{document:{getElementById:()=>root},performance:{now:()=>now},setInterval(fn){const h=id++;callbacks.set(h,fn);return h;},clearInterval(h){callbacks.delete(h);}});
 return {input,output,click(n){events['[data-'+n+']']();},set(n){now=n;for(const cb of [...callbacks.values()])cb();},active:()=>callbacks.size};
}
const cases=[
 ['invalid clock does not start',()=>{let h=clockFixture('5',NaN);h.click('start');assert.equal(h.active(),0);assert.equal(h.output.textContent,'0:00');}],
 ['infinite clock does not start',()=>{let h=clockFixture('5',Infinity);h.click('start');assert.equal(h.active(),0);assert.equal(h.output.textContent,'0:00');}],
 ['unrepresentable deadline does not start',()=>{let h=clockFixture('5',Number.MAX_VALUE);h.click('start');assert.equal(h.active(),0);assert.equal(h.output.textContent,'0:00');}],
 ['invalid tick preserves display',()=>{let h=clockFixture();h.click('start');h.set(1000);h.set(NaN);assert.equal(h.output.textContent,'0:04');assert.equal(h.active(),1);}],
 ['infinite tick preserves display',()=>{let h=clockFixture();h.click('start');h.set(Infinity);assert.equal(h.output.textContent,'0:05');assert.equal(h.active(),1);}],
 ['backward clock does not add time',()=>{let h=clockFixture();h.click('start');h.set(2000);h.set(1000);assert.equal(h.output.textContent,'0:03');}],
 ['pause with invalid clock keeps remaining time',()=>{let h=clockFixture();h.click('start');h.set(1000);h.set(NaN);h.click('pause');assert.equal(h.output.textContent,'0:04');assert.equal(h.active(),0);}],
 ['invalid resume retains paused duration',()=>{let h=clockFixture();h.click('start');h.set(1000);h.click('pause');h.set(NaN);h.click('start');h.input.value='1';h.set(10000);h.click('start');assert.equal(h.output.textContent,'0:04');}],
 ['recovery finishes timer',()=>{let h=clockFixture();h.click('start');h.set(NaN);h.set(5000);assert.equal(h.active(),0);assert.equal(h.output.textContent,'0:00');}],
 ['normal reset unaffected',()=>{let h=clockFixture();h.click('start');h.set(1000);h.click('reset');assert.equal(h.active(),0);assert.equal(h.output.textContent,'0:00');}],
];
for(const [name,check] of cases)test(name,check);
}

{
const visibilityTest=require('node:test');
function visibilityFixture(value='5'){
 let now=0,id=0;const callbacks=new Map(),events={},listeners={},input={value},output={textContent:''};
 const root={querySelector(q){return q==='input'?input:q==='output'?output:{addEventListener(_,fn){events[q]=fn;}};}};
 vm.runInNewContext(source,{document:{getElementById:()=>root,addEventListener(n,fn){listeners[n]=fn;}},performance:{now:()=>now},setInterval(fn){const h=id++;callbacks.set(h,fn);return h;},clearInterval(h){callbacks.delete(h);}});
 return {input,output,click(n){events['[data-'+n+']']();},set(n){now=n;},visible(){listeners.visibilitychange?.();},active:()=>callbacks.size};
}
visibilityTest('visible tab catches up without interval callback',()=>{const h=visibilityFixture();h.click('start');h.set(2000);h.visible();assert.equal(h.output.textContent,'0:03');});
visibilityTest('visible tab completes expired countdown',()=>{const h=visibilityFixture();h.click('start');h.set(5000);h.visible();assert.equal(h.output.textContent,'0:00');assert.equal(h.active(),0);});
visibilityTest('paused countdown does not advance on visibility',()=>{const h=visibilityFixture();h.click('start');h.set(1000);h.click('pause');h.set(5000);h.visible();assert.equal(h.output.textContent,'0:04');});
visibilityTest('reset remains idle on visibility',()=>{const h=visibilityFixture();h.click('start');h.click('reset');h.set(5000);h.visible();assert.equal(h.active(),0);assert.equal(h.output.textContent,'0:00');});
visibilityTest('backward reading does not add time on visibility',()=>{const h=visibilityFixture();h.click('start');h.set(2000);h.visible();h.set(1000);h.visible();assert.equal(h.output.textContent,'0:03');});
visibilityTest('invalid reading does not finish countdown',()=>{const h=visibilityFixture();h.click('start');h.set(NaN);h.visible();assert.equal(h.output.textContent,'0:05');assert.equal(h.active(),1);});
visibilityTest('repeated visibility does not add timers',()=>{const h=visibilityFixture();h.click('start');h.visible();h.visible();assert.equal(h.active(),1);});
visibilityTest('resume catches up on visibility',()=>{const h=visibilityFixture();h.click('start');h.set(1000);h.click('pause');h.set(6000);h.click('start');h.set(8000);h.visible();assert.equal(h.output.textContent,'0:02');});
visibilityTest('one millisecond remaining is rounded up',()=>{const h=visibilityFixture('2');h.click('start');h.set(1999);h.visible();assert.equal(h.output.textContent,'0:01');});
visibilityTest('idle timer remains zero',()=>{const h=visibilityFixture();h.set(5000);h.visible();assert.equal(h.output.textContent,'0:00');});
}

require('node:test')('timer only writes when the displayed second changes',()=>{
 let now=0,current='',interval,clickStart;
 const writes=[],output={get textContent(){return current;},set textContent(value){current=value;writes.push(value);}};
 const root={querySelector(q){ if(q==='input')return {value:'2'};if(q==='output')return output;
  return {addEventListener(_,fn){if(q==='[data-start]')clickStart=fn;}};
 }};
 vm.runInNewContext(source,{document:{getElementById:()=>root},performance:{now:()=>now},
  setInterval(fn){interval=fn;return 0;},clearInterval(){interval=null;}});
 clickStart();
 for(now of [200,400,600,800,1000,1200,1400,1600,1800,2000])interval();
 assert.deepEqual(writes,['0:00','0:02','0:01','0:00']);
 assert.equal(interval,null);
});
