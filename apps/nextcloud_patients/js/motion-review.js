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
 function cycles(times){
  if(times.some((t,i)=>!Number.isFinite(t)||t<0||(i>0&&t<=times[i-1])))return [];
  const rows=[];
  for(let i=0;i+2<times.length;i+=2){
   const start=times[i],off=times[i+1],end=times[i+2];
   const duration=end-start,support=off-start,swing=end-off;
   rows.push({start,off,end,duration,support,swing,share:100*support/duration});
  }
  return rows;
 }
 function summarize(times){
  const rows=cycles(times);
  if(!rows.length)return null;
  const mean=key=>rows.reduce((sum,row)=>sum+row[key],0)/rows.length;
  return {count:rows.length,duration:mean('duration'),support:mean('support'),
   swing:mean('swing'),share:mean('share')};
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
  function draw(){
   if(!frame)return;
   const ctx=canvas.getContext('2d');
   ctx.drawImage(frame,0,0);
   const size=Math.max(12,canvas.width/40);
   ctx.font='bold '+size+'px sans-serif';ctx.lineWidth=size/6;
   ctx.strokeStyle='#ffae00';ctx.fillStyle='#ffae00';ctx.beginPath();
   points.forEach(({x,y},i)=>{
    x*=ratio;y*=ratio;
    ctx.lineTo(x,y);ctx.fillRect(x-3,y-3,6,6);
    ctx.fillText('ABC'[i],x+4,y);
   });
   ctx.stroke();
   sample=metrics(points,scale);
   status.textContent=(time==null?'Zdjęcie':'Klatka '+fmt(time)+' s')+
    (sample?' · AB '+fmt(sample.length)+' '+sample.unit+' · nachylenie AB '+fmt(sample.slope)+'°'+
     (sample.angle==null?'':' · ABC '+fmt(sample.angle)+'°'):' · Wskaż dwa lub trzy różne punkty.');
   change();
  }
  canvas.onclick=e=>{
   if(!frame||points.length===3)return;
   const r=canvas.getBoundingClientRect();
   const x=(e.clientX-r.left)*canvas.width/r.width/ratio,y=(e.clientY-r.top)*canvas.height/r.height/ratio;
   if(!Number.isFinite(x+y)||points.some(p=>Math.hypot(p.x-x,p.y-y)<1))return;
   points.push({x,y});draw();
  };
  button(box,'Cofnij punkt',()=>{points.pop();draw();});
  button(box,'Usuń punkty',()=>{points=[];draw();});
  const reference=add(add(box,'label','Długość wzorca AB w mm '),'input');
  reference.type='number';reference.min='0';reference.step='any';
  const info=add(box,'p');
  button(box,'Kalibruj i usuń punkty wzorca',()=>{
   const ref=metrics(points,null),mm=reference.valueAsNumber;
   if(!ref||points.length!==2||!(mm>0)||!Number.isFinite(mm/ref.length)){
    info.textContent='Wskaż tylko końce wzorca i wpisz dodatnią długość.';return;
   }
   scale=mm/ref.length;points=[];draw();
   info.textContent='Kalibracja według wzorca '+fmt(mm)+' mm.';
  });
  button(box,'Wróć do pikseli',()=>{scale=null;info.textContent='';draw();});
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
   points=[];scale=null;sample=null;info.textContent='';change();
   canvas.getContext('2d').drawImage(frame,0,0);
   draw();
  }
  button(box,'Zatrzymaj i pobierz klatkę',capture);
  function clear(){
   info.textContent='';reference.value='';frame=null;canvas.width=canvas.height=0;canvas.hidden=true;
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
 const host=add(root,'div');
 const result=add(root,'output');
 function compare(){
  result.textContent='';
  const a=left.read(),b=right.read();
  if(!a||!b)return;
  const lines=['Drugie ujęcie minus pierwsze'];
  if(a.unit==='mm'&&b.unit==='mm')lines.push('AB '+fmt(b.length-a.length)+' mm');
  else lines.push('Do porównania długości skalibruj oba ujęcia.');
  lines.push('nachylenie '+fmt(((b.slope-a.slope+540)%360)-180)+'°');
  if(a.angle!=null&&b.angle!=null)lines.push('kąt ABC '+fmt(b.angle-a.angle)+'°');
  result.textContent=lines.join(' · ');
 }
 let left=pane(host,'Pierwsze ujęcie',compare),right=pane(host,'Drugie ujęcie',compare);
 globalThis.PatientMotionReview={reset(){
  left.clear();right.clear();host.replaceChildren();root.open=false;
  left=pane(host,'Pierwsze ujęcie',compare);right=pane(host,'Drugie ujęcie',compare);
 }};
})();
