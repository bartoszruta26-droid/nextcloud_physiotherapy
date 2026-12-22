/* SPDX-License-Identifier: MIT */
(() => {
 const root=document.getElementById('physio-session-timer');if(!root)return;
 const input=root.querySelector('input'),out=root.querySelector('output');let interval=null,end=0,remainingMs=0,paused=false,generation=0;
 const stop=()=>{generation++;if(interval!==null)clearInterval(interval);interval=null;};
 const show=()=>{const seconds=Math.ceil(remainingMs/1000);const label=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');if(out.textContent!==label)out.textContent=label;};
 const tick=()=>{const now=performance.now();if(!Number.isFinite(now))return;remainingMs=Math.min(remainingMs,Math.max(0,end-now));show();if(!remainingMs){stop();paused=false;}};
 input.addEventListener?.('input',()=>input.setCustomValidity?.(''));
 root.querySelector('[data-start]').addEventListener('click',()=>{
  if(interval!==null)return;
  let duration=remainingMs;
  if(!paused){
   const seconds=Number(input.value);
   if(!Number.isInteger(seconds)||seconds<1||seconds>86400){
    input.setCustomValidity?.('Wpisz czas w pełnych sekundach od 1 do 86400.');
    input.reportValidity?.();
    return;
   }
   input.setCustomValidity?.('');
   duration=seconds*1000;
  }
  const now=performance.now(),deadline=now+duration;if(!Number.isFinite(now)||!Number.isFinite(deadline)||deadline<=now)return;remainingMs=duration;paused=false;end=deadline;tick();if(remainingMs>0){const token=++generation;interval=setInterval(()=>{if(token===generation)tick();},200);}
 });
 root.querySelector('[data-pause]').addEventListener('click',()=>{if(interval===null)return;tick();paused=remainingMs>0;stop();});
 root.querySelector('[data-reset]').addEventListener('click',()=>{stop();remainingMs=0;paused=false;show();});
 document.addEventListener?.('visibilitychange',()=>{if(interval!==null)tick();});
 // A restored page can be shown before its next scheduled tick.
 globalThis.addEventListener?.('pageshow',event=>{if(event.persisted&&interval!==null)tick();});
 show();
})();
