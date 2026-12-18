<?php
declare(strict_types=1);
use NextGpt\MediaIndex;
require_once __DIR__.'/MediaIndex.php';

function checkMedia(bool $ok): void {
    if (!$ok) throw new LogicException('Atlas catalog assertion failed');
}
umask(0077);
$dir=sys_get_temp_dir().'/atlas-'.bin2hex(random_bytes(12));
mkdir($dir,0700);
putenv('NEXT_GPT_DATA_DIR='.$dir);
try {
    $db=new PDO('sqlite:'.$dir.'/media.sqlite');
    $index=new MediaIndex($db);
    $dest=str_repeat('a',64);
    $stat=fn()=>['etag'=>'v1','directory'=>false];
    $draft=fn($n)=>$index->draft($dest,"Anatomia/Obrazy/$n.png",'ex1','FMA:1','Autor','CC0',$stat);
    $query=fn()=>$index->catalog($dest,'ex1','',$stat);
    $draft(1);
    checkMedia($query()['entries']===[]);
    $cmd=escapeshellarg(PHP_BINARY).' '.escapeshellarg(__DIR__.'/review-media.php').' 1';
    $digest=exec($cmd);
    exec($cmd.' wrong 2>&1',$lines,$code);
    checkMedia($code!==0 && $query()['entries']===[]);
    exec($cmd.' '.escapeshellarg($digest),$lines,$code);
    checkMedia($code===0 && count($query()['entries'])===1);
    checkMedia($index->catalog($dest,'','FMA:1',$stat)['entries'][0]['author']==='Autor');
    checkMedia($index->catalog($dest,'ex1','FMA:2',$stat)['entries']===[]);
    checkMedia($index->catalog(str_repeat('b',64),'ex1','',$stat)['entries']===[]);
    foreach ([fn()=>['etag'=>'v2','directory'=>false],fn()=>throw new RuntimeException()] as $failed) {
        $result=$index->catalog($dest,'ex1','',$failed);
        checkMedia($result['entries']===[] && $result['unavailable']===1);
    }
    $draft(1);
    checkMedia($query()['entries'][0]['revision']===1);
    for ($i=2;$i<=21;++$i) $draft($i);
    $db->exec('UPDATE atlas_media SET approved=1');
    $page=$query();
    checkMedia(count($page['entries'])===20 && $page['entries'][0]['revision']===2);
    $last=$index->catalog($dest,'ex1','',$stat,$page['next']);
    checkMedia(count($last['entries'])===1 && $last['next']===null);
    echo "Atlas media passed\n";
} finally {
    unlink($dir.'/media.sqlite');
    rmdir($dir);
}
