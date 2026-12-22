// Node 18+. Optionally override all four bp_tyt_dr board IDs in the documented order. Token stays in the environment.
const boards=['functional-training','joga','pilates','qigong'];
const ids=process.argv.length>2?process.argv.slice(2):[
 '750764269071769915','750764269072150987','750764269072149535','750764269072149492'
];
const token=process.env.PINTEREST_ACCESS_TOKEN;
if(!token||ids.length!==4||new Set(ids).size!==4||ids.some(x=>!/^\d+$/.test(x))){
 throw Error('Set PINTEREST_ACCESS_TOKEN and optionally supply four different numeric board IDs: '+boards.join(', '));
}
const rows=new Map();
for(const [index,board] of boards.entries()){
 const url=new URL('https://api.pinterest.com/v5/boards/'+ids[index]+'/pins');
 url.searchParams.set('page_size','100');
 const seen=new Set();
 let count=0;
 while(true){
  const res=await fetch(url,{headers:{Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(30000)});
  if(!res.ok)throw Error(board+' HTTP '+res.status);
  const {items,bookmark}=await res.json();
  if(!Array.isArray(items))throw Error('Missing items');
  for(const {id,title,board_id} of items){
   if(typeof id!=='string'||!/^\d{5,24}$/.test(id)||(board_id&&board_id!==ids[index]))throw Error('Unexpected pin');
   rows.set(board+'/'+id,{board,id,title:(title||'').slice(0,160)});
   count++;
  }
  if(!bookmark)break;
  if(seen.has(bookmark)||typeof bookmark!=='string')throw Error('Invalid bookmark');
  seen.add(bookmark);
  url.searchParams.set('bookmark',bookmark);
 }
 if(!count)throw Error('Empty board: '+board);
 console.error(board,count);
}
console.log(JSON.stringify([...rows.values()],null,2));
