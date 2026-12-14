/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 function number(value,max){if(!Number.isInteger(value)||value<0||value>max)throw Error('Nieprawidłowy parametr konspektu');return value;}
 function queue(plan){
  if(!plan||!Array.isArray(plan.items)||plan.items.length<1||plan.items.length>100)throw Error('Nieprawidłowy konspekt');
  const result=[];
  for(const item of plan.items){
   if(!item||typeof item.title!=='string'||!item.title.trim())throw Error('Brak nazwy ćwiczenia');
   const sets=number(item.sets??0,100)||1,reps=number(item.repetitions??0,1000),seconds=number(item.durationSeconds??0,86400),rest=number(item.restSeconds??0,3600);
   const detail={title:item.title,section:String(item.section??''),instructions:String(item.instructions??''),precautions:String(item.precautions??''),notes:String(item.notes??''),repetitions:reps,sets};
   for(let s=1;s<=sets;s++){
    result.push({...detail,kind:'exercise',set:s,seconds});
    if(rest&&(s<sets||item!==plan.items[plan.items.length-1]))result.push({kind:'rest',title:'Odpoczynek',seconds:rest,set:s,sets});
   }
  }
  return result;
 }
 class Player{
  constructor(steps,now){if(!Array.isArray(steps)||!steps.length||typeof now!=='function')throw Error('Brak kroków');this.steps=steps;this.now=now;this.reset();}
  reset(){this.index=0;this.remaining=this.steps[0].seconds*1000;this.deadline=null;this.state='ready';}
  current(){return this.steps[this.index]??null;}
  tick(){if(this.state==='running'){this.remaining=Math.max(0,this.deadline-this.now());if(this.remaining===0){this.deadline=null;this.state='elapsed';}}return this.remaining;}
  start(){if(!['ready','paused'].includes(this.state))return;if(this.remaining===0){this.state='manual';return;}this.deadline=this.now()+this.remaining;this.state='running';}
  pause(){this.tick();if(this.state==='running'){this.deadline=null;this.state='paused';}}
  next(){if(this.state==='finished')return;this.deadline=null;this.index++;if(this.index>=this.steps.length){this.remaining=0;this.state='finished';return;}this.remaining=this.current().seconds*1000;this.state='ready';}
 }
 const api={queue,Player};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioPlanPlayer=api;
})(globalThis);
