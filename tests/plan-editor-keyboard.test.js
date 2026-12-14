const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const source=fs.readFileSync(path.join(__dirname,'../js/plans.js'),'utf8');
test('moving an exercise keeps keyboard focus on that same row',async()=>{
 const nodes=new Map();
 let active;
 function element(tag='') {
  return {tag,children:[],textContent:'',disabled:false,attrs:{},
   append(x){this.children.push(x);},replaceChildren(){this.children=[];},
   setAttribute(k,v){this.attrs[k]=v;},
   addEventListener(type,cb){this[type]=cb;},
   focus(){active=this;},
  };
 }
 const get=id=>{if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);};
 get('physio-app').dataset={plansApi:'/fake-plans',api:'/fake-exercises'};
 get('physio-plan-form').elements={id:element(),title:element(),description:element()};
 const groups=['A','B','C'].map(title=>({title,section:'Rozgrzewka',notes:'',sets:0,repetitions:0,durationSeconds:0,restSeconds:0}));
 const plan={id:'synthetic',title:'Konspekt próbny',description:'',revision:1,items:groups};
 const document={getElementById:get,createElement:tag=>element(tag)};
 vm.runInNewContext(source,{document,window:{},OC:{requestToken:'offline-fixture'},
   fetch:async url=>({ok:true,json:async()=>url==='/fake-plans'?[plan]:[]})});
 await new Promise(resolve=>setImmediate(resolve));
 const rendered=get('physio-plan-list').children[0];
 await rendered.children.find(x=>x.className==='physio-plan-controls').children.find(x=>x.textContent==='Edytuj').click();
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
});
