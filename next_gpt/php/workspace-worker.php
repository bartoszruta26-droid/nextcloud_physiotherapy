<?php
declare(strict_types=1);
use NextGpt\{ServerRegistry,CredentialStore,MasterKeyProvider,WorkspaceFactory,PublicationWorker};
require_once __DIR__.'/WorkspaceFactory.php';
require_once __DIR__.'/PublicationWorker.php';
if(PHP_SAPI!=='cli') {http_response_code(404);exit;}
umask(0077);
$dir=getenv('NEXT_GPT_DATA_DIR');
if(!is_string($dir)||!is_dir($dir)||is_link($dir)||(fileperms($dir)&0077)!==0) throw new RuntimeException('Private data directory required');
$registry=new ServerRegistry(new CredentialStore($dir.'/profiles.enc',MasterKeyProvider::fromEnvironment()));
$root=$dir.'/workspaces';
if(!is_dir($root)&&!mkdir($root,0700)&&!is_dir($root)) throw new RuntimeException('Cannot create workspace root');
$factory=new WorkspaceFactory($registry,$root);
$failed=false;
foreach($registry->list() as $profile) {
    if(isset($argv[1])&&$argv[1]!==$profile['id']) continue;
    try {
        $workspace=$factory->open($profile['id']);
        $worker=new PublicationWorker($workspace['queue'],$workspace['gateway']->text(...));
        echo $profile['id'].': '.$worker->run()." text jobs processed\n";
        echo $profile['id'].': '.$workspace['binary']->run($workspace['gateway']->publish(...))." binary jobs processed\n";
    } catch(Throwable $e) {
        $failed=true;
        fwrite(STDERR,$profile['id'].": worker failed\n");
    }
}
exit($failed?1:0);
