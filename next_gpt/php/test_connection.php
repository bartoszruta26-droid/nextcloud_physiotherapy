<?php
declare(strict_types=1);
require_once __DIR__ . '/ConnectionTester.php';
use NextGpt\ConnectionTester;
$cfg = ['NC_URL'=>'https://cloud.example.test','NC_LOGIN'=>'alice','NC_PASSWORD'=>'secret','NC_FOLDER'=>'Atlas','NC_SHARE_TOKEN'=>'token'];
function expectConnection(array $actual, bool $ok, string $code): void {
    if ($actual !== ['ok'=>$ok,'code'=>$code]) {
        throw new RuntimeException('Unexpected diagnostic result');
    }
}
foreach (['private','public'] as $scope) {
    $tester = new ConnectionTester($cfg, static fn($scope,$path)=>['directory'=>true]);
    expectConnection($tester->check($scope),true,'reachable');
}
$tester = new ConnectionTester($cfg, static fn()=>['directory'=>false]);
expectConnection($tester->check('private'),false,'not_directory');
foreach ([401=>'authentication_failed',403=>'access_denied',404=>'not_found',429=>'rate_limited',503=>'server_unavailable',0=>'connection_failed'] as $status=>$code) {
    $tester = new ConnectionTester($cfg, static function() use ($status) {
        throw new RuntimeException('sensitive remote message', $status);
    });
    expectConnection($tester->check('private'),false,$code);
}
$tester = new ConnectionTester([], static function() { throw new LogicException('Must not contact server'); });
expectConnection($tester->check('private'),false,'invalid_configuration');
echo "Connection diagnostics tests passed\n";
