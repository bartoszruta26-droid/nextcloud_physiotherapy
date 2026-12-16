const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const source=fs.readFileSync(path.join(__dirname,'../js/plans.js'),'utf8');
test('moving or removing exercises leaves keyboard focus in the editor',async()=>{
 const nodes=new Map();
 let active,searchLabel,searchCount,allowExport=false;
 const downloads=[],blobs=[],revoked=[],timeouts=[],requests=[];
 function element(tag='') {
  return {tag,children:[],textContent:'',value:'',disabled:false,hidden:false,attrs:{},dataset:{},
   before(label,count){searchLabel=label;searchCount=count;},
   append(x){this.children.push(x);},replaceChildren(){this.children=[];},
   setAttribute(k,v){this.attrs[k]=v;},
   addEventListener(type,cb){this[type]=cb;},
   focus(){active=this;},
   clickAnchor(){downloads.push({href:this.href,name:this.download});},
  };
 }
 const get=id=>{if(!nodes.has(id))nodes.set(id,Object.assign(element(),{id}));return nodes.get(id);};
 get('physio-app').dataset={plansApi:'/fake-plans',api:'/fake-exercises'};
 const submitControl=element('button');get('physio-plan-form').querySelector=()=>submitControl;
 get('physio-plan-form').elements={id:element(),title:element(),description:element()};
 const groups=['A','B','C'].map(title=>({title,section:'Rozgrzewka',notes:'',sets:0,repetitions:0,durationSeconds:0,restSeconds:0}));
 const plan={id:'synthetic',title:'Konspekt próbny',description:'',revision:1,items:groups};
 const document={getElementById:get,createElement:tag=>{const e=element(tag);if(tag==='a')e.click=()=>e.clickAnchor();return e;}};
 vm.runInNewContext(source,{document,window:{PhysioSectionTemplates:require('../js/plan-section-templates.js'),addEventListener(){}},confirm:()=>allowExport,PhysioPlanText:require('../js/plan-text.js'),Blob,
   URL:{createObjectURL(blob){blobs.push(blob);return 'blob:fixture';},revokeObjectURL(url){revoked.push(url);}},setTimeout(fn){timeouts.push(fn);},OC:{requestToken:'offline-fixture'},
   fetch:async (url,req)=>{requests.push(req.method);return {ok:true,json:async()=>url==='/fake-plans'?[plan]:[]};}});
 await new Promise(resolve=>setImmediate(resolve));
 const rendered=get('physio-plan-list').children[0];
 const search=searchLabel.children[0];assert.equal(search.attrs['aria-controls'],'physio-plan-list');
 assert.equal(searchCount.textContent,'Konspekty: 1 / 1');
 for(const term of ['  KONSPEKT  ','B','Ｋｏｎｓｐｅｋｔ']){search.value=term;search.input();assert.equal(rendered.hidden,false);}
 search.value='nieobecny';search.input();assert.equal(rendered.hidden,true);assert.equal(searchCount.textContent,'Konspekty: 0 / 1');
 search.value='';search.input();assert.equal(rendered.hidden,false);
 const controls=rendered.children.find(x=>x.className==='physio-plan-controls');
 const txt=controls.children.find(x=>x.textContent==='TXT');assert.ok(txt);
 await txt.click();assert.equal(downloads.length,0);assert.equal(blobs.length,0);
 allowExport=true;await txt.click();assert.deepEqual(downloads,[{href:'blob:fixture',name:'konspekt.txt'}]);
 assert.equal(blobs[0].type,'text/plain;charset=utf-8');assert.match(await blobs[0].text(),/1\. A/);assert.equal(timeouts.length,1);timeouts[0]();assert.deepEqual(revoked,['blob:fixture']);
 await controls.children.find(x=>x.textContent==='Edytuj').click();
 const list=get('physio-plan-items');
 const actions=row=>row.children.filter(x=>x.tag==='button');
 const [up,down]=actions(list.children[1]);
 up.focus();
 await up.click();
 assert.deepEqual(list.children.map(x=>x.children[0].textContent),['B','A','C']);
 assert.equal(actions(list.children[0])[0].disabled,true);
 assert.equal(active,actions(list.children[0])[1]);
 assert.match(active.attrs['aria-label'],/B/);
 await active.click();
 assert.deepEqual(list.children.map(x=>x.children[0].textContent),['A','B','C']);
 assert.equal(active,actions(list.children[1])[1]);

 const titleOf=row=>row.children[0].textContent;
 const sectionOf=row=>row.children.find(x=>x.tag==='label').children[0];
 async function removeAt(index){
  const button=actions(list.children[index]).find(x=>x.textContent==='Usuń z konspektu');
  button.focus();
  await button.click();
 }
 await removeAt(1);
 assert.deepEqual(list.children.map(titleOf),['A','C']);
 assert.equal(active,sectionOf(list.children[1]));
 await removeAt(1);
 assert.deepEqual(list.children.map(titleOf),['A']);
 assert.equal(active,sectionOf(list.children[0]));
 await removeAt(0);
 assert.equal(list.children.length,0);
 assert.equal(active,get('physio-plan-form').elements.title);
 assert.deepEqual(requests,['GET','GET']);
});

