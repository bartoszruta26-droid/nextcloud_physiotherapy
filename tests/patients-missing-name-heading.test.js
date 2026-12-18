/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const test=require('node:test');

const source=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const start=source.indexOf(' function searchKey(');
const end=source.indexOf(' async function load(){',start);
assert.ok(start>=0&&end>start);
const fixture=[{givenName:'  ',familyName:42},{givenName:'  Fikcja  ',familyName:'  Przykładowa '}];
function headings(value){
 const found=[];
 const list={dataset:{restricted:'yes'},replaceChildren(){}};
 const render=new Function('list','search','state','rows','el','button','pageLoaded',source.slice(start,end)+';return render;')(
  list,{value,dataset:{}},{value:''},fixture,(_,tag,text)=>{if(tag==='h3')found.push(text);return{};},()=>{},true);
 render();
 return found;
}
test('missing name has a readable heading and present names are trimmed',()=>{
 assert.deepEqual(headings(''),['Kartoteka bez nazwy','Fikcja Przykładowa']);
});
test('the fallback label does not become invented searchable patient data',()=>{
 assert.deepEqual(headings('przykładowa'),['Fikcja Przykładowa']);
 assert.deepEqual(headings('bez nazwy'),[]);
});
