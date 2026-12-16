const test=require('node:test');
const assert=require('node:assert/strict');
const {create}=require('../js/speech-adapter-draft.js');
class Utterance{constructor(text){this.text=text;}}
test('only explicit local voice is used',()=>{
 let spoken=[],cancelled=0;
 const synth={getVoices:()=>[{lang:'pl-PL',localService:false},{lang:'pl-PL',localService:true}],speak:u=>spoken.push(u),cancel:()=>cancelled++};
 const adapter=create(synth,Utterance);
 assert.equal(adapter.speak('Start'),true);
 assert.equal(spoken[0].voice.localService,true);
 assert.equal(adapter.speak('Stop'),true);
 assert.equal(cancelled,1);
 adapter.cancel();assert.equal(cancelled,2);
});
test('unavailable local voice falls back without speaking',()=>{
 const adapter=create({getVoices:()=>[{lang:'pl-PL',localService:false}],speak:()=>assert.fail()},Utterance);
 assert.equal(adapter.speak('Start'),false);
 assert.equal(create(null,null).speak('Start'),false);
});

test('speech failures remain optional',()=>{
 const voice={lang:'pl-PL',localService:true};
 const fail=()=>{throw Error('unavailable');};
 assert.equal(create({getVoices:fail},Utterance).speak('Start'),false);
 assert.equal(create({getVoices:()=>[voice]},class{constructor(){fail();}}).speak('Start'),false);
 const adapter=create({getVoices:()=>[null,{},voice],speak:()=>{},cancel:fail},Utterance);
 assert.equal(adapter.speak('Start',null),false);
 assert.equal(adapter.speak('Start'),true);
 assert.doesNotThrow(()=>adapter.cancel());
 assert.equal(adapter.speak('Start'),true);
 assert.equal(create({getVoices:()=>[voice],speak:fail},Utterance).speak('Start'),false);
});
