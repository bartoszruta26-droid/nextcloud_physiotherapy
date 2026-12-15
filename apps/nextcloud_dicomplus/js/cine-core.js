/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 function nextFrame(index,count,loop){
  if(!Number.isSafeInteger(index)||!Number.isSafeInteger(count)||count<0||index<0||(count===0?index!==0:index>=count))throw Error('Invalid stack');
  if(count<2)return null;
  return index<count-1?index+1:loop?0:null;
 }
 function interval(fps){
  if(!Number.isInteger(fps)||fps<1||fps>10)throw Error('FPS must be 1–10');
  return 1000/fps;
 }
 class Cine {
  constructor({schedule,cancel,step,onState}){
   this.schedule=schedule;this.cancel=cancel;this.step=step;this.onState=onState;this.active=false;this.generation=0;this.timer=null;
  }
  start(fps){
   if(this.active)return false;
   this.delay=interval(fps);this.active=true;const token=++this.generation;
   try{this.onState(true);}catch(e){if(token===this.generation){try{this.stop();}catch{} }return false;}
   // A state callback may stop or replace playback synchronously.
   if(this.active&&token===this.generation)return this.enqueue(token);
   return true;
  }
  enqueue(token){
   try{this.timer=this.schedule(()=>this.run(token),this.delay);return true;}
   catch(e){if(token===this.generation)this.stop();return false;}
  }
  async run(token){
   if(!this.active||token!==this.generation)return;
   this.timer=null;
   let more=false;try{more=await this.step();}catch(e){more=false;}
   if(!this.active||token!==this.generation)return;
   if(more)this.enqueue(token);else this.stop();
  }
  stop(){
   this.generation++;
   if(this.timer!==null){const timer=this.timer;this.timer=null;try{this.cancel(timer);}catch(e){/* Generation already invalidates queued callbacks. */}}
   if(this.active){this.active=false;try{this.onState(false);}catch(e){/* Playback is already stopped; a UI notification cannot restart the timer. */}}
  }
 }
 const api={nextFrame,interval,Cine};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioDicomCine=api;
})(globalThis);
