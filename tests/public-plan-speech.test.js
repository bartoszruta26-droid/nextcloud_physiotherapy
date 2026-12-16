const test=require('node:test');
const assert=require('node:assert/strict');
const {create}=require('../js/public-plan-speech.js');
const local={localService:true,lang:'pl-PL'},remote={localService:false,lang:'pl-PL'};
const U=class{constructor(t){this.text=t;}};
function fixture(voices=[local]){
 const calls=[];
 return {calls,s:create({getVoices:()=>voices,cancel(){calls.push('cancel');},speak(u){calls.push(u);}},U)};
}
test('unavailable speech',()=>assert.equal(create(null,null).available(),false));
test('empty text rejected',()=>assert.equal(fixture().s.speak(' '),false));
test('long text rejected',()=>assert.equal(fixture().s.speak('a'.repeat(2001)),false));
test('select local voice and cancel previous',()=>{const {s,calls}=fixture([remote,local]);assert.equal(s.speak('Test'),true);assert.equal(calls[0],'cancel');assert.equal(calls[1].lang,'pl-PL');assert.equal(calls[1].voice,local);assert.equal(calls[1].text,'Test');});
test('remote voice never used',()=>{const {s,calls}=fixture([remote]);assert.equal(s.available(),false);assert.equal(s.speak('Test'),false);assert.deepEqual(calls,[]);});
test('missing matching language',()=>assert.equal(fixture([{localService:true,lang:'en-US'}]).s.speak('Test'),false));
test('matching primary language falls back locally',()=>assert.equal(fixture([{localService:true,lang:'pl'}]).s.speak('Test'),true));
test('speech failure handled',()=>assert.equal(create({getVoices:()=>[local],cancel(){throw Error();}},U).speak('Test'),false));
test('stop failure handled',()=>assert.equal(create({cancel(){throw Error();}},U).stop(),false));
test('voice discovery failure handled',()=>assert.equal(create({getVoices(){throw Error();}},U).available(),false));
