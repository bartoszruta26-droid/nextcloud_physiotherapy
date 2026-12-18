<?php
declare(strict_types=1);
use NextGpt\{ServerRegistry,CredentialStore,MasterKeyProvider};
require_once __DIR__.'/WorkspaceFactory.php';
require_once __DIR__.'/MasterKeyProvider.php';
if(PHP_SAPI!=='cli') {http_response_code(404);exit;}
umask(0077);
try {
    $dir=getenv('NEXT_GPT_DATA_DIR');
    if(!is_string($dir)||!is_dir($dir)||is_link($dir)||(fileperms($dir)&0077)!==0) throw new RuntimeException('Private data directory required');
    $lock=fopen($dir.'/profiles.lock','c');
    if(!$lock||!flock($lock,LOCK_EX)) throw new RuntimeException('Cannot lock registry');
    try {
        $registry=new ServerRegistry(new CredentialStore($dir.'/profiles.enc',MasterKeyProvider::fromEnvironment()));
        switch($argv[1]??'') {
            case 'list': echo json_encode($registry->list(),JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE).PHP_EOL; break;
            case 'put':
                $raw=stream_get_contents(STDIN,1048577);
                if($raw===false||strlen($raw)>1048576) throw new InvalidArgumentException('Configuration too large');
                $config=json_decode($raw,true,32,JSON_THROW_ON_ERROR);
                if(!is_array($config)) throw new InvalidArgumentException('Invalid configuration');
                $id=$argv[2]??'';
                if (in_array($id,array_column($registry->list(),'id'),true) && is_dir($dir.'/workspaces')) {
                    $old=$registry->get($id);
                    foreach (['NC_URL','NC_LOGIN','NC_FOLDER','NC_SHARE_TOKEN'] as $field) {
                        if (($old[$field]??'')!==($config[$field]??'')) {
                            throw new InvalidArgumentException('New destination requires a new profile');
                        }
                    }
                    $index=(new NextGpt\WorkspaceFactory($registry,$dir.'/workspaces'))->open($id)['index'];
                    if (!empty($old['NC_LOGIN'])) $index->destination($old,'private');
                    if (!empty($old['NC_SHARE_TOKEN'])) $index->destination($old,'public');
                }
                $registry->put($argv[2]??'',$argv[3]??'',$config);
                echo "Profile saved\n"; break;
            default: throw new InvalidArgumentException('Usage: manage-profiles.php list | put ID LABEL < config.json');
        }
    } finally {flock($lock,LOCK_UN);fclose($lock);}
} catch(Throwable $e) {fwrite(STDERR,"Profile operation failed\n");exit(1);}
