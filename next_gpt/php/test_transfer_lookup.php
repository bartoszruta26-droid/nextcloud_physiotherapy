<?php
declare(strict_types=1);
require_once __DIR__ . '/TransferHistory.php';
$h = new NextGpt\TransferHistory(new PDO('sqlite::memory:'));
$id = $h->begin('private','Anatomia/Filmy/a.mp4',100);
$h->progress($id,40);
$row = $h->find($id);
if ($row['state'] !== 'pending' || (int)$row['sent'] !== 40) {
    throw new LogicException('Incorrect pending status');
}
$h->finish($id,true);
$row = $h->find($id);
if ($row['state'] !== 'complete' || (int)$row['sent'] !== 100) {
    throw new LogicException('Incorrect completed status');
}
if ($h->find(str_repeat('0',32)) !== null) {
    throw new LogicException('Unknown transfer returned');
}
try {
    $h->find('invalid');
    throw new LogicException('Invalid identifier accepted');
} catch (InvalidArgumentException $expected) {}
echo "Transfer lookup tests passed\n";
