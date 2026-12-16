/* Local browser speech adapter; explicit user activation required. */
(function(root){
'use strict';
function create(synth,Utterance){
 return Object.freeze({
  available:()=>!!synth&&typeof Utterance==='function',
  stop(){try{if(synth)synth.cancel();return true;}catch{return false;}},
  speak(text,lang='pl-PL'){
   if(!synth||typeof Utterance!=='function'||typeof text!=='string'||!text.trim()||text.length>2000)return false;
   try{synth.cancel();const u=new Utterance(text);u.lang=lang;synth.speak(u);return true;}catch{return false;}
  }
 });
}
const api=Object.freeze({create});
if(typeof module==='object'&&module.exports)module.exports=api;
else root.PhysioPublicSpeech=api;
})(globalThis);
