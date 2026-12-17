/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 function number(value,max){if(!Number.isInteger(value)||value<0||value>max)throw Error('Nieprawidłowy parametr konspektu');return value;}
 function queue(plan){
  if(!plan||!Array.isArray(plan.items)||plan.items.length<1||plan.items.length>100)throw Error('Nieprawidłowy konspekt');
  const result=[];
  for(const [itemIndex,item] of plan.items.entries()){
   if(!item||typeof item.title!=='string'||!item.title.trim())throw Error('Brak nazwy ćwiczenia');
   const sets=number(item.sets===undefined?0:item.sets,100)||1,reps=number(item.repetitions===undefined?0:item.repetitions,1000),seconds=number(item.durationSeconds===undefined?0:item.durationSeconds,86400),rest=number(item.restSeconds===undefined?0:item.restSeconds,3600);
   const text=value=>typeof value==='string'?value:'';
   const detail={title:item.title,section:text(item.section),instructions:text(item.instructions),precautions:text(item.precautions),equipment:text(item.equipment),notes:text(item.notes),repetitions:reps,sets};
   for(let s=1;s<=sets;s++){
    result.push({...detail,kind:'exercise',set:s,seconds});
    if(rest&&(s<sets||itemIndex<plan.items.length-1))result.push({kind:'rest',title:'Odpoczynek',seconds:rest,set:s,sets});
   }
  }
  return result;
 }
 function spokenInstruction(step){
  if(!step||step.kind!=='exercise')return '';
  const instructions=typeof step.instructions==='string'?step.instructions.trim():'';
  const precautions=typeof step.precautions==='string'?step.precautions.trim():'';
  return [instructions,precautions?'Środki ostrożności: '+precautions:''].filter(Boolean).join('\n');
 }
 class Player{
  constructor(steps,now){if(!Array.isArray(steps)||!steps.length||steps.length>19999||typeof now!=='function')throw Error('Brak kroków');Object.defineProperty(this,'steps',{value:Object.freeze(Array.from(steps,step=>{if(!step||!Number.isInteger(step.seconds)||step.seconds<0||step.seconds>86400)throw Error('Nieprawidłowy czas kroku');return Object.freeze({...step});})),enumerable:true});const timedSuffix=new Array(this.steps.length+1).fill(0),manualSuffix=new Array(this.steps.length+1).fill(0);for(let i=this.steps.length-1;i>=0;i--){timedSuffix[i]=timedSuffix[i+1]+this.steps[i].seconds*1000;manualSuffix[i]=manualSuffix[i+1]+Number(this.steps[i].seconds===0);}Object.defineProperties(this,{timedSuffix:{value:Object.freeze(timedSuffix)},manualSuffix:{value:Object.freeze(manualSuffix)}});const starts=[];
   this.steps.forEach((s,i)=>{if(s.kind==='exercise'&&s.set===1)starts.push(i);});
   Object.defineProperty(this,'exerciseStarts',{value:Object.freeze(starts)});
   this.now=now;this.reset();}
  exerciseIndex(){
   if(!this.current())return -1;
   for(let i=this.exerciseStarts.length-1;i>=0;i--)if(this.exerciseStarts[i]<=this.index)return i;
   return -1;
  }
  selectExercise(n){
   return Number.isInteger(n)&&n>=0&&n<this.exerciseStarts.length&&this.seek(this.exerciseStarts[n]);
  }
  reset(){this.index=0;this.remaining=this.steps[0].seconds*1000;this.deadline=null;this.state='ready';}
  current(){return this.steps[this.index]??null;}
  upcoming(){return this.steps[this.index+1]??null;}
  tick(){if(this.state==='running'){const now=this.now();if(!Number.isFinite(now))return this.remaining;this.remaining=Math.min(this.remaining,Math.max(0,this.deadline-now));if(this.remaining===0){this.deadline=null;this.state='elapsed';}}return this.remaining;}
  start(){if(!['ready','paused'].includes(this.state))return;if(this.remaining===0){this.state='manual';return;}const now=this.now(),deadline=now+this.remaining;if(!Number.isFinite(now)||!Number.isFinite(deadline)||deadline<=now)return;this.deadline=deadline;this.state='running';}
  pause(){this.tick();if(this.state==='running'){this.deadline=null;this.state='paused';}}
  seek(index){if(!Number.isInteger(index)||index<0||index>=this.steps.length)return false;this.index=index;this.deadline=null;this.remaining=this.current().seconds*1000;this.state='ready';return true;}
  previous(){return this.index>0?this.seek(this.index-1):false;}
  restart(){return this.seek(this.index);}
  progress(){this.tick();const s=this.current();let remainingTimedMs=s?this.remaining:0,manualRemaining=s&&s.seconds===0?1:0;const tail=Math.min(this.index+1,this.steps.length);remainingTimedMs+=this.timedSuffix[tail];manualRemaining+=this.manualSuffix[tail];return {completed:Math.min(this.index,this.steps.length),total:this.steps.length,remainingTimedMs,manualRemaining};}
  next(){if(this.state==='finished')return;if(!this.seek(this.index+1)){this.index=this.steps.length;this.deadline=null;this.remaining=0;this.state='finished';}}
 }
 const api={queue,Player,spokenInstruction};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioPlanPlayer=api;
})(globalThis);
