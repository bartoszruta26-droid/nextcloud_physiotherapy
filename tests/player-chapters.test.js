/* SPDX-License-Identifier: MIT */
const test=require('node:test');
const assert=require('node:assert/strict');
const api=require('../js/plan-player-core.js');
const plan={items:[{title:'A',sets:2,durationSeconds:5,restSeconds:3},{title:'A'},{title:'B',sets:2}]};
const make=()=>new api.Player(api.queue(plan),()=>0);
test('chapters distinguish repeated titles and count rests with preceding item',()=>{
 const p=make();
 assert.deepEqual(p.exerciseStarts,[0,4,5]);
 assert.ok(Object.isFrozen(p.exerciseStarts));
 for(const [index,n] of [0,0,0,0,1,2,2].entries()){p.seek(index);assert.equal(p.exerciseIndex(),n);}
 p.next();assert.equal(p.exerciseIndex(),-1);
});
test('invalid selection never interrupts countdown',()=>{
 const p=make();p.start();
 for(const n of [-1,3,1.5,null,'1',NaN])assert.equal(p.selectExercise(n),false);
 assert.equal(p.state,'running');assert.equal(p.deadline,5000);
 assert.equal(p.selectExercise(1),true);assert.equal(p.state,'ready');
 assert.equal(p.deadline,null);assert.equal(p.progress().manualRemaining,3);
});
test('largest queue has only one choice per exercise',()=>{
 const p=new api.Player(api.queue({items:Array(100).fill({title:'X',sets:100,restSeconds:1})}),()=>0);
 assert.equal(p.exerciseStarts.length,100);
 p.selectExercise(99);assert.equal(p.index,19800);
});
test('selection waits for confirmation, stops timer and clears options on close',()=>{
 const nodes=new Map();let stops=0,cancels=0;
 const document={hidden:false,addEventListener(){},createElement(){return {};},
  getElementById(id){
   if(!nodes.has(id))nodes.set(id,{children:[],contains:()=>false,focus(){document.activeElement=this;},
    replaceChildren(){this.children=[];},appendChild(o){this.children.push(o);},addEventListener(k,f){this[k]=f;}});
   return nodes.get(id);
  }};
 const get=k=>document.getElementById('physio-player-'+k);
 const window={addEventListener(){},speechSynthesis:{getVoices:()=>[],cancel(){cancels++;}}};
 require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../js/plan-player.js'),'utf8'),
  {document,window,PhysioPlanPlayer:api,performance:{now:()=>0},setInterval:()=>1,clearInterval(){stops++;}});
 window.PhysioPlayerUI.open(plan);
 const select=get('exercise');
 assert.equal(select.children.length,3);assert.equal(get('back-item').disabled,true);
 get('start').click();select.selectedIndex=2;select.change();
 assert.equal(stops,0);const before=cancels;get('jump').click();
 assert.equal(stops,1);assert.ok(cancels>before);
 assert.equal(get('title').textContent,'B');assert.equal(document.activeElement,get('title'));
 assert.equal(get('forward-item').disabled,true);assert.equal(get('start').disabled,false);
 get('back-item').click();assert.equal(select.selectedIndex,1);
 get('forward-item').click();get('next').click();get('next').click();
 assert.equal(select.selectedIndex,-1);get('back-item').click();assert.equal(select.selectedIndex,2);
 get('close').click();assert.equal(select.children.length,0);
});
