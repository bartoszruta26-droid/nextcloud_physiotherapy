<?php
declare(strict_types=1);
use NextGpt\ActionAttachment;
require_once __DIR__.'/ActionAttachment.php';

$ref = ['name'=>'source.PNG','download_link'=>'https://files.oaiusercontent.com/data?sig=temporary'];
$request = ['atlas'=>'Anatomia','name'=>'atlas.png','openaiFileIdRefs'=>[$ref]];
$count = 0;
$publish = static function ($fields,$stream,$size) use (&$count) {
    ++$count;
    if ($fields !== ['scope'=>'private','atlas'=>'Anatomia','name'=>'atlas.png']
        || $size !== 4 || stream_get_contents($stream) !== "a\0bc") throw new Exception('Bad staging');
    return ['ok'=>true];
};
$result = ActionAttachment::receive($request,$publish,static function ($url,$write) {
    $write("a\0");
    $write('bc');
    return 200;
});
if ($result !== ['ok'=>true]) throw new Exception('Missing result');
foreach (['http://files.oaiusercontent.com/x','https://files.oaiusercontent.com.evil.example/x',
    'https://files.oaiusercontent.com@localhost/x','https://files.oaiusercontent.com:444/x',
    'https://files.oaiusercontent.com\\@localhost/x'] as $url) {
    $invalid[] = [['download_link'=>$url]+$ref];
}
foreach ([...$invalid,[],[$ref,$ref],[['name'=>'x.mp4']+$ref],['file-id']] as $refs) {
    try {
        ActionAttachment::receive(['openaiFileIdRefs'=>$refs]+$request,$publish,
            static fn()=>throw new Exception('Unexpected network request'));
        throw new Exception('Accepted invalid input');
    } catch (InvalidArgumentException $expected) {}
}
foreach ([[302,'body'],[206,'part'],[200,''],[200,str_repeat('x',1048577)]] as [$status,$body]) {
    try {
        $test = ['name'=>'test.txt','openaiFileIdRefs'=>[['name'=>'x.txt']+$ref]]+$request;
        ActionAttachment::receive($test,$publish,static function ($url,$write) use ($status,$body) {
            $write($body);
            return $status;
        });
        throw new Exception('Accepted incomplete download');
    } catch (RuntimeException $expected) {}
}
if ($count !== 1) throw new Exception('Unexpected publication');
echo "Action attachment tests passed\n";
