/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');
const PhysioCatalogueFilter = require('../js/catalogue-filter.js');

test('an older successful refresh cannot overwrite current rows and region options', async ()=>{
 const source=readFileSync(join(__dirname,'../js/catalogue.js'),'utf8');
 const start=source.indexOf(' async function refresh(){');
 const end=source.indexOf('\n form.addEventListener',start);
 assert.ok(start>=0 && end>start);
 const pending=[], notices=[];
 const region={ value:'Łokieć', options:[{value:'Łokieć'}],
   replaceChildren(){ this.options=[]; this.value=''; } };
 let renders=0;
 const state=vm.runInNewContext('let rows=[],refreshTicket=0;\n'+source.slice(start,end)+'\n({refresh,rows:()=>rows})',{
  request:()=>new Promise(resolve=>pending.push(resolve)), region, PhysioCatalogueFilter,
  add(parent){const option={};parent.options.push(option);return option;},
  render(){renders++;},notify(text){notices.push(text);},
 });
 const older=state.refresh(), newest=state.refresh();
 const confirmed=[{id:'new',bodyRegion:'łokieć'}];
 pending[1](confirmed);await newest;
 pending[0]([{id:'old-a',bodyRegion:'Stopa'},{id:'old-b',bodyRegion:'Kolano'}]);await older;
 assert.equal(state.rows(),confirmed);
 assert.equal(region.value,'łokieć');
 assert.deepEqual(region.options.map(x=>x.value),['','łokieć']);
 assert.equal(renders,1);
 assert.deepEqual(notices,['Liczba ćwiczeń: 1']);
});
