<?php
declare(strict_types=1);
namespace NextGpt;
require_once __DIR__.'/AtlasCatalog.php';

/** Administrator-only reconciliation. No network write occurs during review. */
final class PublicationRecovery
{
    public function __construct(private \PDO $text, private \PDO $binary, private string $spool) {}

    private function jobs(string $kind): array
    {
        return match ($kind) {
            'text'=>[$this->text,'publication_job'],
            'binary'=>[$this->binary,'binary_job'],
            default=>throw new \InvalidArgumentException('Unknown queue')
        };
    }

    private function describe(string $kind,array $row): array
    {
        $item = $kind==='text' ? json_decode($row['payload'],true,32,JSON_THROW_ON_ERROR) : $row;
        return ['id'=>$row['id'],'kind'=>$kind,'scope'=>$item['scope'],
            'path'=>AtlasCatalog::plan($item['atlas'],$item['name'])['path'],
            'bytes'=>$kind==='text' ? strlen($item['text']) : (int)$item['bytes'],
            'sha256'=>$kind==='text' ? hash('sha256',$item['text']) : $item['digest']];
    }

    public function pending(string $kind,int $offset=0): array
    {
        [$db,$table]=$this->jobs($kind);
        if ($offset<0) throw new \InvalidArgumentException();
        $q=$db->prepare("SELECT * FROM $table WHERE state='uncertain' ORDER BY created,id LIMIT 20 OFFSET ?");
        $q->bindValue(1,$offset,\PDO::PARAM_INT);
        $q->execute();
        $rows=[];
        while ($row=$q->fetch(\PDO::FETCH_ASSOC)) $rows[]=$this->describe($kind,$row);
        return $rows;
    }

    public function reconcile(string $kind,string $id,callable $inspect,bool $retry=false): string
    {
        if (!preg_match('/^[a-f0-9]{32}$/D',$id)) throw new \InvalidArgumentException();
        [$db,$table]=$this->jobs($kind);
        $q=$db->prepare("SELECT * FROM $table WHERE id=? AND state='uncertain'");
        $q->execute([$id]);
        $row=$q->fetch(\PDO::FETCH_ASSOC);
        $q->closeCursor();
        if (!$row) throw new \RuntimeException('Job no longer pending');
        $job=$this->describe($kind,$row);
        if ($job['scope']!=='private') return 'manual';
        $local=$this->spool.'/'.$id;
        try {
            $copy=$inspect('private',$job['path'],$job['sha256']);
            if (($copy['matches']??false)!==true || ($copy['bytes']??null)!==$job['bytes']) return 'conflict';
            $state='complete';
            $result=json_encode(['path'=>$job['path'],'sha256'=>$job['sha256'],'verification'=>'verified','recovered'=>true],JSON_THROW_ON_ERROR);
        } catch (\RuntimeException $error) {
            if ($error->getCode()!==404) return 'unavailable';
            if (!$retry) return 'missing';
            if ($kind==='binary' && (is_link($local) || !is_file($local) || filesize($local)!==$job['bytes']
                || hash_file('sha256',$local)!==$job['sha256'])) return 'damaged';
            $state='queued';
            $result=null;
        }
        $extra=$kind==='text' ? ',expires=NULL,available=0' : '';
        $guard=$kind==='text' ? 'attempts' : 'lease';
        $q=$db->prepare("UPDATE $table SET state=?,result=?,lease=NULL $extra
            WHERE id=? AND state='uncertain' AND $guard IS ?");
        $q->execute([$state,$result,$id,$row[$guard]]);
        if ($q->rowCount()!==1) throw new \RuntimeException('Concurrent recovery');
        if ($kind==='binary' && $state==='complete' && !is_link($local) && is_file($local)
            && hash_file('sha256',$local)===$job['sha256']) unlink($local);
        return $state;
    }
}
