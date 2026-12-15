/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const test=require('node:test');
const html=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/templates/main.php'),'utf8');

test('medical form explains its required fields before the first control',()=>{
 const form=html.match(/<form\b([^>]*\bid="medical-form"[^>]*)>([\s\S]*?)<\/form>/);
 assert.ok(form);
 assert.match(form[1],/\baria-describedby="medical-form-required"/);
 assert.equal((html.match(/\bid="medical-form-required"/g)??[]).length,1);
 assert.match(form[2],/^\s*<p id="medical-form-required">Pola wymagane: data zdarzenia i treść\.<\/p>/);
 const required=[...form[2].matchAll(/<(?:input|select|textarea)\b[^>]*>/g)]
  .map(([tag])=>tag).filter(tag=>/\srequired(?:\s|>)/.test(tag))
  .map(tag=>tag.match(/\bname="([^"]+)"/)?.[1]);
 assert.deepEqual(required,['eventDate','body']);
 assert.match(form[2],/<input\b[^>]*name="corrects"[^>]*readonly/);
});
