<?php
declare(strict_types=1);
use NextGpt\{ServerRegistry,CredentialStore,MasterKeyProvider};
require_once __DIR__.'/ServerRegistry.php';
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
                $registry->put($argv[2]??'',$argv[3]??'',$config);
                echo "Profile saved\n"; break;
            default: throw new InvalidArgumentException('Usage: manage-profiles.php list | put ID LABEL < config.json');
        }
    } finally {flock($lock,LOCK_UN);fclose($lock);}
} catch(Throwable $e) {fwrite(STDERR,"Profile operation failed\n");exit(1);}
