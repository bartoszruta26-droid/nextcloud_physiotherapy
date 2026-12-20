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

test('contact preference offers the same optional choices as the validator', () => {
 const server=readFileSync(join(__dirname,'../apps/nextcloud_patients/lib/Service/PatientData.php'),'utf8');
 const form=html.match(/<form\b[^>]*\bid="patient-form"[^>]*>([\s\S]*?)<\/form>/);
 assert.ok(form);
 const control=form[1].match(/<label>\s*Preferowana forma kontaktu\s*<select\b([^>]*)\bname="preferredContact"([^>]*)>([\s\S]*?)<\/select>\s*<\/label>/);
 assert.ok(control);
 const attrs=control[1]+control[2];
 assert.doesNotMatch(attrs,/\srequired\b/);
 const described=attrs.match(/\baria-describedby="([^"]+)"/);
 assert.ok(described);
 const notices=[...form[1].matchAll(/<p\b[^>]*\bid="([^"]+)"[^>]*>([^<]+)<\/p>/g)]
  .filter(([,id])=>id===described[1]);
 assert.equal(notices.length,1);
 assert.match(notices[0][2],/nie oznacza zgody na kontakt/);
 const options=[...control[3].matchAll(/<option\b[^>]*\bvalue="([^"]*)"[^>]*>([^<]+)<\/option>/g)];
 assert.deepEqual(options.map(([,value,label])=>[value,label]),[
  ['', 'Nie podano'], ['phone','Telefon'], ['email','E-mail'], ['in_person','Osobiście']
 ]);
 assert.doesNotMatch(control[3],/\sselected(?:\s|=|>)/);
 const allowlist=server.match(/in_array\(\$out\['preferredContact'\],\[([^\]]+)\],true\)/);
 assert.ok(allowlist);
 assert.deepEqual(options.map(([,value])=>value),[...allowlist[1].matchAll(/'([^']*)'/g)].map(([,value])=>value));
});
