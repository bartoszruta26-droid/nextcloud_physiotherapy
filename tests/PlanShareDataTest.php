<?php
declare(strict_types=1);
require __DIR__.'/../lib/Service/PlanShareData.php';
use OCA\NextcloudPhysiotherapy\Service\PlanShareData as S;
if(!S::validId(str_repeat('a',32))||S::validId('x')||S::expires(7,100)!==604900||S::recipient('a','b')!=='b')throw new RuntimeException('Invalid grant data');
foreach([fn()=>S::expires(0,100),fn()=>S::expires(31,100),fn()=>S::recipient('a','a'),fn()=>S::recipient('a',''),fn()=>S::recipient('a',"\x00")] as $test){try{$test();}catch(InvalidArgumentException $e){continue;}throw new RuntimeException('Invalid grant accepted');}
echo "Plan grant data tests OK\n";
