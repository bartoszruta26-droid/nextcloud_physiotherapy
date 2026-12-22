import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
const mock=`
global.fetch=async url=>{
 const [,id,pins]=url.pathname.match(/boards\\/(\\d+)(\\/pins)?$/);
 const item={id,board_id:id,board_section_id:'5439425936195896610',media:{images:{small:{width:236,url:'https://i.pinimg.com/test.jpg'}}}};
 const second=url.searchParams.has('bookmark');
 return {ok:true,json:async()=>pins?{items:second?[item,{...item,id:id+'1'}]:[item],bookmark:second&&process.env.MODE!=='loop'?null:'next'}:{id,pin_count:process.env.MODE==='partial'?3:2}};
};
`;
for(const [MODE,code] of [['normal',0],['partial',2],['loop',1]]){
 const r=spawnSync(process.execPath,['--import','data:text/javascript,'+encodeURIComponent(mock),new URL('./pinterest-history.mjs',import.meta.url).pathname],{encoding:'utf8',env:{...process.env,PINTEREST_ACCESS_TOKEN:'fixture',MODE},timeout:5000});
 assert.equal(r.status,code,r.stderr);
 if(code===1){assert.match(r.stderr,/Invalid bookmark/);continue;}
 const rows=JSON.parse(r.stdout);
 assert.equal(rows.length,8);
 assert.equal(rows.find(x=>x.board==='pilates').section,'Skrzynia');
 assert.equal(rows[0].thumbnail,'https://i.pinimg.com/test.jpg');
}
