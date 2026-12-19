<?php
declare(strict_types=1);
use NextGpt\{McpServer,ActionRouter,MediaGateway,CredentialStore,MasterKeyProvider,TransferHistory,PublicationQueue,MediaIndex};
require_once dirname(__DIR__).'/McpServer.php';
require_once dirname(__DIR__).'/WorkspaceFactory.php';
header('Cache-Control: no-store');
header('Content-Type: application/json; charset=utf-8');
try {
    require_once dirname(__DIR__).'/ProfileAccess.php';
    $auth=$_SERVER['HTTP_AUTHORIZATION']??'';
    $access=NextGpt\ProfileAccess::authenticate($auth,$_GET['profile']??null);
    if ($access===null) {
        header('WWW-Authenticate: Bearer');
        http_response_code(401); exit;
    }
    if (isset($_SERVER['HTTP_ORIGIN'])) {
        $origin=getenv('NEXT_GPT_ALLOWED_ORIGIN');
        if (!is_string($origin)||$origin!==$_SERVER['HTTP_ORIGIN']) {http_response_code(403);exit;}
    }
    if (($_SERVER['REQUEST_METHOD']??'')!=='POST') {header('Allow: POST');http_response_code(405);exit;}
    $dir=getenv('NEXT_GPT_DATA_DIR');
    if (!is_string($dir)||!is_dir($dir)||is_link($dir)||(fileperms($dir)&0077)!==0) throw new RuntimeException('Invalid data directory');
    umask(0077);
    $raw=file_get_contents('php://input',false,null,0,2097153);
    if ($raw===false||strlen($raw)>2097152) {http_response_code(413);exit;}
    $request=json_decode($raw,true,32,JSON_THROW_ON_ERROR);
    if (!is_array($request)||array_is_list($request)) {http_response_code(400);exit;}
    $profile=$access->profile;
    $token=$access->token;
    if($profile!==null) {
        if(!is_string($profile)) throw new InvalidArgumentException('Invalid profile');
        $registry=new NextGpt\ServerRegistry(new CredentialStore($dir.'/profiles.enc',MasterKeyProvider::fromEnvironment()));
        $root=$dir.'/workspaces';
        if(!is_dir($root)&&!mkdir($root,0700)&&!is_dir($root)) throw new RuntimeException('Cannot create workspace root');
        $router=(new NextGpt\WorkspaceFactory($registry,$root))->router($profile,$token);
    } else {
    $store=new CredentialStore($dir.'/settings.enc',MasterKeyProvider::fromEnvironment());
    $gateway=new MediaGateway($store->load(),new TransferHistory(new PDO('sqlite:'.$dir.'/transfers.sqlite')),new MediaIndex(new PDO('sqlite:'.$dir.'/media.sqlite')));
    $router=new ActionRouter($gateway,$token,new PublicationQueue(new PDO('sqlite:'.$dir.'/publication.sqlite')));
    }
    $schema=json_decode(file_get_contents(dirname(__DIR__).'/openapi.json'),true,32,JSON_THROW_ON_ERROR);
    $server=new McpServer($router,$auth,$access->filter($schema),$access);
    $response=$server->handle($request);
    if ($response===null) {http_response_code(202);exit;}
    echo json_encode($response,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE);
} catch (JsonException $e) {
    http_response_code(400);echo '{"jsonrpc":"2.0","id":null,"error":{"code":-32700,"message":"Parse error"}}';
} catch (Throwable $e) {
    http_response_code(500);echo '{"jsonrpc":"2.0","id":null,"error":{"code":-32603,"message":"Internal error"}}';
}
