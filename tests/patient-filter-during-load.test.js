const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {test}=require('node:test');

test('a pending page applies the latest text and status filters on arrival', async ()=>{
 const src=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
 const start=src.indexOf(' function searchKey('),end=src.indexOf("\n search.addEventListener(",start);
 assert.ok(start>=0&&end>start);
 function node(){return {children:[],replaceChildren(){this.children=[];}};}
 const list=node(), search={value:'Alfa'},state={value:'active'},prev={},next={},status={};
 const existing={id:'old',givenName:'Alfa',familyName:'Próba',archived:false};
 const response=[
  {id:'fresh-alpha',givenName:'Alfa',familyName:'Próba',archived:false},
  {id:'fresh-beta-active',givenName:'Beta',familyName:'Próba',archived:false},
  {id:'fresh-beta-archived',givenName:'Beta',familyName:'Próba',archived:true}
 ];
 let resolve;
 const {load,render}=vm.runInNewContext(
  'let rows=[existing],offset=100,loadTicket=0,pageLoaded=true;'+
  src.slice(start,end)+'\n({load,render})', {
   list,search,state,prev,next,status,existing,button(){},
   el(parent,tag,text){const child={...node(),tag,text};parent.children.push(child);return child;},
   req(url){assert.equal(url,'?offset=100');return new Promise(r=>{resolve=r;});}
  });
 render();
 assert.equal(list.children[0].children[0].text,'Alfa Próba');
 const pending=load();
 search.value='beta';state.value='archived';
 render();
 assert.deepEqual(list.children,[]);
 resolve(response);await pending;
 assert.equal(list.children.length,1);
 assert.deepEqual(list.children[0].children.map(c=>c.text),['Beta Próba','Archiwalny']);
 assert.equal(status.textContent,'Załadowano rekordy na stronie: 3');
 assert.equal(prev.disabled,false);
 assert.equal(next.disabled,true);
});
