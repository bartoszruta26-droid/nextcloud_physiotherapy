<?php
declare(strict_types=1);
require __DIR__.'/../lib/Service/PlanShareData.php';
use OCA\NextcloudPhysiotherapy\Service\PlanShareData as S;
if(!S::validId(str_repeat('a',32))||S::validId('x')||S::expires(7,100)!==604900||S::recipient('a','b')!=='b')throw new RuntimeException('Invalid grant data');
foreach([fn()=>S::expires(0,100),fn()=>S::expires(31,100),fn()=>S::recipient('a','a'),fn()=>S::recipient('a',''),fn()=>S::recipient('a',"\x00")] as $test){try{$test();}catch(InvalidArgumentException $e){continue;}throw new RuntimeException('Invalid grant accepted');}
echo "Plan grant data tests OK\n";


if(S::expires(1,PHP_INT_MAX-86400)!==PHP_INT_MAX)throw new RuntimeException('Last representable expiry rejected');
if(S::expires(30,0)!==2592000)throw new RuntimeException('Maximum duration incorrect');
foreach([fn()=>S::expires(1,PHP_INT_MAX-86399),fn()=>S::expires(30,PHP_INT_MAX),fn()=>S::expires(1,-1)] as $test){
 try{$test();}catch(InvalidArgumentException $e){continue;}throw new RuntimeException('Invalid expiry accepted');
}
echo "Plan grant expiry boundaries OK\n";

// Recipient identifiers preserve exact UTF-8 bytes within the existing contract.
foreach([str_repeat('a',64),str_repeat('ą',32),'fixture_user'] as $uid){
 if(S::recipient('owner',$uid)!==$uid)throw new RuntimeException('Valid recipient altered');
}
foreach([str_repeat('a',65),str_repeat('ą',33),"bad\x7f","bad\n","\xC3\x28"] as $uid){
 try{S::recipient('owner',$uid);}catch(InvalidArgumentException $e){continue;}throw new RuntimeException('Invalid recipient accepted');
}
foreach([str_repeat('a',31),str_repeat('a',33),str_repeat('A',32),str_repeat('a',32)."\n"] as $id){
 if(S::validId($id))throw new RuntimeException('Invalid grant ID accepted');
}
echo "Grant recipient and identifier boundaries OK\n";

 // Exercise every supported duration and its exact integer overflow boundary.
 for($days=1;$days<=30;$days++){
  $seconds=$days*86400;
  if(S::expires($days,0)!==$seconds)throw new RuntimeException('Incorrect duration: '.$days);
  if(S::expires($days,PHP_INT_MAX-$seconds)!==PHP_INT_MAX)throw new RuntimeException('Incorrect expiry boundary: '.$days);
  $rejected=false;
  try{S::expires($days,PHP_INT_MAX-$seconds+1);}catch(InvalidArgumentException $e){$rejected=true;}
  if(!$rejected)throw new RuntimeException('Overflow accepted: '.$days);
 }
 echo "90 grant expiry assertions OK\n";

require __DIR__.'/../lib/Service/PublicPlanData.php';
$public=\OCA\NextcloudPhysiotherapy\Service\PublicPlanData::class;
$a=$public::newToken();$b=$public::newToken();
if(!$public::validToken($a)||!$public::validToken($b)||$a===$b)throw new RuntimeException('Invalid public token generation');
if($public::digest($a)!==hash('sha256',$a)||$public::digest($a)===$public::digest($b))throw new RuntimeException('Invalid token digest');
foreach(['',str_repeat('a',63),str_repeat('a',65),str_repeat('A',64),str_repeat('a',64)."\n"] as $invalid){
 if($public::validToken($invalid))throw new RuntimeException('Invalid public token accepted');
 try{$public::digest($invalid);}catch(InvalidArgumentException $e){continue;}throw new RuntimeException('Invalid token digested');
}
if(!$public::active(101,100,false)||$public::active(100,100,false)||$public::active(99,100,false)||$public::active(101,100,true)||$public::active(101,-1,false))throw new RuntimeException('Invalid public expiry state');
if($public::expires(1,100)!==86500)throw new RuntimeException('Invalid public expiry');
echo "Public plan metadata tests OK\n";

require_once __DIR__.'/../lib/Service/PlanData.php';
$fixture=['title'=>'Synthetic plan','description'=>'Private description','items'=>[['exerciseId'=>str_repeat('a',32),'title'=>'Synthetic exercise','section'=>'Warmup','notes'=>'Private note','instructions'=>'Instruction','precautions'=>'Precaution','equipment'=>'Chair','sets'=>2,'repetitions'=>5,'durationSeconds'=>10,'restSeconds'=>3]]];
$snapshot=$public::snapshot($fixture);
if(array_keys($snapshot)!==['title','items'])throw new RuntimeException('Unexpected public plan fields');
$item=$snapshot['items'][0];
foreach(['exerciseId','notes'] as $key)if(array_key_exists($key,$item))throw new RuntimeException('Private field exposed');
foreach(['title','section','instructions','precautions','equipment','sets','repetitions','durationSeconds','restSeconds'] as $key)if($item[$key]!==$fixture['items'][0][$key])throw new RuntimeException('Exercise field changed');
if($fixture['items'][0]['notes']!=='Private note')throw new RuntimeException('Source modified');
foreach([[],array_merge($fixture,['items'=>[]]),array_merge($fixture,['patientId'=>'synthetic'])] as $invalid){
 try{$public::snapshot($invalid);}catch(InvalidArgumentException $e){continue;}throw new RuntimeException('Invalid public snapshot accepted');
}
echo "Public snapshot minimization tests OK\n";

require __DIR__.'/PublicPlanPolicyTest.php';

require __DIR__.'/NativePublicPlanPolicyTest.php';
