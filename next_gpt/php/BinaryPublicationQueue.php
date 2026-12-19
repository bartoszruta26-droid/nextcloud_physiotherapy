<?php
declare(strict_types=1);
namespace NextGpt;
require_once __DIR__.'/AtlasCatalog.php';
final class BinaryPublicationQueue {
    public function __construct(private \PDO $db,private string $spool) {
        if(!is_dir($spool)&&!mkdir($spool,0700)&&!is_dir($spool)) throw new \RuntimeException('Spool unavailable');
        if(is_link($spool)||(fileperms($spool)&0077)!==0) throw new \RuntimeException('Private spool required');
        $db->setAttribute(\PDO::ATTR_ERRMODE,\PDO::ERRMODE_EXCEPTION);
        $db->exec('PRAGMA busy_timeout=5000');
        $db->exec("CREATE TABLE IF NOT EXISTS binary_job(id TEXT PRIMARY KEY,scope TEXT,atlas TEXT,name TEXT,bytes INTEGER,digest TEXT,state TEXT,created INTEGER,lease INTEGER,result TEXT)");
    }
    public function enqueue(string $scope,string $atlas,string $name,$stream,int $size): string {
        if(!in_array($scope,['private','public'],true)||$size<1||$size>8589934592||!is_resource($stream)) throw new \InvalidArgumentException('Invalid upload');
        if(AtlasCatalog::plan($atlas,$name)['category']==='Opisy') throw new \InvalidArgumentException('Binary media required');
        $id=bin2hex(random_bytes(16)); $path=$this->spool.'/'.$id;
        $out=fopen($path,'xb');
        if(!$out) throw new \RuntimeException('Cannot stage media');
        chmod($path,0600);
        try {
            if(stream_copy_to_stream($stream,$out,$size+1)!==$size) throw new \RuntimeException('Size mismatch');
            if(!fflush($out)||!fsync($out)) throw new \RuntimeException('Cannot persist media');
            fclose($out); $out=null;
            $digest=hash_file('sha256',$path);
            if($digest===false) throw new \RuntimeException('Cannot hash media');
            $q=$this->db->prepare("INSERT INTO binary_job VALUES(?,?,?,?,?,?,'queued',?,NULL,NULL)");
            $q->execute([$id,$scope,$atlas,$name,$size,$digest,time()]);
            return $id;
        } catch(\Throwable $e) {if(is_resource($out)) fclose($out);unlink($path);throw $e;}
    }
    public function status(string $id): ?array {
        $q=$this->db->prepare('SELECT id,scope,atlas,name,bytes,digest,state,created,result FROM binary_job WHERE id=?');
        $q->execute([$id]);return $q->fetch(\PDO::FETCH_ASSOC)?:null;
    }
    public function run(callable $publish,int $limit=20): int {
        $lock=fopen($this->spool.'/.worker','c');
        if(!$lock) throw new \RuntimeException('Cannot lock worker');
        if(!flock($lock,LOCK_EX|LOCK_NB)){fclose($lock);return 0;}
        $count=0;
        try {
            $this->db->exec("UPDATE binary_job SET state='uncertain' WHERE state='running'");
            while($count<$limit) {
                $job=$this->db->query("SELECT * FROM binary_job WHERE state='queued' ORDER BY created,id LIMIT 1")->fetch(\PDO::FETCH_ASSOC);
                if(!$job) break;
                $q=$this->db->prepare("UPDATE binary_job SET state='running',lease=? WHERE id=? AND state='queued'");
                $q->execute([random_int(1,PHP_INT_MAX),$job['id']]);if($q->rowCount()!==1) continue;
                $path=$this->spool.'/'.$job['id'];$in=null;
                try {
                    if(is_link($path)||!is_file($path)||filesize($path)!==(int)$job['bytes']||hash_file('sha256',$path)!==$job['digest']) throw new \RuntimeException('Invalid staged media');
                    $in=fopen($path,'rb');if(!$in) throw new \RuntimeException('Cannot read media');
                    $result=$publish($job['scope'],$job['atlas'],$job['name'],$in,(int)$job['bytes']);
                    $state='complete';$result=json_encode($result,JSON_THROW_ON_ERROR);
                } catch(\Throwable $e) {$state='uncertain';$result=null;}
                finally {if(is_resource($in)) fclose($in);}
                $q=$this->db->prepare('UPDATE binary_job SET state=?,result=?,lease=? WHERE id=?');
                $q->execute([$state,$result,$state==='uncertain'?random_int(1,PHP_INT_MAX):null,$job['id']]);
                if($state==='complete') unlink($path);
                ++$count;
            }
        } finally {flock($lock,LOCK_UN);fclose($lock);}
        return $count;
    }
}
