<?php
declare(strict_types=1);
require_once __DIR__.'/MediaIndex.php';
use NextGpt\{MediaIndex,WebDavDestination};
$db = new PDO('sqlite::memory:');
$index = new MediaIndex($db);
$config = ['NC_URL'=>'https://cloud.example.org','NC_LOGIN'=>'user','NC_PASSWORD'=>'first',
    'NC_FOLDER'=>'Atlas','NC_SHARE_TOKEN'=>'share','NC_SHARE_PASSWORD'=>'old'];
foreach (['private','public'] as $scope) {
    $target = WebDavDestination::resolve($config,$scope);
    $legacy = hash('sha256',$target['url']."\0".$target['headers']['Authorization']);
    $db->prepare("INSERT INTO media_index VALUES(?,?,'file','file',NULL,4,0,NULL,1)")->execute([$legacy,$scope]);
    $db->prepare("INSERT INTO atlas_locations VALUES(?,'123','file')")->execute([$legacy]);
    $db->prepare("INSERT INTO atlas_media(destination,path,etag,exercise,structure,author,license,approved)
        VALUES(?,'file','etag','ex','id','demo','CC0',123),(?,'draft','v2','ex','id','demo','CC0',NULL)")
        ->execute([$legacy,$legacy]);
    $key = $index->destination($config,$scope);
    $new = ['NC_PASSWORD'=>'second','NC_SHARE_PASSWORD'=>'new']+$config;
    if ($index->destination($new,$scope)!==$key || $index->destination($config,$scope)!==$key
        || count($index->pending($key))!==1 || count($index->search($key,$scope,'file'))!==1) {
        throw new Exception('Rotation lost records');
    }
    foreach (['atlas_locations','atlas_media WHERE approved=123'] as $table) {
        $q = $db->prepare("SELECT COUNT(*) FROM (SELECT destination FROM $table) WHERE destination=?" );
        $q->execute([$key]);
        if ((int)$q->fetchColumn()!==1) throw new Exception('Missing migrated row');
        $q->closeCursor();
    }
    foreach (['NC_URL',...($scope==='private'?['NC_LOGIN','NC_FOLDER']:['NC_SHARE_TOKEN'])] as $field) {
        if ($index->destination([$field=>$config[$field].'2']+$config,$scope)===$key) throw new Exception('Cross destination');
    }
    $db->prepare("INSERT INTO atlas_locations VALUES(?,'123','conflict')")->execute([$legacy]);
    $db->prepare("INSERT INTO atlas_media(destination,path,etag,exercise,structure,author,license)
        VALUES(?,'pending','e','ex','id','demo','CC0')")->execute([$legacy]);
    try {
        $index->destination($config,$scope);
        throw new Exception('Collision accepted');
    } catch (PDOException $expected) {}
    if ($db->inTransaction() || count($index->pending($legacy))!==1) throw new Exception('Partial migration');
}
echo "Catalog rotation tests passed\n";
