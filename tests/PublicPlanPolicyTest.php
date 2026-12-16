<?php
declare(strict_types=1);

require_once __DIR__.'/../lib/Service/PlanShareData.php';
require_once __DIR__.'/../lib/Service/PlanData.php';
require_once __DIR__.'/../lib/Service/PublicPlanData.php';
require_once __DIR__.'/../lib/Service/PublicPlanPolicy.php';

use OCA\NextcloudPhysiotherapy\Service\PublicPlanPolicy as P;

foreach ([[7,null,7],[7,3,3],[7,30,7],[30,90,30],[0,null,0],[31,null,0],[7,0,0],[7,-1,0]] as [$app,$server,$expected]) {
 if (P::effectiveMaxDays($app,$server)!==$expected) throw new RuntimeException('Unexpected effective maximum');
}
if(P::validate(true,true,true,true,3,3,100)!==259300)throw new RuntimeException('Valid publication rejected');
if(P::validate(true,true,false,false,7,1,100)!==86500)throw new RuntimeException('Valid optional password rejected');
foreach ([
 [false,true,false,false,7,1,100],
 [true,false,false,false,7,1,100],
 [true,true,true,false,7,1,100],
 [true,true,false,false,3,4,100],
 [true,true,false,false,7,0,100],
 [true,true,false,false,0,1,100],
 [true,true,false,false,31,1,100],
 [true,true,false,false,7,1,-1],
 [true,true,false,false,7,1,PHP_INT_MAX]
] as $args) {
 try { P::validate(...$args); } catch (InvalidArgumentException $e) { continue; }
 throw new RuntimeException('Invalid policy accepted');
}
echo "Public plan policy boundaries OK\n";
