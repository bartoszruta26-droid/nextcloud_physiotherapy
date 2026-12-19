<?php
declare(strict_types=1);
require_once __DIR__.'/ProfileAccess.php';
require_once __DIR__.'/ActionRouter.php';
use NextGpt\{ProfileAccess,MediaGateway,ActionRouter,TransferHistory};
$token = bin2hex(random_bytes(24));
$header = 'Bearer '.$token;
foreach ([[],['read','write'],['edit'],['read','edit'],['write','edit'],['read','write','edit']] as $rights) {
    putenv('NEXT_GPT_CLIENTS='.json_encode([hash('sha256',$token)=>['profile'=>'atlas','rights'=>$rights]]));
    $access = ProfileAccess::authenticate($header,null);
    if (!$access || $access->allows('updateText') !== (count($rights)===3)) throw new Exception('Edit policy');
}
putenv('NEXT_GPT_CLIENTS');
putenv('NEXT_GPT_API_TOKEN='.$token);
if (ProfileAccess::authenticate($header,null)->allows('updateText')) throw new Exception('Legacy edit');
$router = new ActionRouter(new MediaGateway([],new TransferHistory(new PDO('sqlite::memory:'))),$token);
$valid = ['baseSha256'=>str_repeat('a',64),'path'=>'note.txt','text'=>'new','confirm'=>true,'etag'=>'"abc"'];
foreach ([['baseSha256'=>'bad'],['scope'=>'public'],['text'=>null],['text'=>str_repeat('a',65537)],['confirm'=>1],
    ['etag'=>'*'],['etag'=>'W/"abc"'],['etag'=>"\"abc\"\r\nX: a"],['path'=>'video.mp4']] as $change) {
    try {
        $router->dispatch($header,'updateText',$change+$valid);
        throw new Exception('Unexpected edit');
    } catch (InvalidArgumentException $expected) {
        if ($expected->getMessage()==='Invalid Nextcloud URL') throw $expected;
    }
}
echo "Document edit tests passed\n";
