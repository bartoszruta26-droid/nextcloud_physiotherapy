/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const test=require('node:test');
const vm=require('node:vm');

const source=fs.readFileSync(require.resolve('../apps/nextcloud_patients/js/therapy-history.js'),'utf8');
const start=source.indexOf(' function previousStart(');
const end=source.indexOf(" panel.querySelector('[data-load]')",start);
assert.ok(start>=0&&end>start,'missing period loader');

function periodFixture(selected,from,prior,{earlierZone='Europe/Warsaw',previousLast=prior}={}){
 const renders=[],requests=[];
 const body={value:'last successful view',replaceChildren(next){this.value=next;}};
 const status={textContent:''};
 const DateTimeFormat=()=>({resolvedOptions:()=>({timeZone:'Europe/Warsaw'})});
 const context={AbortController, URL, Intl:{DateTimeFormat}, location:new URL('https://example.invalid/'),
  OC:{requestToken:'synthetic'}, calendar:{value:selected}, panel:{dataset:{url:'/mock/PATIENTID'}},
  status, body, prev:{}, next:{}, document:{createDocumentFragment(){return {};}},
  async fetch(url,options){
   requests.push([url.searchParams.get('date'),url.searchParams.get('zone'),options.signal]);
   const data=requests.length===1 ? {zone:'Europe/Warsaw',days:{[from]:{}}}
    : {zone:earlierZone,days:{[prior]:{},[previousLast]:{}}};
   return {ok:true,json:async()=>data};
  },
  comparePeriods(_,earlier,current){renders.push(['compare',earlier.zone,current.zone]);},
  renderPeriod(period){renders.push(['show',Object.keys(period.days).sort()[0]]);},
 };
 const load=vm.runInNewContext(`
  let patient='aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',request=null,offset=0,hasMore=false;
  ${source.slice(start,end)}
  load;
 `,context);
 return {load,requests,renders,body,status};
}

for(const [period,selected,startOfPeriod,prior] of [
 ['month','2032-03-30','2032-03-01','2032-02-01'],
 ['week','2032-01-03','2031-12-29','2031-12-22'],
]){
 test(`comparison uses the returned start of the ${period} to request the prior period`,async()=>{
  const f=periodFixture(selected,startOfPeriod,prior);
  await f.load(0,period,true);
  assert.deepEqual(f.requests.map(([date,zone])=>[date,zone]),[
   [selected,'Europe/Warsaw'],[prior,'Europe/Warsaw'],
  ]);
  assert.equal(f.requests[0][2],f.requests[1][2]);
  assert.deepEqual(f.renders,[['compare','Europe/Warsaw','Europe/Warsaw'],['show',startOfPeriod],['show',prior]]);
  assert.equal(f.status.textContent,'Porównanie gotowe.');
 });
}

for(const [label,options] of [
 ['overlapping dates',{previousLast:'2032-03-01'}],
 ['different time zones',{earlierZone:'UTC'}],
]){
 test(`comparison refuses ${label} without replacing the visible history`,async()=>{
  const f=periodFixture('2032-03-30','2032-03-01','2032-02-01',options);
  await f.load(0,'month',true);
  assert.equal(f.requests.length,2);
  assert.deepEqual(f.renders,[]);
  assert.equal(f.body.value,'last successful view');
  assert.match(f.status.textContent,/Nie można pobrać/);
 });
}
