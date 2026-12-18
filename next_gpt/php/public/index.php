<?php
declare(strict_types=1);
use NextGpt\{ActionRouter,MediaGateway,CredentialStore,MasterKeyProvider,TransferHistory,PublicationQueue,MediaIndex};
require_once dirname(__DIR__).'/WorkspaceFactory.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
try {
    $token=getenv('NEXT_GPT_API_TOKEN');
    $dir=getenv('NEXT_GPT_DATA_DIR');
    $auth=$_SERVER['HTTP_AUTHORIZATION']??'';
    if(!is_string($token)||strlen($token)<32||!hash_equals('Bearer '.$token,$auth)) {
        http_response_code(401); echo '{"error":"unauthorized"}'; exit;
    }
    if(!is_string($dir)||!is_dir($dir)||is_link($dir)||(fileperms($dir)&0077)!==0) throw new RuntimeException('Invalid data directory');
    umask(0077);
    $profile=$_GET['profile']??null;
    if($profile!==null) {
        if(!is_string($profile)) throw new InvalidArgumentException('Invalid profile');
        $registry=new NextGpt\ServerRegistry(new CredentialStore($dir.'/profiles.enc',MasterKeyProvider::fromEnvironment()));
        $root=$dir.'/workspaces';
        if(!is_dir($root)&&!mkdir($root,0700)&&!is_dir($root)) throw new RuntimeException('Cannot create workspace root');
        $router=(new NextGpt\WorkspaceFactory($registry,$root))->router($profile,$token);
    } else {
    $store=new CredentialStore($dir.'/settings.enc',MasterKeyProvider::fromEnvironment());
    $db=new PDO('sqlite:'.$dir.'/transfers.sqlite');
    $router=new ActionRouter(new MediaGateway($store->load(),new TransferHistory($db),new MediaIndex(new PDO('sqlite:'.$dir.'/media.sqlite'))),$token,new PublicationQueue(new PDO('sqlite:'.$dir.'/publication.sqlite')));
    }
    if(($_SERVER['REQUEST_METHOD']??'')!=='POST') {http_response_code(405);echo '{"error":"method"}';exit;}
    $action=$_GET['action']??ltrim($_SERVER['PATH_INFO']??'', '/');
    if(in_array($action,['upload','enqueueBinary'],true)) {
        $file=$_FILES['file']??null;
        if(!is_array($file)||$file['error']!==UPLOAD_ERR_OK||!is_uploaded_file($file['tmp_name'])) throw new InvalidArgumentException('Invalid upload');
        $stream=fopen($file['tmp_name'],'rb');
        if($stream===false) throw new RuntimeException('Cannot open upload');
        try {$result=$action==='enqueueBinary'?$router->enqueueBinary($auth,$_POST,$stream,(int)$file['size']):$router->upload($auth,$_POST,$stream,(int)$file['size']);} finally {fclose($stream);}
    } else {
        $raw=file_get_contents('php://input',false,null,0,2097153);
        if($raw===false||strlen($raw)>2097152) throw new InvalidArgumentException('Invalid body');
        $input=json_decode($raw,true,32,JSON_THROW_ON_ERROR);
        if(!is_array($input)||!is_string($action)) throw new InvalidArgumentException('Invalid request');
        $result=$router->dispatch($auth,$action,$input);
    }
    echo json_encode($result,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE);
} catch(InvalidArgumentException|JsonException $e) {
    http_response_code(400); echo '{"error":"invalid_request"}';
} catch(Throwable $e) {
    http_response_code(500); echo '{"error":"operation_failed"}';
}
