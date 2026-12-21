(() => {
 'use strict';
 const pattern=/^\[NCFILE:([1-9]\d{0,18}):([a-f0-9]{64}):([a-f0-9]{64})\]$/;
 function references(body){
  const found=new Map();
  for(const line of body.split(/\r?\n/)){
   const match=pattern.exec(line.trim());
   if(match)found.set(match[0],{id:match[1],location:match[2],version:match[3]});
  }
  return [...found.values()];
 }
 function append(body,file,limit){
  const token='[NCFILE:'+file.id+':'+file.location+':'+file.version+']';
  if(!pattern.test(token))throw Error('Nieprawidłowa odpowiedź Files.');
  if(references(body).some(row=>row.id===file.id))throw Error('Plik jest już w tym wpisie.');
  const result=body+(body.endsWith('\n')||!body?'':'\n')+token+'\n';
  if(result.length>limit)throw Error('Za mało miejsca w treści wpisu.');
  return result;
 }
 function changes(ref,file){
  if(ref.id!==file.id)throw Error('Identyfikator nie pasuje.');
  const flags=[];
  if(ref.location!==file.location)flags.push('inna ścieżka na tym koncie');
  if(ref.version!==file.version)flags.push('zmieniony znacznik wersji');
  return flags.join(' · ')||'zgodna ścieżka i wersja';
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={references,append,changes};return;}
})();
