/* SPDX-License-Identifier: MIT */
(() => {
 'use strict';
 function init(){
  const root=document.getElementById('dicom-multi');if(!root)return;
  const get=id=>document.getElementById('dicom-multi-'+id),grid=get('grid'),input=get('files'),layout=get('layout'),summary=get('summary'),activeLabel=get('active');
  const NS='http://www.w3.org/2000/svg',panels=[],pending=new Map();
  let active=0,count=3,groups=[],files=[],entries=new Map(),indexToken=0,draining=false,volume=null,building=false,expanded=false,referenceDrag=null,pointAnchor=null,statsBusy=false;
  const reasons={geometry:'Brak prawidłowej geometrii',frame:'Inne badanie lub układ odniesienia',parallel:'Płaszczyzny równoległe',outside:'Poza zakresem obrazu',footprint:'Poza polem obrazu aktywnego'};
  function node(tag,parent,label){const n=document.createElement(tag);if(label!==undefined)n.textContent=label;parent.append(n);return n;}
  function option(select,value,label){const n=node('option',select,label);n.value=String(value);return n;}
  function clearImage(p){
   p.displayed=null;p.measurement=null;p.roiStats=null;p.measureNote.textContent='';p.renderedWindow=null;p.canvas.width=1;p.canvas.height=1;p.layer.hidden=true;p.overlay.replaceChildren();p.note.textContent='';p.pointNote.textContent='';for(const marker of Object.values(p.markers))marker.textContent='';
  }
  function fit(p){
   if(!p.displayed||p.element.hidden)return;
   const g=p.displayed.geometry??p.displayed.aspectGeometry;
   const w=p.canvas.width*(g?g.spacing[1]:1),h=p.canvas.height*(g?g.spacing[0]:1);
   const ratio=Math.min(p.surface.clientWidth/w,p.surface.clientHeight/h)*p.settings.zoom;
   if(!Number.isFinite(ratio)||ratio<=0)return;
   const width=Math.max(1,Math.floor(w*ratio)),height=Math.max(1,Math.floor(h*ratio));
   p.layer.style.width=width+'px';p.layer.style.height=height+'px';
   const pan=PhysioDicomViewportSettings.panBounds(width,height,p.surface.clientWidth,p.surface.clientHeight,p.settings.x,p.settings.y);
   p.settings.x=pan.x;p.settings.y=pan.y;p.layer.style.transform='translate('+pan.x+'px,'+pan.y+'px)';
  }
  function overlays(){
   const source=panels[active]?.displayed;
   for(const p of panels){
    p.overlay.replaceChildren();p.referenceLine=null;p.note.textContent='';p.pointNote.textContent='';
    const labels=get('orientation').checked?PhysioDicomReference.orientationLabels(p.displayed?.geometry):null;
    for(const [side,marker] of Object.entries(p.markers))marker.textContent=labels?.[side]??'';
    if(pointAnchor&&get('point-sync').checked&&!p.element.hidden&&p.displayed){
     const projected=PhysioDicomReference.projectPoint(pointAnchor,p.displayed);
     if(projected){
      const {x,y,distance}=projected,g=p.displayed.geometry;
      const cross=document.createElementNS(NS,'path');
      cross.setAttribute('d','M '+Math.max(0,x-g.cols*0.018)+' '+y+' H '+Math.min(g.cols,x+g.cols*0.018)+' M '+x+' '+Math.max(0,y-g.rows*0.018)+' V '+Math.min(g.rows,y+g.rows*0.018));
      cross.setAttribute('stroke','#39e8ff');cross.setAttribute('stroke-width','2');cross.setAttribute('vector-effect','non-scaling-stroke');cross.setAttribute('fill','none');p.overlay.append(cross);
      p.pointNote.textContent='Niebieski krzyż: rzut punktu; odległość od płaszczyzny '+Math.abs(distance).toFixed(2)+' mm (technicznie).';
     }else p.pointNote.textContent='Punkt poza polem lub niezgodna geometria.';
    }
    renderMeasurement(p);
    if(!get('references').checked||p.element.hidden||p.number===active||!p.displayed||!source)continue;
    const finite=get('footprint').checked;
    const result=finite?PhysioDicomReference.footprintIntersection(source,p.displayed):PhysioDicomReference.intersection(source,p.displayed);
    if(!result.line){p.note.textContent=reasons[result.reason]??'Brak linii odniesienia';continue;}
    const line=document.createElementNS(NS,'line'),[a,b]=result.line;
    line.setAttribute('x1',a[0]);line.setAttribute('y1',a[1]);line.setAttribute('x2',b[0]);line.setAttribute('y2',b[1]);
    line.setAttribute('stroke','#ffdb35');line.setAttribute('stroke-width','2');line.setAttribute('vector-effect','non-scaling-stroke');
    p.overlay.append(line);p.referenceLine=result.line;p.note.textContent=(finite?'Żółta linia: wspólny fragment obrazu okna ':'Żółta linia: płaszczyzna aktywnego okna ')+(active+1);
   }
  }
  function renderMeasurement(p){
   p.measureNote.textContent='';
   if(!p.measurement||!p.displayed?.geometry||p.element.hidden)return;
   const g=p.displayed.geometry,m=p.measurement,points=m.points.map(([u,v])=>[u*g.cols,v*g.rows]);
   if(points.length===2&&['rectangle','ellipse'].includes(m.mode)){
    const [a,b]=points,x=Math.min(a[0],b[0]),y=Math.min(a[1],b[1]),w=Math.abs(a[0]-b[0]),h=Math.abs(a[1]-b[1]);
    const shape=document.createElementNS(NS,m.mode==='rectangle'?'rect':'ellipse');
    const attrs=m.mode==='rectangle'?{x,y,width:w,height:h}:{cx:x+w/2,cy:y+h/2,rx:w/2,ry:h/2};
    for(const [key,value] of Object.entries(attrs))shape.setAttribute(key,String(value));
    shape.setAttribute('stroke','#ff91e0');shape.setAttribute('stroke-width','2');shape.setAttribute('vector-effect','non-scaling-stroke');shape.setAttribute('fill','none');p.overlay.append(shape);
   }else if(points.length>1){
    const line=document.createElementNS(NS,'polyline');line.setAttribute('points',points.map(v=>v.join(',')).join(' '));line.setAttribute('stroke','#ff91e0');line.setAttribute('stroke-width','2');line.setAttribute('vector-effect','non-scaling-stroke');line.setAttribute('fill','none');p.overlay.append(line);
   }
   for(const [x,y] of points){
    const mark=document.createElementNS(NS,'path');mark.setAttribute('d','M '+(x-g.cols*0.008)+' '+y+' H '+(x+g.cols*0.008)+' M '+x+' '+(y-g.rows*0.008)+' V '+(y+g.rows*0.008));mark.setAttribute('stroke','#ff91e0');mark.setAttribute('stroke-width','2');mark.setAttribute('vector-effect','non-scaling-stroke');p.overlay.append(mark);
   }
   const result=PhysioDicomMeasurements.calculate(p.displayed,m.mode,m.points),required=m.mode==='angle'?3:2;
   p.measureNote.textContent=result?({distance:'Odległość',angle:'Kąt',rectangle:'Pole prostokąta ROI',ellipse:'Pole elipsy ROI'}[m.mode])+' wg geometrii: '+result.value.toFixed(2)+' '+result.unit+(result.width!==undefined?' · wymiary '+result.width.toFixed(2)+' × '+result.height.toFixed(2)+' mm':'')+' (technicznie, nie klinicznie).':m.points.length<required?'Wskaż punkt '+(m.points.length+1)+' z '+required:'Nie można obliczyć pomiaru.';
   if(p.roiStats){const s=p.roiStats;p.measureNote.textContent+=' · piksele: '+s.count+' · min: '+s.min.toPrecision(6)+' · max: '+s.max.toPrecision(6)+' · średnia: '+s.mean.toPrecision(6)+' · SD populacji: '+s.sd.toPrecision(6)+' (wartości po skalowaniu, bez potwierdzonej jednostki).';}
  }
  async function calculateStats(){
   const p=panels[active],m=p?.measurement,view=p?.displayed;
   if(statsBusy||!view||!m||!['rectangle','ellipse'].includes(m.mode)||m.points.length!==2)return;
   const token=p.token,group=p.group,index=p.index;statsBusy=true;controls();
   try{
    let image;
    if(group.axis){if(!volume)throw Error('Missing volume');image=PhysioDicomVolume.slice(volume,group.axis,index).image;}
    else{const file=files[group.items[index]];if(!file)throw Error('Missing file');const bytes=new Uint8Array(await file.arrayBuffer());if(p.token!==token||p.measurement!==m)return;image=PhysioDicomPreview.decode(dicomParser.parseDicom(bytes));}
    if(p.token!==token||p.measurement!==m||p.displayed!==view)return;
    const result=PhysioDicomRoiStatistics.statistics(image,m.mode,m.points);
    if(!result)throw Error('Empty or invalid ROI');
    p.roiStats=result;overlays();
   }catch(e){if(p.token===token&&p.measurement===m)summary.textContent='Nie można obliczyć statystyk ROI.';}
   finally{statsBusy=false;controls();}
  }
  function measurePoint(p,event){
   const mode=get('measure-mode').value;
   if(p.number!==active||mode==='none'||!p.displayed?.geometry||!['CT','MR'].includes(p.displayed.modality))return false;
   const rect=p.layer.getBoundingClientRect();if(!rect.width||!rect.height)return false;
   const point=[(event.clientX-rect.left)/rect.width,(event.clientY-rect.top)/rect.height];
   if(!PhysioDicomReference.imagePoint(p.displayed,point[0],point[1]))return false;
   const next=PhysioDicomMeasurements.addPoint(p.measurement,mode,point);
   if(!next)return false;p.measurement=next;p.roiStats=null;controls();overlays();return true;
  }
  function controls(){
   const p=panels[active],n=p?.group?.items.length??0;
   activeLabel.textContent='Aktywne okno: '+(active+1);
   get('expand').disabled=count<2;get('expand').textContent=expanded?'Przywróć układ':'Powiększ aktywne okno';get('expand').setAttribute('aria-pressed',String(expanded));
   get('previous').disabled=!n||p.index===0;get('next').disabled=!n||p.index===n-1;
   get('first').disabled=get('previous').disabled;get('last').disabled=get('next').disabled;
   get('build').disabled=building||volume!==null||!p?.group||!!p.group.axis||n<3;
   const ready=!!p?.displayed;const canProject=!!(p?.group?.axis&&volume);get('projection-mode').disabled=!canProject;get('projection-radius').disabled=!canProject||p.projectionMode==='slice';get('projection-mode').value=p?.projectionMode??'slice';get('projection-radius').value=String(p?.projectionRadius??2);get('measure-mode').disabled=!p?.displayed?.geometry;get('roi-stats').disabled=statsBusy||!ready||!p.measurement||!['rectangle','ellipse'].includes(p.measurement.mode)||p.measurement.points.length!==2;
   for(const name of ['wc','ww','window-apply','window-auto','invert','zoom','fit'])get(name).disabled=!ready;
   get('wc').value=p?.renderedWindow?.center??'';get('ww').value=p?.renderedWindow?.width??'';
   get('invert').checked=!!p?.settings.invert;get('zoom').value=String(p?.settings.zoom??1);
   get('zoom-label').textContent=Math.round((p?.settings.zoom??1)*100)+'%';
   get('window-mode').textContent=p?.settings.window?'Ręczne okno':'Domyślne okno obrazu';
  }
  function activate(i){
   if(i<0||i>=count)return;if(active!==i)referenceDrag=null;active=i;
   for(const p of panels){p.element.classList.toggle('is-active',p.number===i);p.surface.setAttribute('aria-label','Okno '+(p.number+1)+(p.number===i?', aktywne':'')+'; strzałki zmieniają obraz');}
   if(expanded){grid.dataset.expanded=String(active+1);panels.forEach(fit);}
   controls();overlays();
  }
  function invalidate(p){
   p.token++;pending.delete(p.number);clearImage(p);
  }
  function enqueue(p){
   invalidate(p);const n=p.group?.items.length??0;
   p.slider.max=String(Math.max(1,n));p.slider.value=String(n?p.index+1:1);p.slider.disabled=n<2;
   p.counter.textContent=(n?p.index+1:0)+' / '+n;
   if(!n||p.element.hidden){p.status.textContent='Wybierz serię';controls();overlays();return;}
   const fileIndex=p.group.items[p.index],file=files[fileIndex],entry=entries.get(fileIndex);
   const derived=p.group.axis?{volume,axis:p.group.axis,index:p.index,mode:p.projectionMode,radius:p.projectionRadius}:null;
   if(!derived&&(!file||!entry)){p.status.textContent='Brak pliku';controls();overlays();return;}
   p.status.textContent='Wczytywanie…';pending.set(p.number,{p,token:p.token,file,entry,derived});
   controls();overlays();drain();
  }
  async function drain(){
   if(draining)return;draining=true;
   try{
    while(pending.size){
     const key=pending.keys().next().value,job=pending.get(key);pending.delete(key);
     const {p,token,file,entry,derived}=job;
     if(token!==p.token||p.element.hidden)continue;
     try{
      let image,geometry,study,projection=null;
      if(derived){
       const cut=derived.mode==='slice'?PhysioDicomVolume.slice(derived.volume,derived.axis,derived.index):PhysioDicomVolume.project(derived.volume,derived.axis,derived.index,derived.mode,derived.radius);
       ({image,geometry,study}=cut);projection=cut.projection??null;
      }else{
       const bytes=new Uint8Array(await file.arrayBuffer());if(token!==p.token||p.element.hidden)continue;
       const ds=dicomParser.parseDicom(bytes);image=PhysioDicomPreview.decode(ds);
       geometry=PhysioDicomSeries.geometry(ds);study=entry.study;
      }
      const context=p.canvas.getContext('2d');p.canvas.width=image.cols;p.canvas.height=image.rows;
      const window=PhysioDicomViewportSettings.renderWindow(image,p.settings);
      const pixels=context.createImageData(image.cols,image.rows);
      for(let i=0;i<image.values.length;i++){
       const gray=PhysioDicomPreview.gray(image.values[i],window.center,window.width,window.inverted),k=i*4;
       pixels.data[k]=pixels.data[k+1]=pixels.data[k+2]=gray;pixels.data[k+3]=255;
      }
      context.putImageData(pixels,0,0);p.overlay.setAttribute('viewBox','0 0 '+image.cols+' '+image.rows);
      p.displayed={study,geometry:projection?null:geometry,aspectGeometry:geometry,projection,modality:image.modality};p.renderedWindow=window;p.layer.hidden=false;fit(p);
      p.status.textContent=(projection?projection.mode.toUpperCase()+' · '+projection.count+' warstw · rozpiętość środków '+projection.centerSpan.toFixed(2)+' mm · bez lokalizacji głębokości · ':derived?'Przekrój techniczny · ':'')+PhysioDicomReference.planeName(geometry)+' · '+image.cols+' × '+image.rows+' px';
     }catch(e){if(token===p.token){clearImage(p);p.status.textContent='Nieobsługiwany lub błędny obraz';}}
     controls();overlays();
    }
   }finally{draining=false;}
  }
  function selectSeries(p,value,initial=0){
   p.group=value===''?null:groups[Number(value)]??null;p.projectionMode='slice';p.projectionRadius=2;p.settings=PhysioDicomViewportSettings.defaults();p.index=Math.min(initial,Math.max(0,(p.group?.items.length??0)-1));p.select.value=value;enqueue(p);
  }
  function navigate(p,command){
   const n=PhysioDicomMultiState.navigate(p.index,p.group?.items.length??0,command);
   if(n!==null){p.index=n;enqueue(p);}
  }
  function jumpFrom(target,event){
   const source=panels[active],g=source?.group;
   if(!source?.displayed||!target.displayed||!g||target.number===active)return false;
   if(target.displayed.study!==source.displayed.study||target.displayed.geometry?.frame!==source.displayed.geometry?.frame)return false;
   const rect=target.layer.getBoundingClientRect();
   if(!rect.width||!rect.height)return false;
   const point=PhysioDicomReference.imagePoint(target.displayed,(event.clientX-rect.left)/rect.width,(event.clientY-rect.top)/rect.height);
   if(!point)return false;
   const candidates=g.axis?g.items.map(i=>({study:volume.spec.study,geometry:PhysioDicomVolume.geometry(volume.spec,g.axis,i)})):g.items.map(i=>entries.get(i));
   const result=PhysioDicomReference.nearestPlane(source.displayed,point,candidates);
   if(!result){summary.textContent='Nie można wskazać warstwy: niezgodna geometria lub punkt poza zakresem serii.';return false;}
   navigate(source,result.index);
   summary.textContent='Wybrano najbliższą warstwę aktywnego okna: '+(result.index+1)+' (technicznie).';
   source.surface.focus({preventScroll:true});return true;
  }
  function syncPoint(p,e){
   if(p.number!==active||!p.displayed?.geometry||!get('point-sync').checked)return false;
   const rect=p.layer.getBoundingClientRect();
   if(!rect.width||!rect.height)return false;
   const point=PhysioDicomReference.imagePoint(p.displayed,(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height);
   if(!point)return false;
   pointAnchor={point,study:p.displayed.study,frame:p.displayed.geometry.frame};referenceDrag=null;
   let selected=0,skipped=0;
   for(const target of panels){
    if(target===p||target.element.hidden)continue;
    const g=target.group,view=target.displayed;
    if(!g||!view?.geometry||view.study!==pointAnchor.study||view.geometry.frame!==pointAnchor.frame){skipped++;continue;}
    const candidates=g.axis?g.items.map(i=>({study:volume.spec.study,geometry:PhysioDicomVolume.geometry(volume.spec,g.axis,i)})):g.items.map(i=>entries.get(i));
    const result=PhysioDicomReference.nearestPlane(view,point,candidates);
    if(!result||!PhysioDicomReference.projectPoint(pointAnchor,candidates[result.index])){skipped++;continue;}
    navigate(target,result.index);selected++;
   }
   summary.textContent='Wskazano punkt przestrzenny; dopasowane widoki: '+selected+', pominięte: '+skipped+'. Krzyż oznacza rzut, nie potwierdzenie zgodności klinicznej.';
   overlays();return true;
  }
  function beginReferenceDrag(p,e){
   const source=panels[active],group=source?.group;
   if(p.number===active||!source?.displayed?.geometry||!p.displayed?.geometry||!group||!p.referenceLine||!get('references').checked)return false;
   const rect=p.layer.getBoundingClientRect(),g=p.displayed.geometry;
   if(!rect.width||!rect.height)return false;
   const screen=([x,y])=>[rect.left+x/g.cols*rect.width,rect.top+y/g.rows*rect.height];
   const [a,b]=p.referenceLine.map(screen);
   if(PhysioDicomReference.segmentDistance([e.clientX,e.clientY],a,b)>9)return false;
   const candidates=group.axis?group.items.map(i=>({study:volume.spec.study,geometry:PhysioDicomVolume.geometry(volume.spec,group.axis,i)})):group.items.map(i=>entries.get(i));
   referenceDrag={id:e.pointerId,source,target:p,sourceView:source.displayed,targetView:p.displayed,targetToken:p.token,group,candidates,last:-Infinity};
   e.preventDefault();p.surface.setPointerCapture(e.pointerId);return true;
  }
  function moveReferenceDrag(p,e,final=false){
   const d=referenceDrag;if(!d||d.id!==e.pointerId||d.target!==p)return false;
   if(p.token!==d.targetToken||panels[active]!==d.source||d.source.group!==d.group||p.element.hidden||!get('references').checked){referenceDrag=null;return true;}
   const now=performance.now();if(!final&&now-d.last<80)return true;d.last=now;
   const rect=p.layer.getBoundingClientRect();if(!rect.width||!rect.height)return true;
   const point=PhysioDicomReference.imagePoint(d.targetView,(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height);
   const result=point&&PhysioDicomReference.nearestPlane(d.sourceView,point,d.candidates);
   if(result){navigate(d.source,result.index);summary.textContent='Aktywna warstwa: '+(result.index+1)+' (technicznie).';}
   return true;
  }
  function populate(p){
   p.select.replaceChildren();option(p.select,'','Wybierz serię');
   groups.forEach((g,i)=>option(p.select,i,g.axis?'Wolumen techniczny · '+PhysioDicomReference.planeName(PhysioDicomVolume.geometry(volume.spec,g.axis,0))+' · '+g.items.length+' warstw':'Badanie '+g.studyNumber+' / seria '+(i+1)+' · '+PhysioDicomReference.planeName(entries.get(g.items[0])?.geometry)+' · '+g.items.length+' pl.'));
   p.select.disabled=!groups.length;
  }
  for(let i=0;i<4;i++){
   const element=node('section',grid);element.className='dv-panel';
   const header=node('div',element);header.className='dv-panel-header';
   node('strong',header,'Okno '+(i+1));
   const select=node('select',header);select.setAttribute('aria-label','Seria okna '+(i+1));
   const surface=node('div',element);surface.className='dv-surface';surface.tabIndex=0;
   const markers={};for(const side of ['left','right','top','bottom']){const marker=node('span',surface);marker.className='dv-orientation dv-orientation-'+side;marker.setAttribute('aria-hidden','true');markers[side]=marker;}
   const layer=node('div',surface);layer.className='dv-layer';layer.hidden=true;
   const canvas=node('canvas',layer);canvas.width=1;canvas.height=1;canvas.setAttribute('aria-label','Obraz techniczny');
   const overlay=document.createElementNS(NS,'svg');overlay.setAttribute('preserveAspectRatio','none');overlay.setAttribute('aria-hidden','true');layer.append(overlay);
   const bar=node('div',element);bar.className='dv-panel-header';
   const slider=node('input',bar);slider.type='range';slider.min='1';slider.max='1';slider.value='1';slider.disabled=true;slider.setAttribute('aria-label','Numer obrazu okna '+(i+1));
   const counter=node('output',bar,'0 / 0'),status=node('div',element,'Wybierz serię'),note=node('div',element);note.className='dv-reference-note';const pointNote=node('div',element);pointNote.className='dv-reference-note';const measureNote=node('div',element);measureNote.className='dv-reference-note';
   const p={number:i,element,select,surface,layer,canvas,overlay,markers,slider,counter,status,note,pointNote,measureNote,measurement:null,roiStats:null,projectionMode:'slice',projectionRadius:2,token:0,index:0,group:null,displayed:null,referenceLine:null,renderedWindow:null,settings:PhysioDicomViewportSettings.defaults(),drag:null,lastWheel:-Infinity};
   panels.push(p);
   element.addEventListener('focusin',()=>activate(i));
   surface.addEventListener('pointerdown',e=>{
    if(e.button!==0&&e.button!==1)return;
    if(e.button===0&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&get('measure-mode').value!=='none'&&i===active){e.preventDefault();measurePoint(p,e);return;}
    if(e.button===0&&e.ctrlKey&&get('point-sync').checked){e.preventDefault();if(i===active)syncPoint(p,e);return;}
    if(e.button===0&&e.shiftKey&&i!==active){e.preventDefault();jumpFrom(p,e);return;}
    if(e.button===0&&beginReferenceDrag(p,e))return;
    activate(i);surface.focus();
    if(e.button===1&&p.displayed){
     if(p.drag)return;
     // Keep ownership unchanged when the pointer has already ended.
     try{surface.setPointerCapture(e.pointerId);}catch(err){if(err?.name==='NotFoundError')return;throw err;}
     e.preventDefault();p.drag={id:e.pointerId,x:e.clientX,y:e.clientY,px:p.settings.x,py:p.settings.y};
    }
   });
   surface.addEventListener('pointermove',e=>{if(moveReferenceDrag(p,e))return;if(p.drag?.id!==e.pointerId||!p.displayed)return;p.settings.x=p.drag.px+e.clientX-p.drag.x;p.settings.y=p.drag.py+e.clientY-p.drag.y;fit(p);});
   for(const event of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(event,e=>{if(referenceDrag?.id===e.pointerId){if(event==='pointerup')moveReferenceDrag(p,e,true);referenceDrag=null;}if(p.drag?.id===e.pointerId)p.drag=null;});
   surface.addEventListener('auxclick',e=>{if(e.button===1)e.preventDefault();});
   surface.addEventListener('wheel',e=>{
    if(e.defaultPrevented||active!==i||p.drag||!p.group||p.group.items.length<2||e.altKey||e.ctrlKey||e.shiftKey||e.metaKey||!e.deltaY||Math.abs(e.deltaY)<=Math.abs(e.deltaX))return;
    e.preventDefault();const now=performance.now();if(now-p.lastWheel<100)return;p.lastWheel=now;navigate(p,e.deltaY>0?'next':'previous');
   },{passive:false});
   surface.addEventListener('keydown',e=>{
    if(e.defaultPrevented||active!==i||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
    const commands={ArrowRight:'next',ArrowDown:'next',PageDown:'next',ArrowLeft:'previous',ArrowUp:'previous',PageUp:'previous',Home:'first',End:'last'};
    if(Object.hasOwn(commands,e.key)){if(e.shiftKey)return;e.preventDefault();navigate(p,commands[e.key]);}else if(p.displayed&&(e.key==='+'||e.key==='-')){e.preventDefault();p.settings.zoom=PhysioDicomViewportSettings.zoomFactor(p.settings.zoom*(e.key==='+'?1.25:0.8));fit(p);controls();}
   });
   select.addEventListener('change',()=>{activate(i);selectSeries(p,select.value);});
   slider.addEventListener('input',()=>{activate(i);navigate(p,Number(slider.value)-1);});
   populate(p);
  }
  function setLayout(){
   referenceDrag=null;const next=PhysioDicomMultiState.layout(Number(layout.value),active);
   const focused=document.activeElement;
   const hidesFocus=focused&&panels.some(p=>!p.element.hidden&&p.number>=next.count&&p.element.contains(focused));
   count=next.count;grid.dataset.count=String(count);expanded=false;delete grid.dataset.expanded;
   for(const p of panels){
    const wasHidden=p.element.hidden;p.element.hidden=p.number>=count;
    if(p.element.hidden)invalidate(p);
    else if(wasHidden){if(!p.group&&groups[p.number])selectSeries(p,String(p.number));else enqueue(p);}
    fit(p);
   }
   activate(next.active);
   if(hidesFocus&&(document.activeElement===focused||document.activeElement===document.body)){
    panels[next.active]?.surface.focus({preventScroll:true});
   }
  }
  function reset(){
   referenceDrag=null;pointAnchor=null;indexToken++;pending.clear();groups=[];files=[];entries.clear();volume=null;resetGpu();building=false;get('volume-status').textContent='';
   for(const p of panels){invalidate(p);p.group=null;p.index=0;p.projectionMode='slice';p.projectionRadius=2;p.settings=PhysioDicomViewportSettings.defaults();p.drag=null;populate(p);enqueue(p);}
   summary.textContent='';controls();overlays();
  }
  async function indexFiles(){
   reset();const token=indexToken,chosen=Array.from(input.files);
   if(!chosen.length)return;
   if(chosen.length>100||chosen.some(f=>f.size>32*1024*1024)||chosen.reduce((n,f)=>n+f.size,0)>256*1024*1024){summary.textContent='Limit: 100 plików, 32 MiB każdy, 256 MiB razem';return;}
   if(typeof dicomParser==='undefined'){summary.textContent='Brak lokalnego parsera DICOM';return;}
   const found=[];let rejected=0;
   for(let i=0;i<chosen.length;i++){
    try{
     const bytes=new Uint8Array(await chosen[i].arrayBuffer());if(token!==indexToken)return;
     if(bytes.length<132||String.fromCharCode(...bytes.slice(128,132))!=='DICM')throw Error('Part 10');
     found.push(PhysioDicomSeries.entry(dicomParser.parseDicom(bytes,{untilTag:'x7fe00010'}),i));
    }catch(e){if(token!==indexToken)return;rejected++;}
    summary.textContent='Indeksowanie '+(i+1)+' / '+chosen.length;
   }
   if(token!==indexToken)return;
   const result=PhysioDicomSeries.group(found);files=chosen;groups=result.groups;entries=new Map(found.map(e=>[e.fileIndex,e]));
   summary.textContent='Serie: '+groups.length+'; odrzucone: '+rejected+'; duplikaty UID: '+result.duplicates;
   for(const p of panels){populate(p);if(!p.element.hidden&&groups[p.number])selectSeries(p,String(p.number));}
   activate(0);
  }
  let gpuRenderer=null,gpuFrame=0,activeSegment=null,segmentEditor=null;
  function resetGpu(){
   cancelAnimationFrame(gpuFrame);gpuFrame=0;activeSegment=null;segmentEditor=null;
   if(gpuRenderer){gpuRenderer.dispose();gpuRenderer=null;}
   get('gpu-segment-mode').value='0';get('gpu-segment-stats').textContent='';get('gpu-canvas').hidden=true;get('gpu-start').disabled=!volume;get('gpu-status').textContent='';
  }
  function drawGpu(){
   if(!gpuRenderer)return;
   cancelAnimationFrame(gpuFrame);
   gpuFrame=requestAnimationFrame(()=>{
    try{gpuRenderer.render({yaw:Number(get('gpu-yaw').value)*Math.PI/180,pitch:Number(get('gpu-pitch').value)*Math.PI/180,opacity:Number(get('gpu-opacity').value),mode:Number(get('gpu-mode').value),segmentMode:Number(get('gpu-segment-mode').value),steps:256});}
    catch(e){resetGpu();get('gpu-status').textContent='Renderowanie GPU niedostępne.';}
   });
  }
  get('gpu-start').addEventListener('click',()=>{
   if(!volume)return;
   resetGpu();
   try{
    const width=Math.max(1,volume.width),center=volume.center;
    gpuRenderer=PhysioDicomVolumeGpu.create(get('gpu-canvas'),volume,center-width/2,center+width/2);
    get('gpu-min').value=String(center-width/2);get('gpu-max').value=String(center+width/2);get('gpu-canvas').hidden=false;drawGpu();
   }catch(e){resetGpu();get('gpu-status').textContent='Nie można utworzyć widoku WebGL 2.';}
  });
  get('gpu-segment').addEventListener('click',()=>{
   if(!volume||!gpuRenderer){get('gpu-status').textContent='Najpierw utwórz widok GPU.';return;}
   const low=get('gpu-min'),high=get('gpu-max');
   try{
    if(!low.value||!high.value)throw Error('Missing bounds');
    const mask=PhysioDicomSegmentation.threshold(volume,Number(low.value),Number(high.value));
    const stats=PhysioDicomSegmentation.statistics(volume,mask);
    gpuRenderer.setMask(mask);activeSegment=mask;segmentEditor=PhysioDicomSegmentEditor.create(volume.spec,mask);
    get('gpu-segment-mode').value='1';
    get('gpu-segment-stats').textContent=stats.count+' wokseli; '+stats.volumeMm3.toFixed(2)+' mm³ (techniczne)';
    get('gpu-status').textContent='';drawGpu();
   }catch(e){activeSegment=null;segmentEditor=null;get('gpu-segment-mode').value='0';get('gpu-segment-stats').textContent='';get('gpu-status').textContent='Nie można obliczyć segmentu.';drawGpu();}
  });
  function editSegment(action){
   if(!segmentEditor||!gpuRenderer||!volume){get('gpu-status').textContent='Najpierw oblicz segment.';return;}
   try{
    if(action==='undo')segmentEditor.undo();
    else if(action==='redo')segmentEditor.redo();
    else{
     const fields=['x','y','z','radius'].map(k=>get('gpu-brush-'+k));
     if(fields.some(f=>!f.value.trim()))throw Error('Missing coordinates');
     const [x,y,z,radius]=fields.map(f=>Number(f.value));
     const plane=get('gpu-brush-plane').value;
     segmentEditor.brush([x,y,z],radius,action==='add'?1:0,plane==='all'?null:Number(plane));
    }
    const mask=segmentEditor.snapshot();gpuRenderer.setMask(mask);activeSegment=mask;
    const stats=segmentEditor.stats();
    get('gpu-segment-stats').textContent=stats.voxels+' wokseli; '+stats.volumeMm3.toFixed(2)+' mm³ (techniczne)';
    get('gpu-segment-mode').value='1';get('gpu-status').textContent='';drawGpu();
   }catch(e){resetGpu();get('gpu-status').textContent='Edycja nie powiodła się. Utwórz segment ponownie.';}
  }
  for(const action of ['add','erase','undo','redo'])get('gpu-brush-'+action).addEventListener('click',()=>editSegment(action));
  function exportSegment(format){
   if(!volume||!activeSegment){get('gpu-status').textContent='Najpierw oblicz segment.';return;}
   if(!window.confirm('Model może zawierać geometrię pacjenta. Zapisz wyłącznie w uprawnionym miejscu. Eksport techniczny, nie do diagnostyki.'))return;
   try{
    const mesh=PhysioDicomSegmentMesh.surface(volume.spec,activeSegment,500000);
    if(!mesh.triangles)throw Error('Empty segment');
    const bytes=format==='stl'?PhysioDicomSegmentMesh.stl(mesh):PhysioDicomSegmentGlb.encode(mesh);
    const url=URL.createObjectURL(new Blob([bytes],{type:format==='stl'?'model/stl':'model/gltf-binary'}));
    const a=document.createElement('a');a.href=url;a.download='segment.'+format;
    document.body.appendChild(a);try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
    get('gpu-status').textContent='Przygotowano model: '+mesh.triangles+' trójkątów.';
   }catch(e){get('gpu-status').textContent='Eksport niemożliwy: pusty segment lub przekroczony budżet geometrii.';}
  }
  get('gpu-export-stl').addEventListener('click',()=>exportSegment('stl'));
  get('gpu-export-glb').addEventListener('click',()=>exportSegment('glb'));
  for(const key of ['gpu-yaw','gpu-pitch','gpu-opacity','gpu-mode','gpu-segment-mode'])get(key).addEventListener('input',drawGpu);
  get('gpu-panel').addEventListener('toggle',()=>{if(!get('gpu-panel').open)resetGpu();});
  window.addEventListener('pagehide',resetGpu);
  async function buildVolume(){
   const source=panels[active],group=source?.group;
   if(building||volume||!group||group.axis||group.items.length<3)return;
   const token=indexToken,currentFile=group.items[source.index],message=get('volume-status');
   building=true;controls();
   try{
    const spec=PhysioDicomVolume.specification(group.items.map(i=>entries.get(i)));
    const builder=new PhysioDicomVolume.Builder(spec);
    for(let i=0;i<spec.indices.length;i++){
     if(token!==indexToken)return;
     const fileIndex=spec.indices[i],file=files[fileIndex];
     message.textContent='Wczytywanie wolumenu '+(i+1)+' / '+spec.indices.length;
     const bytes=new Uint8Array(await file.arrayBuffer());if(token!==indexToken)return;
     const ds=dicomParser.parseDicom(bytes),image=PhysioDicomPreview.decode(ds);
     builder.append(fileIndex,image);
    }
    if(token!==indexToken)return;
    volume=builder.finish();get('gpu-start').disabled=false;
    const start=groups.length,axes=['xy','xz','yz'];
    for(const axis of axes)groups.push({axis,items:Array.from({length:PhysioDicomVolume.length(spec,axis)},(_,i)=>i)});
    for(const p of panels){const selected=groups.indexOf(p.group);populate(p);p.select.value=selected<0?'':String(selected);}
    if(count<3){layout.value='3';setLayout();}
    const positions=[Math.max(0,spec.indices.indexOf(currentFile)),Math.floor(spec.ny/2),Math.floor(spec.nx/2)];
    for(let i=0;i<3;i++)selectSeries(panels[i],String(start+i),positions[i]);
    activate(0);message.textContent='Wolumen techniczny: '+spec.nx+' × '+spec.ny+' × '+spec.nz+'; przekroje siatki bez interpolacji. Aby utworzyć inny, wczytaj pliki ponownie.';
   }catch(e){if(token===indexToken)message.textContent='Nie można utworzyć wolumenu: '+(e instanceof Error?e.message:'błąd danych');}
   finally{if(token===indexToken){building=false;controls();}}
  }
  get('build').addEventListener('click',buildVolume);
  input.addEventListener('change',indexFiles);get('clear').addEventListener('click',()=>{input.value='';reset();});
  layout.addEventListener('change',setLayout);
  get('projection-mode').addEventListener('change',()=>{
   const p=panels[active],mode=get('projection-mode').value;if(!p?.group?.axis||!['slice','mip','minip'].includes(mode))return;
   referenceDrag=null;pointAnchor=null;p.projectionMode=mode;enqueue(p);
  });
  get('projection-radius').addEventListener('change',()=>{
   const p=panels[active],radius=Number(get('projection-radius').value);
   if(!p?.group?.axis||p.projectionMode==='slice'||!Number.isInteger(radius)||radius<1||radius>10){controls();return;}
   referenceDrag=null;pointAnchor=null;p.projectionRadius=radius;enqueue(p);
  });
  get('roi-stats').addEventListener('click',calculateStats);
  get('measure-clear').addEventListener('click',()=>{panels[active].measurement=null;panels[active].roiStats=null;controls();overlays();});
  get('measure-mode').addEventListener('change',()=>{panels[active].measurement=null;panels[active].roiStats=null;controls();overlays();});
  get('point-sync').addEventListener('change',()=>{pointAnchor=null;overlays();});get('point-clear').addEventListener('click',()=>{pointAnchor=null;overlays();});
  get('references').addEventListener('change',()=>{referenceDrag=null;overlays();});get('footprint').addEventListener('change',overlays);get('orientation').addEventListener('change',overlays);
  get('window-apply').addEventListener('click',()=>{
   const p=panels[active];if(!p?.displayed)return;
   try{if(!get('wc').value||!get('ww').value)throw Error('Wpisz obie wartości');
    p.settings.window=PhysioDicomViewportSettings.manualWindow(Number(get('wc').value),Number(get('ww').value));enqueue(p);
   }catch(e){summary.textContent=e.message;}
  });
  get('window-auto').addEventListener('click',()=>{const p=panels[active];if(p?.displayed){p.settings.window=null;enqueue(p);}});
  get('invert').addEventListener('change',()=>{const p=panels[active];if(p?.displayed){p.settings.invert=get('invert').checked;enqueue(p);}});
  get('zoom').addEventListener('input',()=>{const p=panels[active];if(p?.displayed){p.settings.zoom=PhysioDicomViewportSettings.zoomFactor(Number(get('zoom').value));fit(p);get('zoom-label').textContent=Math.round(p.settings.zoom*100)+'%';}});
  get('fit').addEventListener('click',()=>{const p=panels[active];if(p?.displayed){p.settings.zoom=1;p.settings.x=0;p.settings.y=0;fit(p);controls();}});
  get('expand').addEventListener('click',()=>{if(count<2)return;expanded=!expanded;if(expanded)grid.dataset.expanded=String(active+1);else delete grid.dataset.expanded;panels.forEach(fit);controls();overlays();});
  grid.addEventListener('keydown',e=>{if(e.key==='Escape'&&expanded&&!e.defaultPrevented&&!e.isComposing&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){expanded=false;delete grid.dataset.expanded;panels.forEach(fit);controls();overlays();}});
  for(const command of ['first','previous','next','last'])get(command).addEventListener('click',()=>navigate(panels[active],command));
  window.addEventListener('resize',()=>panels.forEach(fit));
  if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(()=>panels.forEach(fit));observer.observe(grid);}
  setLayout();activate(0);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
