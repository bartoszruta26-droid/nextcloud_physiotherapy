<?php
declare(strict_types=1);
namespace NextGpt;
require_once __DIR__.'/McpServer.php';
require_once __DIR__.'/TransferHistory.php';

// Exercise real request options and streaming callbacks without network access.
function curl_init($url) { return (object)['url'=>$url]; }
function curl_setopt_array($ch,$options) { $ch->options=$options; return true; }
function curl_getinfo($ch,$key) { return $ch->status; }
function curl_close($ch) {}
function curl_exec($ch) {
    global $body, $status, $lastRequest;
    $lastRequest=$ch;
    $ch->status=($ch->options[CURLOPT_CUSTOMREQUEST]??'GET')==='MKCOL'?201:$status;
    foreach (str_split($body,7) as $block) {
        if ($ch->options[CURLOPT_WRITEFUNCTION]($ch,$block)!==strlen($block)) return false;
    }
    return true;
}
function ensure(bool $ok): void { if (!$ok) throw new \RuntimeException('File action assertion failed'); }
$config=['NC_URL'=>'https://cloud.example.test','NC_LOGIN'=>'alice','NC_PASSWORD'=>'fixture','NC_FOLDER'=>'Atlas'];
$gateway=new MediaGateway($config,new TransferHistory(new \PDO('sqlite::memory:')));
$token=str_repeat('a',32);
$router=new ActionRouter($gateway,$token);
$auth='Bearer '.$token;
$server=new McpServer($router,$auth,json_decode(file_get_contents(__DIR__.'/openapi.json'),true,32,JSON_THROW_ON_ERROR));
$call=fn($name,$args)=>$server->handle(['jsonrpc'=>'2.0','id'=>1,'method'=>'tools/call','params'=>['name'=>$name,'arguments'=>$args]])['result'];
$input=['path'=>'opis.txt'];
$status=200;
$body='Zażółć gęślą';
ensure(json_decode($call('readText',$input)['content'][0]['text'],true)['text']===$body);
ensure($router->dispatch($auth,'createFolder',['path'=>'media'])['created']);
$status=201;
$args=['path'=>'opis.txt','destination'=>'media/nowy opis.txt'];
foreach (['copy','move'] as $op) {
    $out=$call($op.'Resource',$args+['confirmMove'=>true]);
    ensure(json_decode($out['content'][0]['text'],true)['operation']===$op);
    ensure($lastRequest->options[CURLOPT_CUSTOMREQUEST]===strtoupper($op));
    $headers=$lastRequest->options[CURLOPT_HTTPHEADER];
    ensure(in_array('Overwrite: F',$headers,true));
    ensure(in_array('Destination: https://cloud.example.test/remote.php/dav/files/alice/Atlas/media/nowy%20opis.txt',$headers,true));
}
$lastRequest=null;
ensure($call('moveResource',$args)['isError']);
ensure($call('moveResource',$args+['confirmMove'=>'true'])['isError']);
foreach (['','opis.txt','opis.txt/sub','../outside'] as $dest) {
    ensure($call('copyResource',['destination'=>$dest]+$args)['isError']);
}
ensure($lastRequest===null);
foreach ([207,412,507] as $status) ensure($call('copyResource',$args)['isError']);
$status=200;
$body=str_repeat("\0abc",20000);
foreach ([hash('sha256',$body)=>true,str_repeat('0',64)=>false] as $digest=>$matches) {
    $out=json_decode($call('verifyFile',$input+['sha256'=>$digest])['content'][0]['text'],true);
    ensure($out['matches']===$matches && $out['bytes']===80000 && !isset($out['text']));
}
foreach (["a\0b","\xff",str_repeat('x',65537)] as $body) ensure($call('readText',$input)['isError']);
$body=str_repeat('x',65536);
ensure($router->dispatch($auth,'readText',$input)['bytes']===65536);
$status=206;
ensure($call('readText',$input)['isError']);
ensure($call('verifyFile',$input+['sha256'=>'bad'])['isError']);
try {
    $router->dispatch('','createFolder',['path'=>'media']);
    ensure(false);
} catch (\RuntimeException $e) { ensure($e->getCode()===401); }
echo "File actions passed\n";
