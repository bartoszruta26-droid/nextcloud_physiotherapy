<?php
declare(strict_types=1);
use NextGpt\{MediaIndex,WebDavListing};
require_once __DIR__.'/MediaIndex.php';
require_once __DIR__.'/WebDavListing.php';
function identityCheck(bool $ok): void {
    if (!$ok) throw new LogicException('File identity check failed');
}
$xml='<d:multistatus xmlns:d="DAV:" xmlns:o="http://owncloud.org/ns"><d:response>
<d:href>/Anatomia/Obrazy/nowy%20plik.png</d:href><d:propstat><d:prop>
<o:fileid>42</o:fileid><d:getetag>v1</d:getetag></d:prop>
<d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response></d:multistatus>';
$file=WebDavListing::parse($xml)[0];
identityCheck($file['fileId']==='42' && $file['name']==='nowy plik.png');
$db=new PDO('sqlite::memory:');
$db->exec('CREATE TABLE atlas_media (revision INTEGER PRIMARY KEY AUTOINCREMENT,
 destination TEXT,path TEXT,etag TEXT,exercise TEXT,structure TEXT,author TEXT,license TEXT,approved INTEGER)');
$index=new MediaIndex($db);
$index=new MediaIndex($db);
$dest=str_repeat('a',64);
$root='Anatomia/Obrazy';
$old=$root.'/old.png';
$new=$root.'/nowy plik.png';
$index->draft($dest,$old,'ex1','','Author','CC0',fn()=>$file);
$db->exec('UPDATE atlas_media SET approved=1');
$read=fn($stat)=>$index->catalog($dest,'ex1','',$stat)['entries'];
$replacement=fn()=>['fileId'=>'43']+$file;
identityCheck($read($replacement)===[]);
identityCheck($index->coverage($dest,'ex1','',$replacement)['states']['image']==='changed');
$index->renamed($dest,$old,$root.'/first.png');
identityCheck($read(fn()=>$file)[0]['path']===$root.'/first.png');
$index->scan($dest,'private',$root,fn()=>[$file]);
$live=fn($scope,$path)=>$path===$new?$file:throw new RuntimeException();
identityCheck($read($live)[0]['path']===$new);
identityCheck($index->coverage($dest,'ex1','',$live)['states']['image']==='available');
identityCheck($read(fn()=>['etag'=>'v2']+$file)===[]);
$index->renamed($dest,$new,'Other/private.png');
identityCheck($read($live)===[]);
echo "File identity passed\n";
