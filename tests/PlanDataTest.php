<?php
declare(strict_types=1);
require __DIR__.'/../lib/Service/PlanData.php';
use OCA\NextcloudPhysiotherapy\Service\PlanData;
$catalogue=[['id'=>'a','title'=>'Test','instructions'=>'Original','sets'=>2]];
$plan=['title'=>' Plan ','items'=>[['exerciseId'=>'a','sets'=>3,'title'=>'Forged']]];
$r=PlanData::validate($plan,$catalogue);
if($r['title']!=='Plan'||$r['items'][0]['title']!=='Test'||$r['items'][0]['sets']!==3)throw new RuntimeException('Invalid snapshot');
foreach ([['title'=>'','items'=>[]],['title'=>'X','items'=>[['exerciseId'=>'foreign']]],['title'=>'X','items'=>[['exerciseId'=>'a','sets'=>-1]]]] as $bad){
 try{PlanData::validate($bad,$catalogue);}catch(InvalidArgumentException $e){continue;}throw new RuntimeException('Invalid plan accepted');
}
$saved=$r['items'];
$edit=PlanData::validate(['title'=>'Edited','items'=>[['exerciseId'=>'a','sourceIndex'=>0,'sets'=>4,'title'=>'Forged']]],[],$saved);
if($edit['items'][0]['title']!=='Test'||$edit['items'][0]['instructions']!=='Original'||$edit['items'][0]['sets']!==4)throw new RuntimeException('Lost snapshot');
foreach([['exerciseId'=>'a','sourceIndex'=>1],['exerciseId'=>'foreign','sourceIndex'=>0],['exerciseId'=>'a','sourceIndex'=>'0']] as $bad){
 try{PlanData::validate(['title'=>'X','items'=>[$bad]],$catalogue,$saved);}catch(InvalidArgumentException $e){continue;}throw new RuntimeException('Invalid snapshot reference');
}
echo "Plan validation OK\n";