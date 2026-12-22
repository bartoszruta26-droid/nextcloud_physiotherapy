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
 if(typeof module!=='undefined'&&module.exports&&typeof document==='undefined'){
  module.exports={cycles,bilateralPhases,bilateralSummary};
  return;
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
 function difference(parent,title,a,b){
  if(!a||!b)return;
  add(parent,'h5',title+' · liczba cykli '+b.count+' i '+a.count);
  const fields=[['duration','Cykl','s'],['support','Podpór','s'],['swing','Przenoszenie','s'],['share','Udział podporu','p.p.']];
  add(parent,'p',fields.map(([key,label,unit])=>label+' '+fmt(b[key]-a[key])+' '+unit).join(' · '));
 }
 const phaseNames={both:'Obie stopy',left:'Tylko lewa',right:'Tylko prawa',neither:'Bez kontaktu'};
 function phaseText(data){
  const windowText='Wspólny odcinek pełnych cykli '+data.start.toFixed(3)+'–'+data.end.toFixed(3)+' s';
  return [windowText,...Object.entries(phaseNames).map(([key,title])=>
   title+' '+data.seconds[key].toFixed(3)+' s ('+fmt(data.share[key])+'%)')].join(' · ');
 }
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
  const gait=add(box,'details');
  gait.hidden=true;
  add(gait,'summary','Ręczna analiza chodu');
  add(gait,'p','Zaznacz kolejno kontakt stopy z podłożem, oderwanie i następny kontakt tej samej stopy. Ostatni kontakt rozpoczyna kolejny cykl.');
  const rate=add(add(gait,'label','Tempo odtwarzania '),'select');
  for(const speed of [1,0.5,0.25])add(rate,'option',fmt(speed)+'×').value=String(speed);
  rate.onchange=()=>{if(media)media.playbackRate=Number(rate.value);};
  for(const step of [-0.1,0.1]){
   button(gait,step<0?'Wstecz 0,1 s':'Dalej 0,1 s',()=>{
    if(!media||!Number.isFinite(media.duration))return;
    media.pause();
    media.currentTime=Math.max(0,Math.min(media.duration,media.currentTime+step));
   });
  }
  add(gait,'p','Znaczniki dotyczą czasu odtwarzacza. Dokładność zależy od nagrania i przeglądarki. Zmiana pliku usuwa oznaczenia.');
  const tracks=['Lewa','Prawa'].map(side=>{
   const times=[];
   const section=add(gait,'fieldset');
   add(section,'legend',side+' stopa');
   const feedback=add(section,'output');
   const mark=button(section,'Zaznacz kontakt',()=>{
    if(!media||media.seeking||media.readyState<2){feedback.textContent='Poczekaj na klatkę filmu.';return;}
    media.pause();
    const t=media.currentTime;
    if(!Number.isFinite(t)||t<0||(times.length&&t<=times[times.length-1])){
     feedback.textContent='Wybierz późniejszą chwilę filmu.';return;
    }
    times.push(t);render();change();
   });
   button(section,'Cofnij zdarzenie',()=>{times.pop();render();change();});
   const list=add(section,'ol');
   const report=add(section,'div');
   function render(){
    list.replaceChildren();
    times.forEach((t,i)=>{
     button(add(list,'li'),(i%2?'Oderwanie':'Kontakt')+' · '+t.toFixed(3)+' s',()=>{
      if(media){media.pause();media.currentTime=t;}
     });
    });
    report.replaceChildren();
    const rows=cycles(times);
    if(rows.length){
     const table=add(report,'table');
     add(table,'caption','Pełne cykle · '+side+' stopa');
     const header=add(table,'tr');
     for(const label of ['Cykl','Czas (s)','Podpór (s)','Przenoszenie (s)','Podpór (%)'])add(header,'th',label).scope='col';
     function row(label,data){
      const tr=add(table,'tr');
      add(tr,'th',label).scope='row';
      for(const key of ['duration','support','swing','share'])add(tr,'td',fmt(data[key]));
     }
     rows.forEach((data,i)=>row(String(i+1),data));
     row('Średnia',summarize(times));
    }
    mark.textContent=times.length%2?'Zaznacz oderwanie':'Zaznacz kontakt';
    feedback.textContent='Zdarzenia: '+times.length;
   }
   return {reset(){times.length=0;render();},summary:()=>summarize(times),rows:()=>cycles(times),events:()=>times.length};
  });
  function clear(){
   rate.value="1";gait.hidden=true;tracks.forEach(track=>track.reset());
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
   if(video){gait.hidden=false;item.controls=true;item.playsInline=true;}
   if(!video)item.onload=()=>{if(item===media)capture();};
   item.onerror=()=>{if(media===item){clear();status.textContent='Błąd odczytu.';}};
   item.src=url=URL.createObjectURL(file);
  };
  button(box,'Usuń materiał',()=>{clear();input.value='';});
  const bilateral=add(gait,'div');
  function refreshPhases(){
   bilateral.replaceChildren();
   if(!tracks.some(track=>track.events()))return;
   const segments=phases(),data=bilateralSummary(segments);
   if(!data){
    add(bilateral,'p','Oznacz pełne cykle obu stóp we wspólnym zakresie czasu.');
    return;
   }
   add(bilateral,'p',phaseText(data));
   const review=add(bilateral,'details');
   add(review,'summary','Sprawdź odcinki nagrania · '+segments.length);
   const list=add(review,'ol');
   for(const {start,end,phase} of segments){
    button(add(list,'li'),phaseNames[phase]+' · '+start.toFixed(3)+'–'+end.toFixed(3)+' s',()=>{
     if(!media||!Number.isFinite(media.duration))return;
     media.pause();
     media.currentTime=Math.min(media.duration,(start+end)/2);
    });
   }
  }
  function phases(){
   return bilateralPhases(tracks[0].rows(),tracks[1].rows());
  }
  function report(){
   const lines=[];
   if(sample){
    const source=time==null?'Zdjęcie':'Klatka '+time.toFixed(3)+' s';
    lines.push(source+' · AB '+fmt(sample.length)+' '+sample.unit+
     ' · nachylenie AB '+fmt(sample.slope)+'°'+(sample.angle==null?'':' · kąt ABC '+fmt(sample.angle)+'°'));
    if(scale)lines.push('Kalibracja ręczna · '+scale.toPrecision(5)+' mm/px');
   }
   tracks.forEach((track,i)=>{
    const data=track.summary();
    if(!data)return;
    const side=i?'Prawa':'Lewa';
    lines.push(side+' stopa · pełne cykle '+data.count+
     ' · średni cykl '+fmt(data.duration)+' s · podpór '+fmt(data.support)+
     ' s ('+fmt(data.share)+'%) · przenoszenie '+fmt(data.swing)+' s'+
     (track.events()%2===0?' · pominięto niedokończony cykl':''));
   });
   const shared=bilateralSummary(phases());
   if(shared)lines.push(phaseText(shared));
   return lines;
  }
  return {clear,read:()=>sample,tracks,report,phases,refreshPhases};
 }
 const host=add(root,'div');
 const result=add(root,'output');
 const differences=add(root,'div');
 function buildReport(){
  const parts=[];
  for(const [i,panel] of [left,right].entries()){
   const lines=panel.report();
   if(lines.length)parts.push('Ujęcie '+(i+1),...lines);
  }
  if(!parts.length)return '';
  if(result.textContent)parts.push(result.textContent);
  for(const line of differences.children)parts.push(line.textContent);
  return ['Analiza ruchu 2D · oznaczenia ręczne',...parts,
   'Pomiary z obrazu i czasu odtwarzacza. Bez walidacji klinicznej.'].join('\n');
 }
 const preview=add(root,'div');
 const message=add(root,'p');
 message.setAttribute('role','status');
 let snapshot='',send=null;
 const transfer=button(root,'Dodaj sprawdzony raport do szkicu',()=>{
  if(!send||!snapshot||snapshot!==buildReport()){
   invalidate();message.textContent='Przygotuj aktualny raport.';return;
  }
  message.textContent=send(snapshot);
 });
 transfer.hidden=true;transfer.disabled=true;
 function invalidate(){
  transfer.disabled=true;
  snapshot='';
  preview.replaceChildren();
  message.textContent='';
 }
 button(root,'Przygotuj raport do sprawdzenia',()=>{
  invalidate();
  snapshot=buildReport();
  if(!snapshot){message.textContent='Wykonaj pomiar lub oznacz pełny cykl chodu.';return;}
  transfer.disabled=false;
  for(const line of snapshot.split('\n'))add(preview,'p',line);
 });
 function compare(){
  invalidate();
  result.textContent='';
  differences.replaceChildren();
  for(const [index,panel] of [left,right].entries()){
   panel.refreshPhases();
   difference(differences,'Ujęcie '+(index+1)+' · prawa minus lewa',panel.tracks[0].summary(),panel.tracks[1].summary());
  }
  ['Lewa','Prawa'].forEach((side,i)=>{
   difference(differences,side+' stopa · drugie ujęcie minus pierwsze',
    left.tracks[i].summary(),right.tracks[i].summary());
  });
  const first=bilateralSummary(left.phases()),second=bilateralSummary(right.phases());
  if(first&&second){
   const delta=Object.entries(phaseNames).map(([key,title])=>
    title+' '+fmt(second.share[key]-first.share[key])+' p.p.');
   add(differences,'p','Udział czasu kontaktu · drugie ujęcie minus pierwsze · '+delta.join(' · '));
  }
  if(differences.childElementCount)add(differences,'p','Porównanie średnich z oznaczonych cykli. Udziały kontaktu obu stóp dotyczą tylko wspólnego odcinka w każdym nagraniu. Sprawdź zgodność warunków nagrań. Bez interpretacji klinicznej.');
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
 globalThis.PatientMotionReview={
 connect(handler){send=handler;transfer.hidden=false;invalidate();},
 reset(){
  send=null;transfer.hidden=true;invalidate();
  left.clear();right.clear();host.replaceChildren();root.open=false;
  left=pane(host,'Pierwsze ujęcie',compare);right=pane(host,'Drugie ujęcie',compare);
 }};

function bilateralPhases(leftRows,rightRows){
 const intervals=rows=>rows.flatMap(({start,off,end})=>[
  {start,end:off,contact:true},{start:off,end,contact:false}
 ]);
 const left=intervals(leftRows),right=intervals(rightRows),segments=[];
 let i=0,j=0;
 while(i<left.length&&j<right.length){
  const a=left[i],b=right[j];
  const start=Math.max(a.start,b.start),end=Math.min(a.end,b.end);
  if(end>start){
   const phase=a.contact?(b.contact?'both':'left'):(b.contact?'right':'neither');
   segments.push({start,end,phase});
  }
  if(a.end<=b.end)i++;
  if(b.end<=a.end)j++;
 }
 return segments;
}

function bilateralSummary(segments){
 if(!segments.length)return null;
 const seconds={both:0,left:0,right:0,neither:0};
 for(const segment of segments)seconds[segment.phase]+=segment.end-segment.start;
 const start=segments[0].start,end=segments[segments.length-1].end;
 const share={};
 for(const key of Object.keys(seconds))share[key]=100*seconds[key]/(end-start);
 return {start,end,seconds,share};
}
})();
