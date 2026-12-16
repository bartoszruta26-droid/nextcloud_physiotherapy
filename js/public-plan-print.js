/* Print a locally reviewed handout in a separate blank document. */
(function(root){
 'use strict';
 const css='body{margin:2rem;color:#111;background:#fff;font:15px/1.5 system-ui,sans-serif}main{max-width:48rem;margin:auto}pre{font:inherit;white-space:pre-wrap;overflow-wrap:anywhere}button{padding:.5rem 1rem;margin-bottom:1rem}@page{margin:17mm}@media print{body{margin:0}main{max-width:none}button{display:none!important}}';
 function render(doc,text,print){
  if(typeof text!=='string'||!text.trim()||typeof print!=='function')throw Error('Nieprawidłowy wydruk');
  doc.title='Konspekt ćwiczeń';
  doc.documentElement.lang='pl';
  const style=doc.createElement('style');style.textContent=css;doc.head.append(style);
  const main=doc.createElement('main');
  const button=doc.createElement('button');button.type='button';button.textContent='Drukuj / zapisz PDF';
  button.addEventListener('click',print);
  const content=doc.createElement('pre');content.textContent=text;
  main.append(button,content);doc.body.replaceChildren(main);
  return button;
 }
 function open(text,openWindow){
  if(typeof text!=='string'||!text.trim()||typeof openWindow!=='function')throw Error('Nieprawidłowy wydruk');
  const popup=openWindow('about:blank','_blank');
  if(!popup)throw Error('Przeglądarka zablokowała nowe okno');
  try{
   popup.opener=null;
   render(popup.document,text,()=>popup.print());
   popup.focus();
  }catch(e){try{popup.close();}catch{}throw e;}
 }
 const api=Object.freeze({render,open});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PhysioPublicPrint=api;
})(globalThis);
