<?php
declare(strict_types=1);
use NextGpt\ProfileAccess;
require_once __DIR__.'/ProfileAccess.php';
function accessCheck(bool $ok): void {
    if (!$ok) throw new LogicException('Profile authorization failed');
}
$old=bin2hex(random_bytes(32));
putenv('NEXT_GPT_API_TOKEN='.$old);
putenv('NEXT_GPT_CLIENTS');
accessCheck(ProfileAccess::authenticate('Bearer '.$old,null)?->profile===null);
accessCheck(ProfileAccess::authenticate('Bearer '.$old,'other')===null);
$clients=[];
foreach (['atlas'=>['catalog'],'writer'=>['write'],'editor'=>['read','write'],'admin'=>['read','write','move'],'invalid'=>['all']] as $id=>$rights) {
    $tokens[$id]=bin2hex(random_bytes(32));
    $clients[hash('sha256',$tokens[$id])]=['profile'=>$id,'rights'=>$rights];
}
putenv('NEXT_GPT_CLIENTS='.json_encode($clients));
$get=fn($id,$profile=null)=>ProfileAccess::authenticate('Bearer '.$tokens[$id],$profile);
accessCheck(ProfileAccess::authenticate('Bearer '.$old,null)===null);
accessCheck($get('invalid')===null && $get('atlas','writer')===null && $get('atlas',[])===null);
$atlas=$get('atlas');
accessCheck($atlas->profile==='atlas' && !$atlas->allows('readText') && !$atlas->allows('history'));
$schema=$atlas->filter(json_decode(file_get_contents(__DIR__.'/openapi.json'),true));
accessCheck(count($schema['paths'])===2 && isset($schema['paths']['/index.php/atlasMedia'],$schema['paths']['/index.php/mediaCoverage']));
accessCheck($get('writer')->allows('upload') && !$get('writer')->allows('copyResource'));
accessCheck($get('editor')->allows('copyResource') && !$get('editor')->allows('moveResource'));
accessCheck($get('admin')->allows('moveResource') && !$get('admin')->allows('unknown'));
unset($clients[hash('sha256',$tokens['atlas'])]);
putenv('NEXT_GPT_CLIENTS='.json_encode($clients));
accessCheck($get('atlas')===null);
$grant = ['profile'=>'writer','rights'=>['read','write','catalog','history','edit'],'scopes'=>['public']];
$configure = function(array $entry) use ($tokens, $get) {
    putenv('NEXT_GPT_CLIENTS='.json_encode([hash('sha256',$tokens['writer'])=>$entry]));
    return $get('writer');
};
foreach ([null, [], ['unknown'], 'private', [false]] as $bad) {
    accessCheck($configure(['scopes'=>$bad]+$grant)===null);
}
foreach ([time(), time()-5, null, 'never'] as $bad) {
    accessCheck($configure(['expiresAt'=>$bad]+$grant)===null);
}
$limited = $configure(['expiresAt'=>time()+600]+$grant);
foreach (['history','batchStatus','binaryStatus','atlasMedia','updateText'] as $name) {
    accessCheck(!$limited->allows($name));
}
foreach (['browse','upload','enqueueBinary','publishText','copyResource'] as $name) {
    accessCheck(!$limited->permits($name, []));
    accessCheck($limited->permits($name, ['scope'=>'public']));
}
accessCheck($limited->permits('enqueueBatch',['items'=>[['scope'=>'public']]]));
accessCheck(!$limited->permits('enqueueBatch',['items'=>[['scope'=>'public'],['scope'=>'private']]]));
echo "Profile access passed\n";
