<?php
declare(strict_types=1);
require_once __DIR__ . '/AtlasUpload.php';
use NextGpt\AtlasUpload;
$source = fopen('php://temp','w+b');
fwrite($source,'abc');
rewind($source);
$calls = [];
$service = new AtlasUpload(
    static function ($scope,$path) use (&$calls) {
        $calls[] = [$scope,$path];
        throw new RuntimeException('Exists',405);
    },
    static fn($scope,$path) => ['directory'=>true],
    static function ($scope,$path,$stream,$size) use (&$calls) {
        $calls[] = [$scope,$path,stream_get_contents($stream),$size];
        return 201;
    }
);
$result = $service->save('private','Anatomia','a.md',$source,3);
if ($result !== ['path'=>'Anatomia/Opisy/a.md','category'=>'Opisy','status'=>201]
    || $calls !== [['private','Anatomia'],['private','Anatomia/Opisy'],['private','Anatomia/Opisy/a.md','abc',3]]) {
    throw new LogicException('Invalid upload sequence');
}
$service = new AtlasUpload(
    static function () { throw new RuntimeException('Exists',405); },
    static fn() => ['directory'=>false],
    static function () { throw new LogicException('Upload must not run'); }
);
try {
    $service->save('public','Anatomia','a.md',$source,3);
    throw new LogicException('Expected directory conflict');
} catch (RuntimeException $e) {
    if ($e->getMessage() !== 'Atlas folder conflicts with existing file') { throw $e; }
}
fclose($source);
echo "Atlas upload tests passed\n";
