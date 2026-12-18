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
    if ($calls !== [] || $e->getMessage() !== 'Incomplete chunk source') {
        throw new RuntimeException('Expected rejection before remote staging');
    }
}
rewind($source);
$calls = [];
$u = new ChunkedUpload($cfg, static function ($method,$url,$headers,$data) use (&$calls) {
    $calls[] = $method;
    if ($method === 'PUT') {
        throw new RuntimeException('Simulated network failure');
    }
});
try {
    $u->upload('a.mp4',$source,3);
    throw new LogicException('Expected transport failure');
} catch (RuntimeException $e) {
    if ($calls !== ['MKCOL','PUT','DELETE'] || $e->getMessage() !== 'Simulated network failure') {
        throw new RuntimeException('Expected staging cleanup after transport failure');
    }
}
rewind($source);
$calls = [];
$u = new ChunkedUpload($cfg, static function ($method) use (&$calls) {
    $calls[] = $method;
});
foreach ([true, false] as $early) {
    rewind($source);
    $calls = [];
    try {
        $u->upload('a.mp4', $source, 3, null, static function () use ($early, &$calls) {
            return $early || in_array('PUT', $calls, true);
        });
        throw new LogicException('Expected cancellation');
    } catch (\NextGpt\UploadCancelled $e) {
        if ($calls !== ($early ? [] : ['MKCOL', 'PUT', 'DELETE'])) {
            throw new LogicException('Unexpected cancellation sequence');
        }
    }
}
fclose($source);
echo "Chunk upload tests passed\n";
