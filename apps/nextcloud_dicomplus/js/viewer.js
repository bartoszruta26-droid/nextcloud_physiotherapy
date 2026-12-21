/* SPDX-License-Identifier: MIT */
(() => {
 'use strict';
 const root=document.getElementById('dicom-app');if(!root)return;
 const get=id=>document.getElementById('dicom-'+id),status=get('status'),input=get('files'),canvas=get('canvas'),meta=get('meta'),center=get('center'),width=get('width'),zoom=get('zoom'),viewport=get('viewport'),stage=get('stage');
 let files=[],allFiles=[],groups=[],indexTicket=0,index=0,image=null,invert=false,rotation=0,flipX=false,flipY=false,scale=1,request=0,drag=null;
 const setStatus=s=>status.textContent=s,negative=get('negative');
 function updateNegativeControl(available,pressed=false){negative.disabled=!available;negative.setAttribute('aria-pressed',String(pressed));}
 const slider=get('slice'),sliceLabel=get('slice-label'),windowChoice=get('window-choice');
 function windowOptions(){
  windowChoice.replaceChildren();
  if(!image){windowChoice.disabled=true;return;}
  function option(value,label){const node=document.createElement('option');node.value=value;node.textContent=label;windowChoice.append(node);}
  image.windows.forEach((w,i)=>option(String(i),'Okno DICOM '+(i+1)));
  option('auto','Zakres pikseli');option('manual','Ręczne');
  windowChoice.disabled=false;windowChoice.value=image.windows.length?'0':'auto';
 }
 let lastWheel=-Infinity;
 const cineStart=get('cine-start'),cineStop=get('cine-stop'),fps=get('cine-fps'),loop=get('cine-loop');
 function cineControls(){
  const focused=document.activeElement;
  cineStart.disabled=cine.active||!image||PhysioDicomCine.nextFrame(index,files.length,loop.checked)===null;
  cineStop.disabled=!cine.active;fps.disabled=cine.active;loop.disabled=cine.active;
  if(focused===cineStart&&cineStart.disabled){
   (cineStop.disabled?viewport:cineStop).focus();
  }else if(focused===cineStop&&cineStop.disabled){
   (cineStart.disabled?viewport:cineStart).focus();
  }
 }
 const cine=new PhysioDicomCine.Cine({
  schedule:(fn,delay)=>setTimeout(fn,delay),cancel:clearTimeout,
  step:async()=>{const n=PhysioDicomCine.nextFrame(index,files.length,loop.checked);if(n===null)return false;index=n;const loaded=await open();return loaded&&PhysioDicomCine.nextFrame(index,files.length,loop.checked)!==null;},
  onState:()=>cineControls()
 });
 function navigation(){
  const focused=document.activeElement;
  const prev=get('prev'),first=get('first'),next=get('next'),last=get('last');
  const ownedFocus=[slider,prev,first,next,last].includes(focused)&&!focused.disabled;
  const s=PhysioDicomStack.state(index,files.length);
  slider.max=String(s.max);slider.value=String(s.value||1);slider.disabled=files.length<2;
  sliceLabel.textContent=s.value+' / '+files.length;
  prev.disabled=first.disabled=!s.previous;
  next.disabled=last.disabled=!s.next;
  if(ownedFocus&&focused.disabled)viewport.focus({preventScroll:true});
  cineControls();
 }
 function layout(){
  if(!image)return;
  const d=PhysioDicomTransform.dimensions(image.cols,image.rows,rotation);
  stage.style.width=Math.max(viewport.clientWidth,Math.ceil(d.width*scale))+'px';
  stage.style.height=Math.max(viewport.clientHeight,Math.ceil(d.height*scale))+'px';
  canvas.style.transform=PhysioDicomTransform.css(rotation,scale,flipX,flipY);
  get('zoom-label').textContent=Math.round(scale*100)+'%';
  get('flip-x').setAttribute('aria-pressed',String(flipX));get('flip-y').setAttribute('aria-pressed',String(flipY));
 }
 function draw(){
  if(!image)return;
  try{
   const c=Number(center.value),w=Number(width.value);if(!center.value||!width.value||!Number.isFinite(c)||!Number.isFinite(w)||w<1)throw Error('Ustaw poprawne okno');
   const ctx=canvas.getContext('2d');const pixels=ctx.createImageData(image.cols,image.rows);
   for(let i=0;i<image.values.length;i++){
    const v=PhysioDicomPreview.gray(image.values[i],c,w,image.inverted!==invert),j=i*4;
    pixels.data[j]=pixels.data[j+1]=pixels.data[j+2]=v;pixels.data[j+3]=255;
   }
   ctx.putImageData(pixels,0,0);updateNegativeControl(true,invert);layout();return true;
  }catch(e){setStatus(e.message);return false;}
 }
 function setScale(value){scale=Math.max(0.01,Math.min(4,value));zoom.value=String(Math.max(0.1,scale));layout();}
 function fit(){if(image)setScale(PhysioDicomTransform.fit(image.cols,image.rows,rotation,Math.max(1,viewport.clientWidth-4),Math.max(1,viewport.clientHeight-4)));}
 function reset(){if(!image)return;windowChoice.value=image.windows.length?'0':'auto';center.value=image.center;width.value=image.width;invert=false;rotation=0;flipX=false;flipY=false;scale=1;zoom.value=1;if(!draw())return false;fit();viewport.scrollLeft=0;viewport.scrollTop=0;return true;}
 function clearImage(){
  if(drag){const {id}=drag;drag=null;if(viewport.hasPointerCapture(id))viewport.releasePointerCapture(id);}
  image=null;updateNegativeControl(false);windowOptions();canvas.width=1;canvas.height=1;meta.textContent='';center.value='';width.value='';canvas.style.transform='';stage.style.width='';stage.style.height='';}
 async function open(){
  const ticket=++request;clearImage();navigation();if(!files.length)return false;setStatus('Wczytywanie pliku '+(index+1)+' z '+files.length);
  try{
   if(typeof dicomParser==='undefined')throw Error('Brak lokalnego parsera; zbuduj pakiet aplikacji');
   const f=files[index];if(f.size>32*1024*1024)throw Error('Limit pojedynczego pliku: 32 MiB');
   const bytes=new Uint8Array(await f.arrayBuffer());if(ticket!==request)return false;
   if(bytes.length<132||String.fromCharCode(...bytes.slice(128,132))!=='DICM')throw Error('Wymagany plik DICOM Part 10');
   image=PhysioDicomPreview.decode(dicomParser.parseDicom(bytes));windowOptions();canvas.width=image.cols;canvas.height=image.rows;
   meta.textContent='Modalność: '+image.modality+' | '+image.cols+' × '+image.rows+' px | bez kalibracji przestrzennej';
   if(!reset())throw Error('Render failed');cineControls();setStatus('Plik '+(index+1)+' z '+files.length+' — podgląd techniczny');return true;
  }catch(e){if(ticket===request){clearImage();cineControls();setStatus('Plik '+(index+1)+': nie można wyświetlić obsługiwanego obrazu');}return false;}
 }
 function go(command){cine.stop();const n=PhysioDicomStack.target(index,files.length,command);if(n!==null){index=n;open();}}
 const selector=get('series');
 function selectGroup(){
  cine.stop();lastWheel=-Infinity;const g=groups[Number(selector.value)];files=g?g.items.map(i=>allFiles[i]):[];index=0;open();
  get('series-note').textContent=!g?'':g.sortMethod==='position'?'Porządek wg położenia warstw; odstępy '+(g.geometry.uniform?'zbliżone':'nieregularne')+', przesunięcie w płaszczyźnie '+(g.geometry.aligned?'małe':'wykryte')+'. Test techniczny — nie kwalifikuje do MPR.':g.sortMethod==='instance'?'Kolejność wg InstanceNumber — brak potwierdzenia geometrii.':'Kolejność wyboru plików — brak potwierdzenia geometrii.';
 }
 async function indexFiles(){
  cine.stop();const ticket=++indexTicket;request++;clearImage();files=[];index=0;navigation();groups=[];selector.replaceChildren();get('series-note').textContent='';get('index-summary').textContent='';selector.disabled=true;
  const chosen=Array.from(input.files);
  if(chosen.length>100||chosen.some(f=>f.size>32*1024*1024)||chosen.reduce((n,f)=>n+f.size,0)>256*1024*1024){allFiles=[];setStatus('Limit: 100 plików, 32 MiB na plik i 256 MiB łącznie');return;}
  if(typeof dicomParser==='undefined'){allFiles=[];setStatus('Brak lokalnego parsera DICOM');return;}
  allFiles=chosen;const entries=[];let rejected=0;
  for(let i=0;i<chosen.length;i++){
   try{
    const bytes=new Uint8Array(await chosen[i].arrayBuffer());if(ticket!==indexTicket)return;
    if(bytes.length<132||String.fromCharCode(...bytes.slice(128,132))!=='DICM')throw Error('Part 10 required');
    const ds=dicomParser.parseDicom(bytes,{untilTag:'x7fe00010'});
    entries.push(PhysioDicomSeries.entry(ds,i));
   }catch(e){if(ticket!==indexTicket)return;rejected++;}
   setStatus('Indeksowanie '+(i+1)+' z '+chosen.length);
  }
  if(ticket!==indexTicket)return;
  const result=PhysioDicomSeries.group(entries);groups=result.groups;
  groups.forEach((g,i)=>{const option=document.createElement('option');option.value=String(i);option.textContent='Badanie '+g.studyNumber+' / seria '+(i+1)+' ('+g.modality+', '+g.items.length+' plików)';selector.append(option);});
  get('index-summary').textContent='Serie: '+groups.length+'; odrzucone: '+rejected+'; duplikaty UID: '+result.duplicates;
  selector.disabled=!groups.length;if(groups.length)selectGroup();else setStatus('Brak plików z wymaganymi identyfikatorami DICOM');
 }
 selector.addEventListener('change',selectGroup);
 input.addEventListener('change',indexFiles);
 get('prev').addEventListener('click',()=>go('previous'));get('next').addEventListener('click',()=>go('next'));get('first').addEventListener('click',()=>go('first'));get('last').addEventListener('click',()=>go('last'));slider.addEventListener('change',()=>go(Number(slider.value)-1));
 get('clear').addEventListener('click',()=>{cine.stop();request++;indexTicket++;files=[];allFiles=[];groups=[];index=0;input.value='';selector.replaceChildren();selector.disabled=true;get('index-summary').textContent='';get('series-note').textContent='';clearImage();navigation();setStatus('Wyczyszczono');});
 cineStart.addEventListener('click',()=>{if(!cineStart.disabled)cine.start(Number(fps.value));});
 cineStop.addEventListener('click',()=>cine.stop());loop.addEventListener('change',cineControls);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cine.stop();});
 window.addEventListener('pagehide',()=>cine.stop());
 updateNegativeControl(false);
 negative.addEventListener('click',()=>{if(!image)return;cine.stop();invert=!invert;draw();});
 get('rotate').addEventListener('click',()=>{cine.stop();if(image){rotation=(rotation+90)%360;layout();}});
 get('flip-x').addEventListener('click',()=>{cine.stop();if(image){flipX=!flipX;layout();}});
 get('flip-y').addEventListener('click',()=>{cine.stop();if(image){flipY=!flipY;layout();}});
 get('fit').addEventListener('click',()=>{cine.stop();fit();});get('reset').addEventListener('click',()=>{cine.stop();reset();});
 windowChoice.addEventListener('change',()=>{
  cine.stop();if(!image||windowChoice.value==='manual')return;
  const w=windowChoice.value==='auto'?image.automatic:image.windows[Number(windowChoice.value)];
  if(w){center.value=w.center;width.value=w.width;draw();}
 });
 for(const field of [center,width])field.addEventListener('change',()=>{cine.stop();windowChoice.value='manual';draw();});
 zoom.addEventListener('input',()=>{cine.stop();if(image)setScale(Number(zoom.value));});
 viewport.addEventListener('keydown',e=>{
  if(e.target!==viewport||e.defaultPrevented)return;
  const command=PhysioDicomStack.keyboardCommand(e.key,e);
  if(command!==null){e.preventDefault();go(command);}
  else if(!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.isComposing&&(e.key==='+'||e.key==='-')){
   e.preventDefault();cine.stop();if(image)setScale(scale*(e.key==='+'?1.2:1/1.2));
  }
 });
 viewport.addEventListener('pointerdown',e=>{
  if(!image||drag||e.button!==0)return;
  // Do not claim a drag or pause playback if the pointer has already ended.
  try{viewport.setPointerCapture(e.pointerId);}catch(err){if(err?.name==='NotFoundError')return;throw err;}
  cine.stop();drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:viewport.scrollLeft,top:viewport.scrollTop};
 });
 viewport.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId){viewport.scrollLeft=drag.left+drag.x-e.clientX;viewport.scrollTop=drag.top+drag.y-e.clientY;}});
 const end=e=>{if(drag?.id===e.pointerId)drag=null;};for(const name of ['pointerup','pointercancel','lostpointercapture'])viewport.addEventListener(name,end);
 viewport.addEventListener('wheel',e=>{
  if(e.defaultPrevented||files.length<2||e.altKey||e.shiftKey||e.ctrlKey||e.metaKey||drag||Math.abs(e.deltaY)<=Math.abs(e.deltaX))return;
  e.preventDefault();const now=performance.now();if(now-lastWheel<120)return;
  lastWheel=now;go(e.deltaY>0?'next':'previous');
 },{passive:false});
 navigation();window.addEventListener('resize',layout);
})();
