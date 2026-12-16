/* SPDX-License-Identifier: MIT */
// Each row exercises an independent synthetic input. No clinical thresholds.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const catalogue=require('../js/catalogue-filter.js');
const {queue,Player,spokenInstruction}=require('../js/plan-player-core.js');
const dates=require('../js/program-calendar-dates.js');
const time=require('../js/program-training-time.js');
const timing=require('../js/program-day-timing.js');
const {calculate}=require('../apps/nextcloud_dicomplus/js/measurements.js');
function cases(label,inputs,verify){
 assert.equal(inputs.length,10);
 inputs.forEach((value,i)=>test(label+' '+(i+1),()=>verify(value)));
}

const aliases=[['barki','shoulders','shoulder'],['łokieć','elbow','arm'],['dłoń','hand','arm'],
 ['głowa','head','head'],['kark','neck','head'],['plecy','back','torso'],['biodra','hips','hip'],
 ['łydka','calf','leg'],['staw kolanowy','knee joint','leg'],['kostka','ankle','foot']];
cases('catalogue bilingual regions',aliases,([pl,en,area])=>{
 const rows=[pl,en,'inne'].map((bodyRegion,id)=>({bodyRegion,id,title:'Próba'}));
 assert.deepEqual(catalogue.filterRows(rows,{area}).map(x=>x.id),[0,1]);
});
cases('catalogue filtered pagination',[1,2,3,7,10,24,25,26,50,100],size=>{
 const rows=Array.from({length:203},(_,i)=>({id:String(i).padStart(3,'0'),editable:i%2===0,title:'A',updatedAt:1}));
 const own=catalogue.filterRows([...rows].reverse(),{scope:'own',sort:'recent'});
 const pages=Array.from({length:Math.ceil(102/size)},(_,n)=>catalogue.page(own,n,size));
 assert.deepEqual(pages.flatMap(p=>p.rows),rows.filter(x=>x.editable));
 assert.equal(pages.at(-1).total,102);
});
cases('catalogue search preserves original labels',aliases,([pl,en])=>{
 const rows=[{title:' Fikcyjna  próba',bodyRegion:pl,equipment:en}];
 assert.deepEqual(catalogue.filterRows(rows,{search:en.toUpperCase()+' PROBA '+pl.toUpperCase()}),rows);
 assert.equal(rows[0].bodyRegion,pl);
});

const durations=[1,2,3,9,59,60,61,3599,3600,86400];
cases('pause resumes with one millisecond left',durations,seconds=>{
 let now=0;
 const p=new Player([{seconds}],()=>now);
 p.start();now=seconds*1000-1;p.pause();now+=10000;p.start();
 assert.equal(p.tick(),1);now++;p.tick();assert.equal(p.state,'elapsed');assert.equal(p.index,0);
});
cases('set and break totals',[1,2,3,5,9,10,20,50,99,100],sets=>{
 const steps=queue({items:[{title:'A',sets,durationSeconds:2,restSeconds:3},{title:'B'}]});
 const p=new Player(steps,()=>0);
 assert.equal(p.progress().remainingTimedMs,sets*5000);
 assert.equal(steps.length,sets*2+1);
 assert.equal(steps.at(-1).title,'B');
});
cases('voice excludes private fields',['notes','title','equipment','section','patient','description','owner','id','exerciseId','createdBy'],field=>{
 const step={kind:'exercise',instructions:' A ',precautions:' B ',[field]:'PRIVATE'};
 assert.equal(spokenInstruction(step),'A\nŚrodki ostrożności: B');
 assert.equal(spokenInstruction({...step,kind:'rest'}),'');
});

const src=fs.readFileSync(require.resolve('../apps/nextcloud_patients/js/patients.js'),'utf8');
const start=src.indexOf(' function validHistory(');
const end=src.indexOf(" document.getElementById('medical-history-load')",start);
assert.ok(start>=0&&end>start);
const valid=vm.runInNewContext(src.slice(start,end)+'\nvalidHistory');
function history(){
 return {complete:true,excluded:0,groups:[{metric:'Fixture',unit:'u',method:'Test',bodyRegion:'',side:'',
  points:[{date:'2024-02-29',value:'-2',sequence:1},{date:'2024-03-01',value:'2',sequence:2}],
  summary:{first:'-2',last:'2',count:2,minimum:-2,maximum:2,difference:4,mean:0,median:0,sampleSd:Math.sqrt(8)}}]};
}
cases('history rejects malformed dates',['0000-01-01','1900-02-29','2023-02-29','2024-02-30','2024-04-31','2024-00-01','2024-13-01','2024-1-2','20240229',null],date=>{
 const h=history();assert.ok(valid(h));h.groups[0].points[0].date=date;assert.equal(valid(h),false);
});
cases('history rejects inconsistent summary',['first','last','count','minimum','maximum','difference','mean','median','sampleSd','missing'],k=>{
 const h=history();assert.ok(valid(h));
 if(k==='missing')delete h.groups[0].summary;else h.groups[0].summary[k]=99;
 assert.equal(valid(h),false);
});
cases('history rejects duplicate or malformed sequence',[1,0.5,-1,'2',null,NaN,Infinity,Number.MAX_SAFE_INTEGER+1,[],false],n=>{
 const h=history();assert.ok(valid(h));h.groups[0].points[1].sequence=n;assert.equal(valid(h),false);
});

cases('calendar month lengths', [['1900-02',28],['2000-02',29],['2024-02',29],['2100-02',28],['2400-02',29],['2024-04',30],['2025-01',31],['2025-09',30],['2025-12',31],['9998-12',31]],([month,n])=>{
 const result=dates.month(month+'-15');assert.equal(result.length,n);assert.equal(result.at(-1),month+'-'+n);
});
cases('calendar interval endpoints',[1,2,10,30,45,59,60,90,120,600],duration=>{
 const a={start:'00:00',duration};
 const fmt=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
 assert.equal(time.overlaps(a,{start:fmt(duration),duration:1}),false);
 assert.equal(time.overlaps(a,{start:fmt(duration-1),duration:1}),true);
});
cases('planner preserves timing on occupied day',[1,2,5,7,10,14,20,27,29,30],day=>{
 const slots=timing.create(time);
 const defaults={start:'12:00',mode:'home',duration:30};
 slots.set(day,defaults);slots.set(day+1,{...defaults,start:'13:00'});
 assert.equal(slots.move(day,day+1),false);
 assert.equal(slots.get(day+1,defaults).start,'13:00');
 slots.remove(day+1);assert.equal(slots.move(day,day+1),true);
 assert.equal(slots.get(day+1,{...defaults,start:'14:00'}).start,'12:00');
});

const spacings=[[1,1],[1,2],[2,1],[0.5,2],[2,0.5],[1.25,1.5],[3,4],[4,3],[0.1,0.2],[0.25,0.25]];
function view(spacing){return {modality:'CT',geometry:{orientation:[1,0,0,0,1,0],position:[1,2,3],spacing,rows:100,cols:100,frame:'1.2'}};}
for(const mode of ['distance','rectangle','ellipse']){
 cases('DICOM synthetic reversed '+mode,spacings,spacing=>{
  const [dy,dx]=spacing,points=[[0.1,0.1],[0.4,0.3]];
  const expected=mode==='distance'?Math.hypot(30*dx,20*dy):600*dx*dy*(mode==='ellipse'?Math.PI/4:1);
  for(const order of [points,[...points].reverse()]){
   const result=calculate(view(spacing),mode,order);
   assert.ok(Math.abs(result.value-expected)<1e-8);
   assert.equal(result.unit,mode==='distance'?'mm':'mm²');
  }
 });
}
