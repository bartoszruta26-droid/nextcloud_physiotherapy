const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const src=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const start=src.indexOf(' function searchKey('), end=src.indexOf('\n async function load()',start);
assert.ok(start>=0&&end>start,'missing catalogue render implementation');
function render(rows,term='',state='all',pageLoaded=true,fold=false){
 const list={children:[],replaceChildren(){this.children=[];}};
 const el=(parent,tag,text='')=>{
  const n={tag,text,children:[]};
  parent.children.push(n);return n;
 };
 const context={list,rows,pageLoaded,search:{value:term,dataset:{foldDiacritics:String(fold)}},state:{value:state},button(){},el};
 vm.runInNewContext(src.slice(start,end)+'\nrender();',context);
 return list.children;
}
const fixtures=[
 {givenName:'Testowy',familyName:'Alfa',archived:false},
 {givenName:'Testowy',familyName:'Beta',archived:true},
];
test('an empty fetched page explicitly says it has no records',()=>{
 const list=render([]);
 assert.deepEqual(list.map(n=>[n.tag,n.text]),[['p','Na tej stronie nie ma kartotek.']]);
});
test('a loaded page with no matches does not look like an empty fetched page',()=>{
 const list=render(fixtures,'Gamma');
 assert.deepEqual(list.map(n=>[n.tag,n.text]),[['p','Na tej stronie nie ma kartotek pasujących do filtrów.']]);
});
test('a status filter still shows the matching fixture rows as before',()=>{
 const list=render(fixtures,'TESTOWY','archived');
 assert.deepEqual(list.map(n=>[n.tag,n.children[0].text]),[['article','Testowy Beta']]);
});

test('while no page has been confirmed, do not claim that it is empty',()=>{
 assert.deepEqual(render([],'','all',false),[]);
});

test('normalization matches canonically equivalent Polish names and repeated spaces',()=>{
 const rows=[{givenName:'Łukasz',familyName:'Żółć',archived:false}];
 const query='  ŁUKASZ   ŻÓŁĆ  '.normalize('NFD');
 assert.deepEqual(render(rows,query).map(n=>n.children[0].text),['Łukasz Żółć']);
 assert.deepEqual(render(rows,'Lukasz').map(n=>n.tag),['p']);
});

{
// Synthetic fixtures, UI filtering only; no real records.
const rows=Object.freeze([{givenName:'Próba',familyName:'Gamma',archived:false},{givenName:'Demo',familyName:'Alfa',archived:true},{givenName:'Próba',familyName:'Beta',archived:false}].map(Object.freeze));
const names=list=>list.filter(n=>n.tag==='article').map(n=>n.children[0].text);
const cases=[
 ['active filter excludes archived',()=>assert.deepEqual(names(render(rows,'','active')),['Próba Gamma','Próba Beta'])],
 ['all filter preserves server order',()=>assert.deepEqual(names(render(rows)),['Próba Gamma','Demo Alfa','Próba Beta'])],
 ['search by family-name substring',()=>assert.deepEqual(names(render(rows,'amm')),['Próba Gamma'])],
 ['search spanning both name fields',()=>assert.deepEqual(names(render(rows,'ba Be')),['Próba Beta'])],
 ['blank whitespace does not narrow results',()=>assert.deepEqual(names(render(rows,' \t\n ')),names(render(rows)))],
 ['status and text filters intersect',()=>assert.deepEqual(names(render(rows,'Alfa','active')),[])],
 ['archived status text is accurate',()=>assert.equal(render(rows,'Alfa','archived')[0].children[1].text,'Archiwalny')],
 ['active status text is accurate',()=>assert.equal(render(rows,'Gamma','active')[0].children[1].text,'Aktywny')],
 ['duplicate display names are not collapsed',()=>assert.deepEqual(names(render([rows[0],{...rows[0],id:'fixture-2'}])),['Próba Gamma','Próba Gamma'])],
 ['name punctuation is not treated as a regular expression',()=>assert.deepEqual(names(render([{givenName:'Test',familyName:'A.B',archived:false}],'A.B')),['Test A.B'])],
];
for(const [name,check] of cases)test(name,check);
}

 test('optional folded search preserves display spelling and default exact mode',()=>{
 const rows=[{givenName:'Łukasz',familyName:'Żółć',archived:false}];
 assert.deepEqual(render(rows,'Lukasz').map(n=>n.tag),['p']);
 assert.deepEqual(render(rows,'Lukasz Zolc','all',true,true).map(n=>n.children[0].text),['Łukasz Żółć']);
 });
