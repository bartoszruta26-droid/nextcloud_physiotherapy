// Node 18+. Optionally override all four bp_tyt_dr board IDs in the documented order. Token stays in the environment.
const boards=['functional-training','joga','pilates','qigong'];
const ids=process.argv.length>2?process.argv.slice(2):[
 '750764269071769915','750764269072150987','750764269072149535','750764269072149492'
];
const token=process.env.PINTEREST_ACCESS_TOKEN;
if(!token||ids.length!==4||new Set(ids).size!==4||ids.some(x=>!/^\d+$/.test(x))){
 throw Error('Set PINTEREST_ACCESS_TOKEN and optionally supply four different numeric board IDs: '+boards.join(', '));
}
const sections=new Map(Object.entries({
 '3926700027020848832':'Reformer','5441695543852070151':'Ring 2',
 '5440243931298192539':'Pad slider','5440147922566044975':'BOSU',
 '5440032270710783610':'Klocek','5440031802947334424':'No',
 '5440031197291922519':'Roller','5440031140721248168':'Kij',
 '5440030966947038467':'Taśma','5440030751902973510':'Ring',
 '5440030181267926693':'Duża piłka','5440029783182324195':'Hantle',
 '5439425936195896610':'Skrzynia','5439425436398449860':'Mała piłka'
}));
async function read(url){
 const response=await fetch(url,{headers:{Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(30000)});
 if(!response.ok)throw Error('Pinterest HTTP '+response.status);
 return response.json();
}
const rows=new Map();
let incomplete=false;
for(const [index,board] of boards.entries()){
 const url=new URL('https://api.pinterest.com/v5/boards/'+ids[index]+'/pins');
 url.searchParams.set('page_size','100');
 const meta=await read(new URL('https://api.pinterest.com/v5/boards/'+ids[index]));
 if(meta.id!==ids[index]||!Number.isSafeInteger(meta.pin_count))throw Error('Invalid board metadata');
 const seen=new Set();
 let count=0;
 while(true){
  const {items,bookmark}=await read(url);
  if(!Array.isArray(items))throw Error('Missing items');
  for(const {id,title,board_id,board_section_id,media} of items){
   if(typeof id!=='string'||!/^\d{5,24}$/.test(id)||(board_id&&board_id!==ids[index]))throw Error('Unexpected pin');
   const section=board==='pilates'?sections.get(board_section_id)||'':'';
   const image=Object.values(media?.images||{}).filter(x=>x?.url?.startsWith('https://i.pinimg.com/'))
    .sort((a,b)=>Math.abs(a.width-474)-Math.abs(b.width-474))[0];
   const key=board+'/'+id;
   if(!rows.has(key))count++;
   rows.set(key,{board,id,title:(title||'').slice(0,160),section,thumbnail:image?.url||null});
  }
  if(!bookmark)break;
  if(seen.has(bookmark)||typeof bookmark!=='string')throw Error('Invalid bookmark');
  seen.add(bookmark);
  url.searchParams.set('bookmark',bookmark);
 }
 if(!count)throw Error('Empty board: '+board);
 console.error(board,count+'/'+meta.pin_count);
 if(count!==meta.pin_count)incomplete=true;
}
if(incomplete){console.error("Incomplete history: review counts before using output");process.exitCode=2;}
console.log(JSON.stringify([...rows.values()],null,2));
