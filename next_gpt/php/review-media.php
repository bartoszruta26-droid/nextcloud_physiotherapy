<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit(1);
require_once __DIR__.'/MediaIndex.php';

$dir = getenv('NEXT_GPT_DATA_DIR');
if (!$dir || !is_dir($dir) || is_link($dir) || (fileperms($dir)&0077)
    || !is_file($dir.'/media.sqlite') || is_link($dir.'/media.sqlite')) {
    throw new RuntimeException('Private workspace required');
}
umask(0077);
$db = new PDO('sqlite:'.$dir.'/media.sqlite');
new NextGpt\MediaIndex($db);
$id = filter_var($argv[1]??null,FILTER_VALIDATE_INT);
if (!$id || $id<1 || $argc>3) throw new InvalidArgumentException('Expected revision and optional approval digest');
$q = $db->prepare('SELECT * FROM atlas_media WHERE revision=? AND approved IS NULL');
$q->execute([$id]);
$row = $q->fetch(PDO::FETCH_ASSOC);
$q->closeCursor();
if (!$row) throw new RuntimeException('Draft unavailable');
$json = json_encode($row, JSON_THROW_ON_ERROR | JSON_PRETTY_PRINT);
$digest = hash('sha256',$json);
if ($argc===2) {
    echo $json,PHP_EOL,$digest,PHP_EOL;
    exit;
}
if (!hash_equals($digest,$argv[2])) throw new RuntimeException('Review digest mismatch');
$q = $db->prepare('UPDATE atlas_media SET approved=? WHERE revision=? AND approved IS NULL');
$q->execute([time(),$id]);
if ($q->rowCount()!==1) throw new RuntimeException('Concurrent review');
echo "Approved\n";
