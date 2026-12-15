/* Connects the pure timer and optional speech adapter without DOM dependencies. */
(function(root){
'use strict';
function create(clock,speech,steps){
 if(!Array.isArray(steps)||steps.some(s=>!s||typeof s.label!=='string'))throw new TypeError('Invalid steps');
 let state=clock.create(steps.map(s=>s.duration));
 const labels=steps.map(s=>s.label);
 function announce(){if(speech)speech.speak(labels[state.index]);}
 return {
 snapshot:()=>({...state,steps:[...state.steps]}),
 start(){const old=state.phase;state=clock.start(state);if(old==='ready'&&state.phase==='running')announce();},
 pause(){const old=state.phase;state=clock.pause(state);if(old==='running'&&speech)speech.cancel();},
 tick(ms){const old=state.index,phase=state.phase;state=clock.tick(state,ms);if(state.phase==='finished'){if(phase!=='finished'&&speech)speech.cancel();}else if(old!==state.index)announce();}
 };
}
const api={create};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PhysioPlayerSessionDraft=api;
})(typeof globalThis!=='undefined'?globalThis:this);
