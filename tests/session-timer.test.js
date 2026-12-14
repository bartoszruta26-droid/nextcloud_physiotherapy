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
