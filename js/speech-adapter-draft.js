/* Optional browser speech adapter. No remote voice is selected. */
(function(root){
 'use strict';
 function create(synth,Utterance){
  let current=null;
  function cancel(){if(current){current=null;try{synth.cancel();}catch(e){/* optional speech must not interrupt playback */}}}
  function speak(text,locale='pl-PL',rate=1){
   if(typeof locale!=='string'||!locale.trim())return false;
   if(typeof text!=='string'||!text.trim()||text.length>2000||!Number.isFinite(rate)||rate<0.5||rate>2)return false;
   if(!synth||typeof Utterance!=='function')return false;
   cancel();
   try{
   const voice=synth.getVoices().find(v=>v&&v.localService===true&&typeof v.lang==='string'&&v.lang.toLowerCase()===locale.toLowerCase());
   if(!voice)return false;
   const utterance=new Utterance(text);utterance.voice=voice;utterance.lang=locale;utterance.rate=rate;
   current=utterance;
   utterance.onend=utterance.onerror=()=>{if(current===utterance)current=null;};
   synth.speak(utterance);return true;}catch(e){current=null;return false;}
  }
  return {speak,cancel};
 }
 const api={create};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PhysioSpeechAdapterDraft=api;
})(typeof globalThis!=='undefined'?globalThis:this);
