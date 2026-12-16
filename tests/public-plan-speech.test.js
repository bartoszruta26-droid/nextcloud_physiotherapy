const test=require('node:test');
const assert=require('node:assert/strict');
const {create}=require('../js/public-plan-speech.js');
test('unavailable speech',()=>assert.equal(create(null,null).available(),false));
test('empty text rejected',()=>assert.equal(create({},class{}).speak(' '),false));
test('long text rejected',()=>assert.equal(create({},class{}).speak('a'.repeat(2001)),false));
test('speech uses requested language and cancels previous',()=>{const calls=[];const s=create({cancel(){calls.push('cancel');},speak(u){calls.push(u);}},class{constructor(t){this.text=t;}});assert.equal(s.speak('Test'),true);assert.equal(calls[0],'cancel');assert.equal(calls[1].lang,'pl-PL');assert.equal(calls[1].text,'Test');});
test('speech failure handled',()=>assert.equal(create({cancel(){throw Error();}},class{}).speak('Test'),false));
test('stop failure handled',()=>assert.equal(create({cancel(){throw Error();}},class{}).stop(),false));
