<?php
declare(strict_types=1);
require_once __DIR__ . '/TransferHistory.php';
use NextGpt\TransferHistory;

$db = new PDO('sqlite::memory:');
$history = new TransferHistory($db);
function checkHistory(bool $ok): void {
    if (!$ok) { throw new RuntimeException('Transfer history assertion failed'); }
}
function rejectsHistory(callable $fn, string $type): void {
    try { $fn(); } catch (Throwable $e) {
        if ($e instanceof $type) { return; }
        throw $e;
    }
    throw new LogicException('Expected exception');
}
checkHistory($history->recent() === []);
$a = $history->begin('private', 'Atlas/a.mp4', 100);
$b = $history->begin('public', 'Atlas/b.png', 0);
checkHistory($a !== $b && preg_match('/^[a-f0-9]{32}$/D', $a) === 1);
$history->finish($a, true);
$history->finish($b, false);
$rows = array_column((new TransferHistory($db))->recent(), null, 'id');
checkHistory($rows[$a]['state'] === 'complete' && (int)$rows[$a]['bytes'] === 100);
checkHistory($rows[$b]['state'] === 'failed' && $rows[$b]['scope'] === 'public');
checkHistory(count($history->recent(1)) === 1);
rejectsHistory(fn() => $history->finish($a, false), RuntimeException::class);
rejectsHistory(fn() => $history->finish(str_repeat('0',32), true), RuntimeException::class);
rejectsHistory(fn() => $history->begin('invalid','a',1), InvalidArgumentException::class);
rejectsHistory(fn() => $history->begin('private','',1), InvalidArgumentException::class);
rejectsHistory(fn() => $history->begin('private','a',-1), InvalidArgumentException::class);
rejectsHistory(fn() => $history->begin('private',"a\nb",1), InvalidArgumentException::class);
rejectsHistory(fn() => $history->recent(201), InvalidArgumentException::class);
echo "Transfer history tests passed\n";
