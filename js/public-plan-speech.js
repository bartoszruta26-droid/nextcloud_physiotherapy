/* Browser speech adapter; explicit activation and local voices only. */
(function(root){
'use strict';
function create(synth,Utterance){
 function voice(lang){
  if(!synth||typeof Utterance!=='function'||typeof synth.getVoices!=='function'||typeof lang!=='string'||!lang.trim())return null;
  try{
   const requested=lang.toLowerCase(),primary=requested.split('-')[0];
   const local=synth.getVoices().filter(v=>v&&v.localService===true&&typeof v.lang==='string');
   return local.find(v=>v.lang.toLowerCase()===requested)||local.find(v=>v.lang.toLowerCase().split('-')[0]===primary)||null;
  }catch{return null;}
 }
 return Object.freeze({
  available:(lang='pl-PL')=>voice(lang)!==null,
  stop(){try{if(synth)synth.cancel();return true;}catch{return false;}},
  speak(text,lang='pl-PL'){
   if(typeof text!=='string'||!text.trim()||text.length>2000)return false;
   const selected=voice(lang);if(!selected)return false;
   try{synth.cancel();const u=new Utterance(text);u.lang=selected.lang;u.voice=selected;synth.speak(u);return true;}catch{return false;}
  }
 });
}
const api=Object.freeze({create});
if(typeof module==='object'&&module.exports)module.exports=api;
else root.PhysioPublicSpeech=api;
})(globalThis);
