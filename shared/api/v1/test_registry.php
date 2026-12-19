<?php
declare(strict_types=1);
require __DIR__.'/ServiceRegistry.php';
use PhysiotherapyShared\Api\V1\ServiceRegistry;
function check(bool $ok): void { if (!$ok) { throw new RuntimeException('Registry test failed'); } }
$r = new ServiceRegistry();
$r->register('patients','records','1.2.0',static fn()=>12);
$r->register('patients','records','1.10.0',static fn()=>110);
$r->register('patients','records','2.0.0',static fn()=>20);
$r->register('patients','records','0.2.0',static fn()=>2);
check($r->resolve('patients','records','1.0.0')() === 110);
check($r->resolve('patients','records','2.0.0')() === 20);
check($r->resolve('patients','records','1.11.0') === null);
check($r->resolve('patients','records','0.1.0') === null);
check($r->resolve('patients','records','0.2.0')() === 2);
check($r->resolve('physiotherapy','programs','1.0.0') === null);
check($r->discover()['patients:records'] === ['0.2.0','1.2.0','1.10.0','2.0.0']);
check(ServiceRegistry::resourceId('patients','record','42') === 'patients:record:42');
foreach (['../42','a:b','',str_repeat('a',129)] as $bad) {
    try { ServiceRegistry::resourceId('patients','record',$bad); throw new RuntimeException('Accepted invalid ID'); }
    catch (InvalidArgumentException $expected) {}
}
try { $r->register('patients','records','1.2.0',static fn()=>0); throw new RuntimeException('Accepted duplicate'); }
catch (LogicException $expected) {}
check(ServiceRegistry::unavailable()['error']['code'] === 'DEPENDENCY_UNAVAILABLE');
echo "Registry checks passed\n";
