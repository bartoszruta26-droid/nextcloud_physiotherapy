/* SPDX-License-Identifier: MIT */
(() => {
 const root=document.getElementById('physio-session-timer');if(!root)return;
 const input=root.querySelector('input'),out=root.querySelector('output');let interval=null,end=0,remainingMs=0,paused=false,generation=0;
 const stop=()=>{generation++;if(interval!==null)clearInterval(interval);interval=null;};
 const show=()=>{const seconds=Math.ceil(remainingMs/1000);out.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');};
 const tick=()=>{remainingMs=Math.max(0,end-performance.now());show();if(!remainingMs){stop();paused=false;}};
 root.querySelector('[data-start]').addEventListener('click',()=>{
  if(interval!==null)return;
  if(!paused){const seconds=Number(input.value);if(!Number.isInteger(seconds)||seconds<1||seconds>86400)return;remainingMs=seconds*1000;}
  paused=false;end=performance.now()+remainingMs;tick();if(remainingMs>0){const token=++generation;interval=setInterval(()=>{if(token===generation)tick();},200);}
 });
 root.querySelector('[data-pause]').addEventListener('click',()=>{if(interval===null)return;tick();paused=remainingMs>0;stop();});
 root.querySelector('[data-reset]').addEventListener('click',()=>{stop();remainingMs=0;paused=false;show();});
 show();
})();
