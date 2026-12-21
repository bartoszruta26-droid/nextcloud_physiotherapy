/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const src=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const open=src.indexOf(' async function openMedical('),openEnd=src.indexOf(' async function loadMedical(',open);
const closeHandler=src.indexOf(" document.getElementById('medical-close').addEventListener('click'");
assert.ok(open>=0&&openEnd>open&&closeHandler>=0);
const helperStart=src.indexOf(' function closeMedicalFromControl(');
const helper=helperStart>=0?src.slice(helperStart,closeHandler):'';
const wire=src.slice(closeHandler,src.indexOf('\n',closeHandler));
function fixture(){
 const moves=[];
 const document={activeElement:null,getElementById(){return closeButton;}};
 function node(id){
  return {id,isConnected:true,disabled:false,focus(){moves.push(id);document.activeElement=this;},
    addEventListener(_,fn){this.click=fn;}};
 }
 const opener=node('documentation'),closeButton=node('close'),search=node('search'),outside=node('outside');
 const medical={hidden:true,contains(value){return value===closeButton;}};
 const list={contains(value){return value===opener;}};
 const ctx=vm.createContext({document,medical,list,search,mt:{},mf:{},resetEntry(){},async loadMedical(){}});
 vm.runInContext('let medicalOpener=null,medicalPatient=null; function closeMedical(){medical.hidden=true;medicalOpener=null;}\n'
   +src.slice(open,openEnd)+helper+wire+'\n;globalThis.open=openMedical;',ctx);
 return {moves,document,opener,closeButton,search,outside,medical,open:ctx.open};
}
for(const mode of ['connected','removed','disabled']){
 test('explicit close restores keyboard focus: '+mode,async()=>{
  const h=fixture();h.document.activeElement=h.opener;
  await h.open({id:'synthetic'});
  h.opener.isConnected=mode!=='removed';
  h.opener.disabled=mode==='disabled';
  h.document.activeElement=h.closeButton;
  h.closeButton.click();
  assert.equal(h.medical.hidden,true);
  assert.deepEqual(h.moves,[mode==='connected'?'documentation':'search']);
 });
}
test('closing without focus inside the panel does not steal focus',async()=>{
 const h=fixture();h.document.activeElement=h.opener;
 await h.open({id:'synthetic'});
 h.document.activeElement=h.outside;
 h.closeButton.click();
 assert.equal(h.document.activeElement,h.outside);
 assert.deepEqual(h.moves,[]);
});
