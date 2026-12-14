/* SPDX-License-Identifier: MIT */
(() => {
 const root=document.getElementById('physio-session-timer');if(!root)return;
 const input=root.querySelector('input'),out=root.querySelector('output');let interval=null,end=0,remaining=0,paused=false;
 const stop=()=>{if(interval!==null)clearInterval(interval);interval=null;};
 const show=()=>{out.textContent=Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0');};
 const tick=()=>{remaining=Math.max(0,Math.ceil((end-performance.now())/1000));show();if(!remaining){stop();paused=false;}};
 root.querySelector('[data-start]').addEventListener('click',()=>{
  if(interval!==null)return;
  if(!paused){const seconds=Number(input.value);if(!Number.isInteger(seconds)||seconds<1||seconds>86400)return;remaining=seconds;}
  paused=false;end=performance.now()+remaining*1000;tick();if(remaining>0)interval=setInterval(tick,200);
 });
 root.querySelector('[data-pause]').addEventListener('click',()=>{if(interval===null)return;tick();paused=remaining>0;stop();});
 root.querySelector('[data-reset]').addEventListener('click',()=>{stop();remaining=0;paused=false;show();});
 show();
})();
