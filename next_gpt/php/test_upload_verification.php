<?php
declare(strict_types=1);
namespace NextGpt;
require_once __DIR__.'/AtlasUpload.php';

function curl_init($url) { return (object)['url'=>$url]; }
function curl_setopt_array($ch,$options) { $ch->options=$options; return true; }
function curl_getinfo($ch,$key) { return $ch->status; }
function curl_close($ch) {}
function curl_exec($ch) {
    global $stored, $mode, $reads;
    $o=$ch->options;
    $ch->status=201;
    if (isset($o[CURLOPT_UPLOAD])) {
        $stored='';
        while (($part=$o[CURLOPT_READFUNCTION]($ch,$o[CURLOPT_INFILE],3))!=='') $stored.=$part;
    } elseif (!isset($o[CURLOPT_CUSTOMREQUEST])) {
        ++$reads;
        $ch->status=$mode==='unverified'?403:200;
        $copy=$mode==='mismatch'?str_repeat('x',strlen($stored)):$stored;
        $o[CURLOPT_WRITEFUNCTION]($ch,$copy);
    }
    return true;
}
function expectUpload(bool $ok): void {
    if (!$ok) throw new \LogicException('Unexpected verification result');
}
$client=new WebDavClient(['NC_URL'=>'https://cloud.example.test','NC_LOGIN'=>'user',
    'NC_PASSWORD'=>'fixture','NC_FOLDER'=>'Atlas','NC_SHARE_TOKEN'=>'share']);
$history=new TransferHistory(new \PDO('sqlite::memory:'));
$service=AtlasUpload::fromClient($client,null,$history);
$original="ćwiczenie\0test";
$reads=0;
foreach (['complete','mismatch','unverified','public'] as $mode) {
    $stream=fopen('php://temp','w+b');
    fwrite($stream,$original);
    rewind($stream);
    $name=$mode.'.png';
    try {
        $out=$service->save($mode==='public'?'public':'private','Anatomia',$name,$stream,strlen($original));
        expectUpload(in_array($mode,['public','complete'],true));
        expectUpload($out['sha256']===hash('sha256',$original));
        expectUpload($out['verification']===($mode==='public'?'skipped_public':'verified'));
    } catch (\RuntimeException $e) {
        expectUpload(in_array($mode,['mismatch','unverified'],true));
    }
    fclose($stream);
    $rows=array_values(array_filter($history->recent(),fn($r)=>basename($r['path'])===$name));
    expectUpload(count($rows)===1 && $rows[0]['state']===($mode==='public'?'complete':$mode));
}
expectUpload($reads===3);
$video=new AtlasUpload(fn()=>201,fn()=>[],fn()=>throw new \LogicException(),
    fn()=>['sha256'=>hash('sha256','video')],$history,
    fn($scope,$path,$digest)=>['matches'=>$digest===hash('sha256','video'),'bytes'=>11000000]);
$stream=fopen('php://temp','w+b');
$out=$video->save('private','Anatomia','film.mp4',$stream,11000000);
expectUpload($out['verification']==='verified');
fclose($stream);
echo "Upload verification passed\n";
