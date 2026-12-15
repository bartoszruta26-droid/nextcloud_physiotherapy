/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const test=require('node:test');
const html=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/templates/main.php'),'utf8');

test('local patient filters are named and point to the same list as pagination',()=>{
 assert.equal([...html.matchAll(/\bid="patient-list"/g)].length, 1);
 for(const id of ['patient-search','patient-search-fold','patient-state']){
  const markup=new RegExp('<label>([\\s\\S]*?)</label>','g');
  const label=Array.from(html.matchAll(markup), m=>m[1]).find(s=>s.includes('id="'+id+'"'));
  assert.ok(label, 'Missing label for '+id);
  const control=label.match(new RegExp('<(?:input|select)\\b[^>]*\\bid="'+id+'"[^>]*>'));
  assert.ok(control, 'Missing form control '+id);
  assert.match(control[0], /\baria-controls="patient-list"/);
  assert.match(label.replace(/<select\b[\s\S]*?<\/select>|<[^>]+>/g,''), /\p{L}/u);
 }
 for(const id of ['patient-prev','patient-next']){
  const control=html.match(new RegExp('<button\\b[^>]*\\bid="'+id+'"[^>]*>'));
  assert.ok(control, 'Missing pagination control '+id);
  assert.match(control[0], /\baria-controls="patient-list"/);
 }
});
