<?php
declare(strict_types=1);
require_once __DIR__ . '/ChunkedUpload.php';
use NextGpt\ChunkedUpload;
$cfg = ['NC_URL'=>'https://cloud.example.test','NC_LOGIN'=>'alice','NC_PASSWORD'=>'test','NC_FOLDER'=>'Atlas'];
$source = fopen('php://temp','w+b');
fwrite($source,'abc');
rewind($source);
$calls = [];
$u = new ChunkedUpload($cfg, static function ($method,$url,$headers,$data) use (&$calls) {
    $calls[] = [$method,$url,$headers,$data];
});
$result = $u->upload('a.mp4',$source,3);
if (array_column($calls,0) !== ['MKCOL','PUT','MOVE'] || $calls[1][3] !== 'abc'
    || $calls[2][2]['Overwrite'] !== 'F' || $result['sha256'] !== hash('sha256','abc')) {
    throw new RuntimeException('Unexpected upload sequence');
}
rewind($source);
$calls = [];
try {
    $u->upload('a.mp4',$source,4);
    throw new LogicException('Expected truncated stream failure');
} catch (RuntimeException $e) {
    if (array_column($calls,0) !== ['MKCOL','DELETE']) {
        throw new RuntimeException('Expected staging cleanup');
    }
}
fclose($source);
echo "Chunk upload tests passed\n";
