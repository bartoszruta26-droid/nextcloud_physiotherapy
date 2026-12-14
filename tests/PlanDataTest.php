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
echo "Plan validation OK\n";