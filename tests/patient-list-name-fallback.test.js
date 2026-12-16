const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const start=source.indexOf(' function searchKey('),end=source.indexOf(' async function load(){',start);
assert.ok(start>=0&&end>start);
for(const [row,expected] of [[{givenName:'Fixture'},'Fixture'],[{familyName:'Example'},'Example'],[{givenName:null,familyName:'Example'},'Example'],[{givenName:42,familyName:'Example'},'Example'],[{givenName:'Fixture',familyName:'Example'},'Fixture Example']]){
 test('patient list name '+JSON.stringify(row),()=>{
  const list={children:[],replaceChildren(){this.children=[];}};
  const render=vm.runInNewContext(source.slice(start,end)+'\nrender',{rows:[{...row,archived:true}],list,search:{value:''},state:{value:'all'},pageLoaded:true,button(){},el(parent,tag,text){const child={tag,text,children:[]};parent.children.push(child);return child;}});
  render();assert.equal(list.children[0].children[0].text,expected);
 });
}

test('preferred name matches in either order without exposing contact or language',()=>{
 const list={children:[],replaceChildren(){this.children=[];}};
 const rows=[{givenName:'Ewa',familyName:'Próba',preferredName:'Łucja',preferredLanguage:'polski',preferredContact:'phone',archived:true}];
 const search={dataset:{foldDiacritics:'true'}};
 const render=vm.runInNewContext(source.slice(start,end)+'\nrender',{rows,list,search,state:{value:'all'},pageLoaded:true,button(){},el(parent,tag,text){const child={tag,text,children:[]};parent.children.push(child);return child;}});
 for(search.value of ['lucja proba','Próba Łucja','Ewa Próba','Próba Ewa']){
  render();assert.equal(list.children[0].children[0].text,'Ewa Próba');
 }
 for(search.value of ['phone','polski']){
  render();assert.equal(list.children[0].tag,'p');
 }
});
