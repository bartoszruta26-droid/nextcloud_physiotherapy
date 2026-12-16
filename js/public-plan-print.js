/* Print a locally reviewed handout in a separate blank document. */
(function(root){
 'use strict';
 const css='body{margin:2rem;color:#111;background:#fff;font:15px/1.5 system-ui,sans-serif}main{max-width:48rem;margin:auto}pre{font:inherit;white-space:pre-wrap;overflow-wrap:anywhere}button{padding:.5rem 1rem;margin:0 .5rem 1rem 0}@page{margin:17mm}@media print{body{margin:0}main{max-width:none}[data-print-controls]{display:none!important}}';
 function render(doc,text,print,close){
  if(typeof text!=='string'||!text.trim()||typeof print!=='function')throw Error('Nieprawidłowy wydruk');
  doc.title='Konspekt ćwiczeń';
  doc.documentElement.lang='pl';
  const style=doc.createElement('style');style.textContent=css;doc.head.append(style);
  const main=doc.createElement('main');
  const button=doc.createElement('button');button.type='button';button.textContent='Drukuj / zapisz PDF';
  const controls=doc.createElement('div');controls.setAttribute('data-print-controls','');
  const status=doc.createElement('p');status.setAttribute('role','status');
  button.addEventListener('click',()=>{try{status.textContent='';print();}catch(e){status.textContent='Nie można rozpocząć drukowania. Spróbuj ponownie.';}});
  controls.append(button);
  if(typeof close==='function'){
   const dismiss=doc.createElement('button');dismiss.type='button';dismiss.textContent='Zamknij wydruk';dismiss.addEventListener('click',close);controls.append(dismiss);
  }
  controls.append(status);
  const content=doc.createElement('pre');content.textContent=text;
  main.append(controls,content);doc.body.replaceChildren(main);
  return button;
 }
 function open(text,openWindow){
  if(typeof text!=='string'||!text.trim()||typeof openWindow!=='function')throw Error('Nieprawidłowy wydruk');
  const popup=openWindow('about:blank','_blank');
  if(!popup)throw Error('Przeglądarka zablokowała nowe okno');
  try{
   popup.opener=null;
   render(popup.document,text,()=>popup.print(),()=>popup.close());
   popup.focus();
  }catch(e){try{popup.close();}catch{}throw e;}
 }
 const api=Object.freeze({render,open});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PhysioPublicPrint=api;
})(globalThis);
