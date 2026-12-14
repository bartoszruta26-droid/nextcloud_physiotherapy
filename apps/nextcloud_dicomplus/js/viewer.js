/* SPDX-License-Identifier: MIT */
(() => {
 'use strict';
 const root=document.getElementById('dicom-app');if(!root)return;
 const get=id=>document.getElementById('dicom-'+id),status=get('status'),input=get('files'),canvas=get('canvas'),meta=get('meta'),center=get('center'),width=get('width'),zoom=get('zoom');
 let files=[],index=0,image=null,invert=false,rotation=0,request=0;
 const setStatus=s=>status.textContent=s;
 function draw(){
  if(!image)return;
  try{
   const c=Number(center.value),w=Number(width.value);if(!center.value||!width.value||!Number.isFinite(c)||!Number.isFinite(w)||w<1)throw Error('Ustaw poprawne okno');
   const ctx=canvas.getContext('2d');const pixels=ctx.createImageData(image.cols,image.rows);
   for(let i=0;i<image.values.length;i++){
    const v=PhysioDicomPreview.gray(image.values[i],c,w,image.inverted!==invert),j=i*4;
    pixels.data[j]=pixels.data[j+1]=pixels.data[j+2]=v;pixels.data[j+3]=255;
   }
   ctx.putImageData(pixels,0,0);canvas.style.transform='rotate('+rotation+'deg) scale('+zoom.value+')';
  }catch(e){setStatus(e.message);}
 }
 function reset(){if(!image)return;center.value=image.center;width.value=image.width;zoom.value=1;invert=false;rotation=0;draw();}
 function clearImage(){image=null;canvas.width=1;canvas.height=1;meta.textContent='';center.value='';width.value='';canvas.style.transform='';}
 async function open(){
  const ticket=++request;clearImage();if(!files.length)return;
  try{
   if(typeof dicomParser==='undefined')throw Error('Brak lokalnego parsera; zbuduj pakiet aplikacji');
   const f=files[index];if(f.size>32*1024*1024)throw Error('Limit pojedynczego pliku: 32 MiB');
   const bytes=new Uint8Array(await f.arrayBuffer());if(ticket!==request)return;
   if(bytes.length<132||String.fromCharCode(...bytes.slice(128,132))!=='DICM')throw Error('Wymagany plik DICOM Part 10');
   image=PhysioDicomPreview.decode(dicomParser.parseDicom(bytes));canvas.width=image.cols;canvas.height=image.rows;
   meta.textContent='Modalność: '+image.modality+' | '+image.cols+' × '+image.rows+' px | bez kalibracji przestrzennej';
   reset();setStatus('Plik '+(index+1)+' z '+files.length+' — podgląd techniczny');
  }catch(e){if(ticket===request){clearImage();setStatus('Plik '+(index+1)+': '+(e instanceof Error?e.message:'Nie można odczytać obrazu'));}}
 }
 input.addEventListener('change',()=>{files=Array.from(input.files).slice(0,100);index=0;open();});
 get('prev').addEventListener('click',()=>{if(index>0){index--;open();}});
 get('next').addEventListener('click',()=>{if(index+1<files.length){index++;open();}});
 get('clear').addEventListener('click',()=>{request++;files=[];index=0;input.value='';clearImage();setStatus('Wyczyszczono');});
 get('negative').addEventListener('click',()=>{invert=!invert;draw();});
 get('rotate').addEventListener('click',()=>{rotation=(rotation+90)%360;draw();});
 get('reset').addEventListener('click',reset);
 for(const field of [center,width,zoom])field.addEventListener('change',draw);
})();
