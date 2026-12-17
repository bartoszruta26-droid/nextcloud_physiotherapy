/* SPDX-License-Identifier: MIT */
const test = require('node:test');
const assert = require('node:assert/strict');
const bind = require('../apps/nextcloud_anatomy_atlas/third_party/open-anatomy-atlas/src/renderer/camera-controls.js');

function fixture() {
  const events = {}, calls = [];
  const canvas = {
    addEventListener(name, fn) { events[name] = fn; },
    focus() {}, setPointerCapture() {},
    classList: { toggle(_, active) { canvas.dragging = active; } },
  };
  const renderer = {};
  for (const action of ['zoom', 'orbit', 'pan']) renderer[action] = (...args) => calls.push([action, ...args]);
  const controls = bind(canvas, renderer, () => calls.push(['pick']), () => {});
  function send(type, id, x, y = 0, extra = {}) {
    events[type]({type,pointerId: id, pointerType:'touch', button:0, clientX:x, clientY:y, ...extra});
  }
  return {send, calls, canvas, controls};
}

test('pinch pans around the midpoint, then continues with one finger without picking', () => {
  const {send, calls, controls} = fixture();
  send('pointerdown',1,0); send('pointerdown',2,20);
  send('pointermove',2,40); send('pointerup',2,40);
  send('lostpointercapture',2,40);
  send('pointermove',1,5); send('pointerup',1,5);
  assert.deepEqual(calls, [['pan',10,0],['zoom',0.5],['orbit',5,0]]);
  assert.equal(controls.active(),false);
});
for (const event of ['pointercancel','lostpointercapture','blur']) {
  test(event + ' ends drag without picking', () => {
    const {send,calls,canvas} = fixture();
    send('pointerdown',1,0); send('pointermove',1,5); send(event,1,5);
    send('pointerup',1,5); send('pointerdown',2,0); send('pointerup',2,0);
    assert.deepEqual(calls,[['orbit',5,0],['pick']]);
    assert.equal(canvas.dragging,false);
  });
}
test('coincident touches and third pointer never produce invalid zoom or a tap',()=>{
  const {send,calls}=fixture();
  for(const id of [1,2,3]) send('pointerdown',id,0);
  send('pointermove',3,20); send('pointerup',3,20);
  send('pointermove',2,10); send('pointerup',1,0); send('pointerup',2,10);
  assert.deepEqual(calls,[['pan',5,0]]);
});
test('mouse context drag pans, small tap selects, large release does not',()=>{
  const {send,calls}=fixture();
  send('pointerdown',1,0,0,{button:2,pointerType:'mouse'});
  send('pointermove',1,7); send('pointerup',1,7);
  send('pointerdown',2,0); send('pointerup',2,1);
  send('pointerdown',3,0); send('pointerup',3,50);
  assert.deepEqual(calls,[['pan',7,0],['pick']]);
});
test('keyboard controls leave browser shortcuts and Tab untouched',()=>{
  const {send,calls}=fixture();
  let handled=0;
  const key=(key,extra={})=>send('keydown',0,0,0,{key,preventDefault(){handled++;},...extra});
  key('ArrowLeft');key('ArrowUp',{shiftKey:true});key('+');key('-');
  key('Tab');key('+',{ctrlKey:true});key('ArrowDown',{altKey:true});
  assert.equal(handled,4);
  assert.deepEqual(calls,[['orbit',-16,0],['pan',0,-16],['zoom',1/1.2],['zoom',1.2]]);
});

test('actual renderer updates camera and cancels animation without a GPU',()=>{
  const fs = require('node:fs');
  const vm = require('node:vm');
  const dir = require('node:path').resolve(__dirname, '../apps/nextcloud_anatomy_atlas/third_party/open-anatomy-atlas/src/renderer/');
  const html = fs.readFileSync(dir+'/index.html','utf8');
  assert.match(html,/src="camera-controls.js"[\s\S]*src="app.js"/);
  const Renderer = vm.runInNewContext(fs.readFileSync(dir+'/gl.js','utf8')+'\nAtlasRenderer');
  const renderer = Object.create(Renderer.prototype);
  const events = {};
  renderer.canvas = {clientHeight:600,addEventListener(k,f){events[k]=f;}};
  renderer.requestRender = () => {};
  renderer.camera = {yaw:0,pitch:0,dist:3,target:[0,0,0],fov:0.7};
  renderer.anim = {};
  bind(renderer.canvas, renderer, ()=>{}, ()=>{});
  const press = (key,shiftKey=false)=>events.keydown({key,shiftKey,preventDefault(){}});
  press('ArrowRight');
  assert.equal(renderer.anim,null);
  assert.notEqual(renderer.camera.yaw,0);
  press('ArrowUp',true);
  assert.ok(renderer.camera.target[1]<0);
  press('+');
  assert.equal(renderer.camera.dist,2.5);
  for(let i=0;i<100;i++)press('ArrowDown');
  assert.equal(renderer.camera.pitch,1.45);
});
