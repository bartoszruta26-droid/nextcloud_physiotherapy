/* SPDX-License-Identifier: MIT */
(() => {
 'use strict';
 function metrics(points,scale){
  const [a,b,c]=points;
  if(!a||!b)return null;
  const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
  if(!length)return null;
  const result={length:length*(scale||1),unit:scale?'mm':'px',
   slope:Math.atan2(-dy,dx)*180/Math.PI};
  if(c){
   const x=c.x-b.x,y=c.y-b.y;
   if(!Math.hypot(x,y))return null;
   result.angle=Math.atan2(Math.abs(dx*y-dy*x),-dx*x-dy*y)*180/Math.PI;
  }
  return result;
 }
 const root=document.getElementById('motion-review');
 if(!root)return;
 function add(parent,tag,text=''){
  const node=document.createElement(tag);
  node.textContent=text;parent.append(node);return node;
 }
 function button(parent,title,action){
  const b=add(parent,'button',title);b.type='button';b.onclick=action;return b;
 }
 const fmt=x=>x.toLocaleString('pl-PL',{maximumFractionDigits:2});
 function pane(parent,name,change){
  const box=add(parent,'fieldset');
  add(box,'legend',name);
  const input=add(add(box,'label','Zdjęcie lub film '),'input');
  input.type='file';input.accept='image/jpeg,image/png,image/webp,video/mp4,video/webm';
  const player=add(box,'div'),status=add(box,'p');
  let media,url,scale,points=[],sample=null;
  const canvas=add(box,'canvas');
  canvas.style.maxWidth='100%';canvas.style.height='auto';canvas.hidden=true;
  let ratio=1,time=null,frame;
  function capture(){
   if(!media||media.seeking||media.readyState<2)return;
   const w=media.videoWidth||media.naturalWidth,h=media.videoHeight||media.naturalHeight;
   if(!w||!h)return;
   media.pause?.();
   ratio=Math.min(1,2048/Math.max(w,h));
   frame=document.createElement('canvas');
   frame.width=Math.max(1,Math.round(w*ratio));frame.height=Math.max(1,Math.round(h*ratio));
   frame.getContext('2d').drawImage(media,0,0,frame.width,frame.height);
   time=media.currentTime??null;
   canvas.width=frame.width;canvas.height=frame.height;canvas.hidden=false;
   points=[];scale=null;sample=null;change();
   canvas.getContext('2d').drawImage(frame,0,0);
   status.textContent='Klatka gotowa.';
  }
  button(box,'Zatrzymaj i pobierz klatkę',capture);
  function clear(){
   frame=null;canvas.width=canvas.height=0;canvas.hidden=true;
   media?.pause?.();media=null;player.replaceChildren();
   if(url)URL.revokeObjectURL(url);
   url=null;scale=null;points=[];sample=null;status.textContent='';change();
  }
  input.onchange=()=>{
   clear();
   const file=input.files[0];
   if(!file)return;
   if(!input.accept.split(',').includes(file.type)){status.textContent='Nieobsługiwany format.';return;}
   const video=file.type.startsWith('video/');
   const item=media=add(player,video?'video':'img');
   item.style.maxWidth='100%';
   if(video){item.controls=true;item.playsInline=true;}
   if(!video)item.onload=()=>{if(item===media)capture();};
   item.onerror=()=>{if(media===item){clear();status.textContent='Błąd odczytu.';}};
   item.src=url=URL.createObjectURL(file);
  };
  button(box,'Usuń materiał',()=>{clear();input.value='';});
  return {clear,read:()=>sample};
 }
})();
