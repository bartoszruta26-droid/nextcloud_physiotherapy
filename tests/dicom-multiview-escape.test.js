/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = readFileSync(path.join(__dirname,'../apps/nextcloud_dicomplus/js/multiview.js'),'utf8');
function harness(count) {
  const events = {};
  const grid = {dataset:{}, addEventListener(type, callback) { events[type] = callback; }};
  const toggle = {addEventListener(type, callback) { events[type] = callback; }};
  const fitCalls = [];
  let controls = 0, overlays = 0;
  const click = source.match(/^\s*get\('expand'\)\.addEventListener\('click'.*$/m)?.[0];
  const keyboard = source.match(/^\s*grid\.addEventListener\('keydown'.*$/m)?.[0];
  assert.ok(click && keyboard, 'expected real multiview event handlers');
  vm.runInNewContext(`let expanded=false, active=1;\n${click}\n${keyboard}`, {
    count, grid, get:id => {assert.equal(id,'expand'); return toggle;},
    panels:Array.from({length:count}, (_, i) => i),
    fit:id => fitCalls.push(id), controls:() => controls++, overlays:() => overlays++,
  });
  return {grid,events,fitCalls,calls:() => [controls,overlays]};
}

test('Escape restores the comparison grid once and leaves other keys alone', () => {
  const app = harness(3);
  app.events.click();
  assert.equal(app.grid.dataset.expanded,'2');
  assert.deepEqual(app.fitCalls,[0,1,2]);
  assert.deepEqual(app.calls(),[1,1]);
  app.events.keydown({key:'ArrowDown'});
  assert.equal(app.grid.dataset.expanded,'2');
  assert.deepEqual(app.calls(),[1,1]);
  app.events.keydown({key:'Escape'});
  assert.equal(Object.hasOwn(app.grid.dataset,'expanded'),false);
  assert.deepEqual(app.fitCalls,[0,1,2,0,1,2]);
  assert.deepEqual(app.calls(),[2,2]);
  app.events.keydown({key:'Escape'});
  assert.deepEqual(app.fitCalls,[0,1,2,0,1,2]);
  assert.deepEqual(app.calls(),[2,2]);
});

test('single panel does not enter or leave the expanded comparison state', () => {
  const app = harness(1);
  app.events.click();
  app.events.keydown({key:'Escape'});
  assert.equal(Object.hasOwn(app.grid.dataset,'expanded'),false);
  assert.deepEqual(app.fitCalls,[]);
  assert.deepEqual(app.calls(),[0,0]);
});

{
const keyStart=source.indexOf("   surface.addEventListener('keydown',");
const keyEnd=source.indexOf("\n   select.addEventListener",keyStart);
assert.ok(keyStart>=0&&keyEnd>keyStart);
function keyFixture(active=0,displayed=true){
 let keydown,prevented=0,fitCalls=0,controlCalls=0;const nav=[],p={displayed,group:displayed?{items:[{},{}]}:null,settings:{zoom:2}};
 vm.runInNewContext(source.slice(keyStart,keyEnd),{surface:{addEventListener(_,fn){keydown=fn;}},active,i:0,p,navigate:(_,cmd)=>nav.push(cmd),PhysioDicomViewportSettings:{zoomFactor:n=>Math.max(1,Math.min(4,n))},fit:()=>fitCalls++,controls:()=>controlCalls++});
 return {p,nav,send(key,options={}){keydown({key,...options,preventDefault(){prevented++;}});},counts:()=>[prevented,fitCalls,controlCalls]};
}
test('unmodified arrows navigate',()=>{let h=keyFixture();h.send('ArrowDown');h.send('ArrowUp');assert.deepEqual(h.nav,['next','previous']);assert.deepEqual(h.counts(),[2,0,0]);});
test('Control shortcut stays untouched',()=>{let h=keyFixture();h.send('ArrowLeft',{ctrlKey:true});assert.deepEqual(h.nav,[]);assert.deepEqual(h.counts(),[0,0,0]);});
test('Alt shortcut stays untouched',()=>{let h=keyFixture();h.send('ArrowRight',{altKey:true});assert.deepEqual(h.nav,[]);assert.deepEqual(h.counts(),[0,0,0]);});
test('Meta shortcut stays untouched',()=>{let h=keyFixture();h.send('Home',{metaKey:true});assert.deepEqual(h.nav,[]);assert.deepEqual(h.counts(),[0,0,0]);});
test('Shift navigation stays untouched',()=>{let h=keyFixture();h.send('End',{shiftKey:true});assert.deepEqual(h.nav,[]);assert.deepEqual(h.counts(),[0,0,0]);});
test('composition input stays untouched',()=>{let h=keyFixture();h.send('ArrowDown',{isComposing:true});assert.deepEqual(h.nav,[]);assert.deepEqual(h.counts(),[0,0,0]);});
test('prototype names are not commands',()=>{let h=keyFixture();for(const key of ['constructor','toString','__proto__'])h.send(key);assert.deepEqual(h.nav,[]);assert.deepEqual(h.counts(),[0,0,0]);});
test('already handled navigation and zoom keys do not change the active comparison panel',()=>{
 const h=keyFixture();
 for(const key of ['ArrowDown','Home','+','-'])h.send(key,{defaultPrevented:true});
 assert.deepEqual(h.nav,[]);
 assert.equal(h.p.settings.zoom,2);
 assert.deepEqual(h.counts(),[0,0,0]);
});
test('inactive panel ignores keys',()=>{let h=keyFixture(1);h.send('ArrowDown');assert.deepEqual(h.nav,[]);assert.deepEqual(h.counts(),[0,0,0]);});
test('Shift plus remains a zoom shortcut',()=>{let h=keyFixture();h.send('+',{shiftKey:true});assert.equal(h.p.settings.zoom,2.5);assert.deepEqual(h.counts(),[1,1,1]);});
test('modified zoom shortcut remains with browser',()=>{let h=keyFixture();h.send('+',{ctrlKey:true});assert.equal(h.p.settings.zoom,2);assert.deepEqual(h.counts(),[0,0,0]);});
}

for (const option of ['defaultPrevented','isComposing','altKey','ctrlKey','metaKey','shiftKey']) {
 test('Escape preserves enlarged panel when '+option,()=>{
  const app=harness(3);
  app.events.click();
  app.events.keydown({key:'Escape',[option]:true});
  assert.equal(app.grid.dataset.expanded,'2');
  assert.deepEqual(app.calls(),[1,1]);
  app.events.keydown({key:'Escape'});
  assert.equal(Object.hasOwn(app.grid.dataset,'expanded'),false);
  assert.deepEqual(app.calls(),[2,2]);
 });
}
