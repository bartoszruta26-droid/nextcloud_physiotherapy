<?php
declare(strict_types=1);
require_once __DIR__ . '/AtlasUpload.php';
use NextGpt\{AtlasUpload,ChunkReader};
$source = fopen('php://temp','w+b');
$limit = ChunkReader::DEFAULT_SIZE;
$calls = [];
$progress = static function ($sent,$total) use (&$calls) { $calls[] = 'progress'; };
$service = new AtlasUpload(
    static function () use (&$calls) { $calls[] = 'mkdir'; },
    static function () { throw new LogicException('Unexpected stat'); },
    static function () use (&$calls) { $calls[] = 'direct'; return 201; },
    static function ($path,$stream,$size,$callback) use (&$calls) {
        $calls[] = 'chunked';
        $callback($size,$size);
        return ['bytes'=>$size];
    }
);
try {
    foreach ([['private','a.mp4',$limit,'direct'],['private','a.mp4',$limit+1,'chunked'],['public','a.mp4',$limit+1,'direct'],['private','a.png',$limit+1,'direct']] as [$scope,$name,$size,$mode]) {
        $calls = [];
        $result = $service->save($scope,'Anatomia',$name,$source,$size,$progress);
        $expected = ['mkdir','mkdir',$mode];
        if ($mode === 'chunked') { $expected[] = 'progress'; }
        if ($calls !== $expected || ($mode === 'chunked' ? ($result['transfer']['bytes'] ?? null) !== $size : ($result['status'] ?? null) !== 201)) {
            throw new LogicException('Wrong upload routing');
        }
    }
    $calls = [];
    try {
        $service->save('private','Anatomia','a.mp4',$source,ChunkReader::MAX_LENGTH+1);
        throw new LogicException('Oversized upload accepted');
    } catch (InvalidArgumentException $e) {}
    if ($calls !== []) { throw new LogicException('Oversized upload caused side effects'); }
} finally { fclose($source); }
echo "Atlas routing tests passed\n";
