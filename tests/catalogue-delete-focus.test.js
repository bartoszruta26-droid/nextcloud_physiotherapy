/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const src=fs.readFileSync(path.join(__dirname,'../js/catalogue.js'),'utf8');
const button=src.slice(src.indexOf(' function button('),src.indexOf(' function render('));
const start=src.indexOf("    button(item,'Usuń'");
const deletion=src.slice(start,src.indexOf('    const recipient=',start));
assert.ok(button.includes('addEventListener')&&deletion.includes('DELETE'));

function fixture({focused=true, moves=false, confirmed=true, fails=false}={}) {
 const calls=[],messages=[],body={},other={},document={body,activeElement:body};
 const search={focus(){document.activeElement=this;}};
 let control;
 vm.runInNewContext(button+'\n'+deletion,{
  document,search,item:{},row:{id:'fixture'},confirm:()=>confirmed,
  add(){
   control={
    isConnected:true,
    focus(){document.activeElement=this;},
    get disabled(){return this.blocked;},
    addEventListener(_name,fn){this.click=fn;},
    set disabled(value){this.blocked=value;if(value&&document.activeElement===this) document.activeElement=body;}
   };
   return control;
  },
  async request(path,method){calls.push([path,method]);if(moves)document.activeElement=other;if(fails)throw Error("synthetic failure");},
  async refresh(){control.isConnected=false;calls.push(['refresh']);},
  notify(message){messages.push(message);if(!fails)assert.fail(message);},
 });
 document.activeElement=focused?control:other;
 return {control,document,search,other,calls,messages};
}

test('removing the focused exercise returns keyboard navigation to catalogue search',async()=>{
 const f=fixture();
 await f.control.click();
 assert.deepEqual(f.calls,[['/fixture','DELETE'],['refresh']]);
 assert.equal(f.document.activeElement,f.search);
});
test('completed deletion does not steal focus moved while waiting',async()=>{
 const f=fixture({moves:true});
 await f.control.click();
 assert.equal(f.document.activeElement,f.other);
});
test('completed deletion does not steal focus when its trigger was not focused',async()=>{
 const f=fixture({focused:false});
 await f.control.click();
 assert.equal(f.document.activeElement,f.other);
});
test('declining deletion never sends a write or starts a refresh',async()=>{
 const f=fixture({confirmed:false});
 await f.control.click();
 assert.deepEqual(f.calls,[]);
 assert.equal(f.control.isConnected,true);
});

for(const [focused,moves] of [[true,false],[true,true],[false,false]]){
 test(`deletion failure restores only lost trigger focus (focused=${focused}, moved=${moves})`,async()=>{
  const f=fixture({focused,moves,fails:true});
  await f.control.click();
  assert.deepEqual(f.calls,[['/fixture','DELETE']]);
  assert.deepEqual(f.messages,['synthetic failure']);
  assert.equal(f.control.disabled,false);
  assert.equal(f.control.isConnected,true);
  assert.equal(f.document.activeElement,focused&&!moves?f.control:f.other);
 });
}
