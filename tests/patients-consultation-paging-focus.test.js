/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const src=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/consultations.js'),'utf8');

function fixture(){
 const requests=[],body={};
 const document={activeElement:body,createElement:()=>node()};
 function node(){
  return {
   children:[],value:'',
   append(child){this.children.push(child);},
   contains(child){return child===this||this.children.some(item=>item.contains(child));},
   replaceChildren(){
    if(this.children.some(item=>item.contains(document.activeElement)))document.activeElement=body;
    this.children=[];
   },
   set textContent(text){this.replaceChildren();this.value=text;},
   get textContent(){return this.value;},
   focus(){document.activeElement=this;},
   addEventListener(){},
   click(){return this.onclick({currentTarget:this});},
  };
 }
 const refresh=node(),box=node(),content=node(),outside=node();
 const inbox={querySelector:s=>({button:refresh,'[data-list]':box,'[data-content]':content})[s],
               addEventListener(){}};
 document.getElementById=id=>({'consult-inbox':inbox,'patient-app':{dataset:{api:'/fixture'}}})[id]??null;
 vm.runInNewContext(src,{document,window:{addEventListener(){}},OC:{requestToken:'fixture'},
  fetch:(url,opts)=>{
   assert.equal(opts.method,'GET');
   return new Promise(resolve=>requests.push({url,resolve}));
  },clearTimeout(){},setTimeout(){assert.fail('unexpected timer');}});
 const success=(request,hasMore)=>request.resolve({ok:true,json:async()=>({items:[],hasMore})});
 return {document,refresh,requests,box,outside,success};
}
async function load(f,offset,control,hasMore){
 const pending=control.click();
 const request=f.requests.at(-1);
 assert.equal(request.url,'/fixture/consultations/incoming?offset='+offset);
 f.success(request,hasMore);
 await pending;
}
const button=(f,title)=>f.box.children.find(node=>node.textContent===title);

test('focused Next immediately uses a stable target; failed read leaves retry reachable',async()=>{
 const f=fixture();
 await load(f,0,f.refresh,true);
 const next=button(f,'Następne');
 next.focus();
 const pending=next.click();
 assert.equal(f.box.textContent,'Wczytywanie…');
 assert.equal(f.document.activeElement,f.refresh);
 const request=f.requests.at(-1);
 assert.match(request.url,/offset=25$/);
 request.resolve({ok:false});
 await pending;
 assert.equal(f.document.activeElement,f.refresh);
 assert.equal(f.box.textContent,'Nie udało się pobrać konsultacji.');
});
test('focused Previous uses the stable target; later success does not grab moved focus',async()=>{
 const f=fixture();
 await load(f,0,f.refresh,true);
 const next=button(f,'Następne');
 f.outside.focus();
 await load(f,25,next,false);
 assert.equal(f.document.activeElement,f.outside);
 const prev=button(f,'Poprzednie');
 prev.focus();
 const pending=prev.click();
 assert.equal(f.document.activeElement,f.refresh);
 f.outside.focus();
 const request=f.requests.at(-1);
 assert.match(request.url,/offset=0$/);
 f.success(request,false);
 await pending;
 assert.equal(f.document.activeElement,f.outside);
});
