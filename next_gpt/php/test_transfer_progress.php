<?php
declare(strict_types=1);
require_once __DIR__ . '/TransferHistory.php';
use NextGpt\TransferHistory;
$h = new TransferHistory(new PDO('sqlite::memory:'));
$id = $h->begin('private','Anatomia/Filmy/a.mp4',100);
$check = static function (int $sent) use ($h): void {
    if ((int)$h->recent()[0]['sent'] !== $sent) {
        throw new LogicException('Incorrect persisted progress');
    }
};
$check(0);
$h->progress($id,40);
$check(40);
$h->progress($id,40);
foreach ([20,101,-1] as $invalid) {
    try {
        $h->progress($id,$invalid);
        throw new LogicException('Invalid progress accepted');
    } catch (RuntimeException|InvalidArgumentException $e) {}
}
$check(40);
$h->progress($id,90);
$check(90);
$h->finish($id,true);
$check(100);
try {
    $h->progress($id,100);
    throw new LogicException('Completed transfer changed');
} catch (RuntimeException $e) {}
echo "Transfer progress tests passed\n";
