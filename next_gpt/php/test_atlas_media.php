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
    $pinned = fn($version,$after=0)=>$index->catalog($dest,'ex1','',$stat,$after,$version);
    $first = $pinned('latest');
    $version = $first['setVersion'];
    checkMedia(strlen($version)===64 && !$first['restart'] && $first['entries']===$page['entries']);
    $draft(22);
    checkMedia($pinned($version,$first['next'])['entries']===$last['entries']);
    $denied=$index->catalog($dest,'ex1','',fn()=>throw new RuntimeException(),0,$version);
    checkMedia(!$denied['restart'] && !$denied['entries'] && $denied['unavailable']===20);
    $db->exec('UPDATE atlas_media SET approved=2 WHERE approved IS NULL');
    $stale=$index->catalog($dest,'ex1','',fn()=>throw new LogicException('Unexpected DAV'),$first['next'],$version);
    checkMedia($stale['restart'] && !$stale['entries'] && $stale['next']===null);
    checkMedia($pinned('latest')['setVersion']===$stale['setVersion']);
    checkMedia($index->catalog($dest,'','FMA:1',$stat,0,$stale['setVersion'])['restart']);
    $audit=fn($lookup)=>$index->coverage($dest,'ex1','FMA:1',$lookup);
    $report=$audit($stat);
    checkMedia($report['checked']===1 && $report['states']['image']==='available');
    checkMedia($report['states']['audio']==='missing');
    $limited=$audit(fn()=>throw new RuntimeException());
    checkMedia($limited['checked']===20 && $limited['truncated'] && $limited['states']['image']==='unknown');
    foreach (['voice.MP3','track.vtt','film.mp4','note.md'] as $name) {
        $path=NextGpt\AtlasCatalog::plan('Ćwiczenia',$name)['path'];
        $index->draft($dest,$path,'ex2','','Autor','CC0',$stat);
    }
    $coverage=fn($lookup)=>$index->coverage($dest,'ex2','',$lookup)['states'];
    checkMedia($coverage($stat)['audio']==='missing');
    $db->exec("UPDATE atlas_media SET approved=1 WHERE exercise='ex2'");
    $states=$coverage($stat);
    checkMedia($states['image']==='missing' && count(array_keys($states,'available',true))===4);
    checkMedia($coverage(fn()=>['etag'=>'v2','directory'=>false])['captions']==='changed');
    checkMedia($coverage(fn()=>throw new RuntimeException())['text']==='unknown');
    checkMedia($index->coverage(str_repeat('b',64),'ex2','',$stat)['checked']===0);
    echo "Atlas media passed\n";
} finally {
    unlink($dir.'/media.sqlite');
    rmdir($dir);
}
