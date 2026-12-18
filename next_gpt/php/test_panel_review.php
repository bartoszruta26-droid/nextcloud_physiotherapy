<?php
declare(strict_types=1);
require_once __DIR__.'/MediaIndex.php';
$index = new NextGpt\MediaIndex(new PDO('sqlite::memory:'));
$a = str_repeat('a',64);
$b = str_repeat('b',64);
$file = ['etag'=>'v1','directory'=>false,'fileId'=>'123'];
$stat = static fn()=> $file;
$draft = $index->draft($a,'Anatomia/Obrazy/test.png','exercise1','FMA:12','Demo','CC0',$stat);
$id = $draft['revision'];
if (count($index->pending($a))!==1 || $index->pending($b) || $index->pending($a,$id)
    || $index->catalog($a,'exercise1','',$stat)['entries']) throw new Exception('Draft isolation');
foreach ([[$b,$file],[$a,['etag'=>'v2']+$file],[$a,['fileId'=>'456']+$file],[$a,['directory'=>true]+$file]] as [$dest,$current]) {
    try {
        $index->approveRevision($dest,$id,static fn()=>$current);
        throw new Exception('Invalid review accepted');
    } catch (RuntimeException $expected) {}
}
$index->approveRevision($a,$id,$stat);
if ($index->pending($a) || count($index->catalog($a,'exercise1','',$stat)['entries'])!==1
    || count($index->catalog($a,'','FMA:12',$stat)['entries'])!==1) throw new Exception('Publication');
try {
    $index->approveRevision($a,$id,$stat);
    throw new Exception('Duplicate approval');
} catch (RuntimeException $expected) {}
echo "Panel review tests passed\n";
