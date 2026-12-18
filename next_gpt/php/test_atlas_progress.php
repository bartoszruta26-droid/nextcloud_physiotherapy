<?php
declare(strict_types=1);
require_once __DIR__ . '/AtlasUpload.php';
use NextGpt\AtlasUpload;
use NextGpt\TransferHistory;

$db = new PDO('sqlite::memory:');
$history = new TransferHistory($db);
$source = fopen('php://temp', 'w+b');
$size = 11 * 1024 * 1024;
$events = [];
$service = new AtlasUpload(
    static fn() => 201,
    static fn() => ['directory'=>true],
    static function () { throw new LogicException('Expected chunked upload'); },
    static function ($path,$stream,$total,$report) use ($history) {
        $report(1024,$total);
        $row = $history->recent(1)[0];
        if ((int)$row['sent'] !== 1024 || $row['state'] !== 'pending') {
            throw new LogicException('Progress not persisted');
        }
        $report($total,$total);
        return ['bytes'=>$total];
    },
    $history
);
$result = $service->save('private','Anatomia','video.mp4',$source,$size,
    static function ($sent,$total) use (&$events) { $events[] = [$sent,$total]; });
$row = $history->recent(1)[0];
if ($row['id'] !== $result['history_id'] || $row['state'] !== 'complete'
    || (int)$row['sent'] !== $size || $events !== [[1024,$size],[$size,$size]]
    || isset($result['progress_warning'])) {
    throw new LogicException('Invalid completed transfer');
}
$failed = new AtlasUpload(
    static fn() => 201, static fn() => [], static fn() => 201,
    static function ($path,$stream,$total,$report) {
        $report(2048,$total);
        throw new RuntimeException('Simulated network failure');
    }, $history
);
try {
    $failed->save('private','Anatomia','failed.mp4',$source,$size);
    throw new LogicException('Expected network failure');
} catch (RuntimeException $e) {
    if ($e->getMessage() !== 'Simulated network failure') { throw $e; }
}
$rows = array_column($history->recent(), null, 'path');
$row = $rows['Anatomia/Filmy/failed.mp4'];
if ($row['state'] !== 'failed' || (int)$row['sent'] !== 2048) {
    throw new LogicException('Failed transfer lost progress');
}
fclose($source);
echo "Atlas progress tests passed\n";
