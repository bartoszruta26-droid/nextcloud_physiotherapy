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
$base = ['profile'=>'writer','rights'=>['read','write','move','edit','history','catalog','draft']];
foreach ([null, [], ['private'=>['read'=>['']]], ['public'=>['write'=>['A/../B']]],
          ['private'=>['other'=>['A']]], ['private'=>['read'=>'A']]] as $bad) {
    accessCheck($configure($base+['folders'=>$bad])===null);
}
$folder = $configure($base+['folders'=>[
    'private'=>['read'=>['Anatomia/Opisy','Źródła'],'write'=>['Anatomia/Opisy','Ćwiczenia/Filmy']],
    'public'=>['write'=>['Anatomia/Obrazy']]
]]);
foreach (['history','searchMedia','indexMedia','atlasMedia','draftMedia','mediaCoverage','batchStatus','binaryStatus'] as $op) {
    accessCheck(!$folder->allows($op));
}
foreach (['', 'Anatomia','Anatomia/Opisy2','Anatomia/Opisy/../X','Anatomia/Opisy/%2f','Anatomia/Opisy//X',[]] as $path) {
    accessCheck(!$folder->permits('browse', ['path'=>$path]));
}
accessCheck($folder->permits('browse',['path'=>'Anatomia/Opisy']));
$copy = ['path'=>'Źródła/a','destination'=>'Anatomia/Opisy/a'];
accessCheck($folder->permits('copyResource',$copy));
accessCheck(!$folder->permits('moveResource',$copy));
accessCheck(!$folder->permits('copyResource',['destination'=>'Źródła/b']+$copy));
accessCheck($folder->permits('moveResource',['path'=>'Anatomia/Opisy/b']+$copy));
accessCheck(!$folder->permits('updateText',$copy));
accessCheck($folder->permits('updateText',['path'=>'Anatomia/Opisy/a.txt']));
$item = ['scope'=>'private','atlas'=>'Anatomia','name'=>'a.txt'];
$image = ['scope'=>'public','atlas'=>'Anatomia','name'=>'a.png'];
accessCheck($folder->permits('enqueueBatch',['items'=>[$item,$item]]));
accessCheck(!$folder->permits('enqueueBatch',['items'=>[$item,['atlas'=>'Ćwiczenia']+$item]]));
foreach (['upload','enqueueBinary'] as $op) {
    accessCheck($folder->permits($op,$image));
    accessCheck(!$folder->permits($op,['scope'=>'private','path'=>'Anatomia/Opisy/a']+$image));
}
echo "Profile access passed\n";
