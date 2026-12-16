/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {test}=require('node:test');
const html=readFileSync(join(__dirname,'../apps/nextcloud_patients/templates/main.php'),'utf8');

test('optional demographic inputs stay labelled and use their native input types',()=>{
 const form=html.match(/<form\b[^>]*\bid="patient-form"[^>]*>([\s\S]*?)<\/form>/);
 assert.ok(form);
 const required=[...form[1].matchAll(/<input\b[^>]*>/g)].map(([s])=>s)
  .filter(s=>/\srequired(?:\s|>)/.test(s)).map(s=>s.match(/\bname="([^"]+)"/)[1]);
 assert.deepEqual(required,['givenName','familyName']);
 const group=form[1].match(/<fieldset>\s*<legend>Dane dodatkowe \(opcjonalne\)<\/legend>([\s\S]*?)<\/fieldset>/);
 assert.ok(group);
 const controls=[...group[1].matchAll(/<label>\s*([^<]+?)\s*<input\b([^>]+)><\/label>/g)]
  .map(([,label,props])=>[label,props.match(/\bname="([^"]+)"/)?.[1],props.match(/\btype="([^"]+)"/)?.[1]]);
 assert.deepEqual(controls,[['Data urodzenia','birthDate','date'],['Telefon','phone','tel'],['E-mail','email','email']]);
});
