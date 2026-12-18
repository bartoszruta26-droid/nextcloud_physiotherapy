<?php
declare(strict_types=1);
require_once __DIR__ . '/AtlasUpload.php';
use NextGpt\AtlasUpload;
use NextGpt\TransferHistory;

$db = new PDO('sqlite::memory:');
$history = new TransferHistory($db);
$source = fopen('php://temp','w+b');
fwrite($source,'abc');
rewind($source);
$mkdir = static fn() => null;
$stat = static fn() => ['directory'=>true];
$service = new AtlasUpload($mkdir,$stat,static fn() => 201,null,$history);
$result = $service->save('private','Anatomia','a.md',$source,3);
$row = $history->recent()[0];
if ($row['id'] !== $result['history_id'] || $row['state'] !== 'complete') {
    throw new LogicException('Missing completed transfer');
}
$failure = new RuntimeException('Simulated network failure');
$service = new AtlasUpload($mkdir,$stat,static function () use ($failure) { throw $failure; },null,$history);
try {
    $service->save('public','Anatomia','b.md',$source,3);
    throw new LogicException('Expected network failure');
} catch (RuntimeException $e) {
    if ($e !== $failure) { throw $e; }
}
$rows = array_column($history->recent(),'state','path');
if ($rows['Anatomia/Opisy/b.md'] !== 'failed') {
    throw new LogicException('Missing failed transfer');
}
$db->exec("CREATE TRIGGER reject_finish BEFORE UPDATE ON next_gpt_transfer BEGIN SELECT RAISE(ABORT,'simulated failure'); END");
$service = new AtlasUpload($mkdir,$stat,static fn() => 201,null,$history);
$result = $service->save('private','Anatomia','c.md',$source,3);
if ($result['status'] !== 201 || ($result['history_warning'] ?? '') !== 'history_finalization_failed') {
    throw new LogicException('Successful upload incorrectly reported as failed');
}
fclose($source);
echo "Atlas history tests passed\n";
