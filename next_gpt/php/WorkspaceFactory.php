<?php
declare(strict_types=1);
namespace NextGpt;
require_once __DIR__.'/ServerRegistry.php';
require_once __DIR__.'/ActionRouter.php';
require_once __DIR__.'/BinaryPublicationQueue.php';

/** Isolates media indexes, transfer histories and queues by connection profile. */
require_once __DIR__.'/PublicationRecovery.php';
final class WorkspaceFactory {
    public function __construct(private ServerRegistry $registry,private string $root) {
        if(!is_dir($root)||is_link($root)||(fileperms($root)&0077)!==0) throw new \RuntimeException('Private workspace root required');
    }
    private function database(string $dir,string $name): \PDO {
        $path=$dir.'/'.$name.'.sqlite';
        if(is_link($path)) throw new \RuntimeException('Invalid database');
        $db=new \PDO('sqlite:'.$path);
        $db->setAttribute(\PDO::ATTR_ERRMODE,\PDO::ERRMODE_EXCEPTION);
        $db->exec('PRAGMA busy_timeout=5000');
        return $db;
    }
    public function open(string $id): array {
        $config=$this->registry->get($id);
        $dir=$this->root.'/'.$id;
        if(!is_dir($dir)&&!mkdir($dir,0700)&&!is_dir($dir)) throw new \RuntimeException('Cannot create workspace');
        if(is_link($dir)||(fileperms($dir)&0077)!==0) throw new \RuntimeException('Invalid workspace');
        $history=new TransferHistory($this->database($dir,'transfers'));
        $index=new MediaIndex($this->database($dir,'media'));
        $textDb=$this->database($dir,'publication');
        $binaryDb=$this->database($dir,'binary');
        $queue=new PublicationQueue($textDb);
        $recovery=new PublicationRecovery($textDb,$binaryDb,$dir.'/spool');
        return ['recovery'=>$recovery,'index'=>$index,'gateway'=>new MediaGateway($config,$history,$index),'queue'=>$queue,'binary'=>new BinaryPublicationQueue($binaryDb,$dir.'/spool')];
    }
    public function router(string $id,string $token): ActionRouter {
        $workspace=$this->open($id);
        return new ActionRouter($workspace['gateway'],$token,$workspace['queue'],$workspace['binary']);
    }
}
