/* SPDX-License-Identifier: MIT */
(() => {
 const root=document.getElementById('physio-session-timer');if(!root)return;
 const input=root.querySelector('input'),out=root.querySelector('output');let interval=null,end=0,remaining=0;
 const stop=()=>{clearInterval(interval);interval=null;};
 const show=()=>{out.textContent=Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0');};
 const tick=()=>{remaining=Math.max(0,Math.ceil((end-performance.now())/1000));show();if(!remaining)stop();};
 root.querySelector('[data-start]').addEventListener('click',()=>{if(interval)return;const seconds=Number(input.value);if(!Number.isInteger(seconds)||seconds<1||seconds>86400)return;remaining=remaining||seconds;end=performance.now()+remaining*1000;tick();interval=setInterval(tick,200);});
 root.querySelector('[data-pause]').addEventListener('click',()=>{if(interval)tick();stop();});
 root.querySelector('[data-reset]').addEventListener('click',()=>{stop();remaining=0;show();});
 show();
})();