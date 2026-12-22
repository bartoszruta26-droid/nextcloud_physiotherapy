const {test}=require('node:test')
const assert=require('node:assert/strict')
const {spawnSync}=require('node:child_process')
test('private file registry scopes and live access',t=>{
 const result=spawnSync('php',[],{cwd:require('node:path').resolve(__dirname,'..'),encoding:'utf8',input:String.raw`<?php
namespace OCP {
 interface IConfig {}
 final class Memory implements IConfig {
  public array $data=[];
  function setUserValue($u,$a,$k,$v){$this->data[$u][$a][$k]=$v;}
  function getUserKeys($u,$a){return array_keys($this->data[$u][$a]??[]);}
  function getUserValue($u,$a,$k,$default){return $this->data[$u][$a][$k]??$default;}
  function deleteUserValue($u,$a,$k){unset($this->data[$u][$a][$k]);}
 }
}
namespace {
 require 'lib/Service/FileReferences.php';
 require 'lib/Service/FileRegistry.php';
 function check($ok){if (!$ok) throw new RuntimeException('check failed at '.debug_backtrace()[0]['line']);}
 $memory=new \OCP\Memory();
 $registry=new \OCA\NextcloudPhysiotherapy\Service\FileRegistry($memory);
 $live=fn($id)=>['id'=>$id,'name'=>'private-name','status'=>'available','version'=>'v1','location'=>'original'];
 for ($i=26;$i>=1;$i--) $registry->remember('a','patients',$live((string)$i));
 check(!str_contains(json_encode($memory->data),'private-name'));
 check($registry->includeFile('a','anatomy',$live('12'))==='added');
 check($registry->includeFile('a','anatomy',$live('12'))==='unchanged');
 check($registry->includeFile('a','anatomy',['location'=>'new']+$live('12'))==='changed');
 check($registry->includeFile('a','anatomy',$live('12'))==='unchanged');
 check($registry->includeFile('a','anatomy',['id'=>'13','status'=>'unavailable'])==='unavailable');
 check(count($registry->page('a','anatomy','',$live)['items'])===1);
 check(!$registry->page('b','patients','',$live)['items']);
 check(!$registry->page('a','exercise','',$live)['items']);
 $page=$registry->page('a','patients','',$live);
 check($page['next']==='25' && count($page['items'])===25);
 $last=$registry->page('a','patients','25',fn($id)=>['id'=>$id,'status'=>'unavailable']);
 check($last['items']===[['id'=>'26','status'=>'unavailable']] && $last['next']===null);
 $changed=$registry->page('a','patients','25',fn($id)=>['location'=>'moved']+$live($id));
 check($changed['items'][0]['locationChanged'] && !$changed['items'][0]['versionChanged']);
 $registry->forget('b','patients','26');
 check($registry->page('a','patients','25',$live)['items'][0]['id']==='26');
 $registry->forget('a','patients','26');
 check(!$registry->page('a','patients','25',$live)['items']);
}
`})
 if(result.error?.code==='ENOENT')return t.skip('requires php-cli')
 assert.equal(result.status,0,result.stderr+result.stdout)
})
