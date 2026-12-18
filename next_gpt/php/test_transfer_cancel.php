<?php
declare(strict_types=1);
require_once __DIR__ . '/TransferHistory.php';
$h = new NextGpt\TransferHistory(new PDO('sqlite::memory:'));
$id = $h->begin('private','video.mp4',100);
$h->progress($id,25);
$h->cancel($id);
$row = $h->find($id);
if ($row['state'] !== 'cancelled' || (int)$row['sent'] !== 25) {
    throw new LogicException('Cancellation lost state or progress');
}
foreach ([fn() => $h->cancel($id), fn() => $h->finish($id,true), fn() => $h->progress($id,50)] as $operation) {
    try {
        $operation();
        throw new LogicException('Terminal state modified');
    } catch (RuntimeException $expected) {}
}
echo "Cancellation tests passed\n";
