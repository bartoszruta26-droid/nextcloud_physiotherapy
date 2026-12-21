/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const test = require('node:test');
const {runInNewContext} = require('node:vm');

const source = readFileSync(join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
const start = source.indexOf(' async function loadMedical(');
const end = source.indexOf(' mf.elements.kind.addEventListener', start);
assert.ok(start >= 0 && end > start);

test('an absent source in a consultation does not hide this or the following entry', async () => {
 const entry = (kind,id,sourceEntry)=>({kind,id,eventDate:'2026-01-01',createdAt:1767225600,
  sequence:1,body:'Fikcyjny wpis '+id,sourceEntry});
 const entries = [
  entry('consultation','first',null),
  entry('consultation','second',42),
  entry('consultation','third','   '),
  entry('consultation','valid','fixture123456789'),
  entry('visit','last',null),
 ];
 const state = {
  medicalPatient:{id:'demo',archived:false},medicalTicket:0,medicalOffset:0,
  medicalRows:[],mp:{disabled:true},mn:{disabled:true},medicalFilter:{value:'',addEventListener(){}},
  ml:{children:[],replaceChildren(){this.children=[];}},ms:{},
  detailFields:{},button(){},
  el(parent,tag,text){const child={tag,text,children:[]};parent.children.push(child);return child;},
  async req(path){assert.equal(path,'/demo/medical?offset=0');return entries;},
 };
 const loadMedical=runInNewContext(source.slice(start,end)+'\nloadMedical;',state);
 await loadMedical(0);
 assert.equal(state.ml.children.length,5);
 const texts=state.ml.children.map(item=>item.children.map(child=>child.text));
 for(const card of texts.slice(0,3))assert.ok(card.includes('Nie podano wpisu źródłowego.'));
 assert.ok(texts[3].includes('Wpis źródłowy fixture1'));
 assert.ok(texts[3].every(text=>!String(text).includes('fixture123456789')));
 assert.ok(texts[4].includes('Fikcyjny wpis last'));
 assert.ok(texts[4].every(text=>!String(text).includes('wpisu źródłowego')));
 assert.equal(state.ms.textContent,'Widoczne wpisy: 5 / 5 na stronie');
});
