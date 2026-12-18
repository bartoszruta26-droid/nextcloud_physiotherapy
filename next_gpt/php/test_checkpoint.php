<?php
declare(strict_types=1);
require_once __DIR__ . '/UploadCheckpoint.php';
use NextGpt\UploadCheckpoint;

$db = new PDO('sqlite::memory:');
$s = new UploadCheckpoint($db);
$id = str_repeat('a',32);
$key = hash('sha256','test source and destination');
$s->begin($id,$key,100);
$s->advance($id,$key,0,40);
$reopened = new UploadCheckpoint($db);
if ($reopened->load($id,$key)['sent'] !== 40 || $reopened->load($id,str_repeat('b',64)) !== null) {
    throw new RuntimeException('Checkpoint isolation failed');
}
foreach ([[0,50],[40,101]] as [$previous,$next]) {
    try {
        $s->advance($id,$key,$previous,$next);
        throw new LogicException('Expected conflict');
    } catch (RuntimeException $e) {
        if ($e->getMessage() !== 'Checkpoint conflict') { throw $e; }
    }
}
$s->advance($id,$key,40,100);
$s->remove($id,$key);
if ($s->load($id,$key) !== null) { throw new RuntimeException('Removal failed'); }
echo "Checkpoint tests passed\n";
