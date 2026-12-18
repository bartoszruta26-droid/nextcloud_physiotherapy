<?php
declare(strict_types=1);
namespace NextGpt;

/** Durable batch publication queue. Workers claim jobs atomically using SQLite. */
final class PublicationQueue
{
    public function __construct(private \PDO $db)
    {
        $db->setAttribute(\PDO::ATTR_ERRMODE, \PDO::ERRMODE_EXCEPTION);
        $db->exec('PRAGMA busy_timeout=5000');
        $db->exec("CREATE TABLE IF NOT EXISTS publication_job (
            id TEXT PRIMARY KEY, batch TEXT NOT NULL, payload TEXT NOT NULL,
            state TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0,
            available INTEGER NOT NULL, lease TEXT, expires INTEGER,
            result TEXT, created INTEGER NOT NULL)");
        $db->exec('CREATE INDEX IF NOT EXISTS publication_ready ON publication_job(state,available)');
    }
    public function enqueue(array $items): string
    {
        if (!array_is_list($items) || count($items)<1 || count($items)>100) throw new \InvalidArgumentException('Invalid batch');
        $batch=bin2hex(random_bytes(16));
        $this->db->beginTransaction();
        try {
            $q=$this->db->prepare("INSERT INTO publication_job(id,batch,payload,state,available,created) VALUES(?,?,?,'queued',?,?)");
            foreach ($items as $item) {
                if (!is_array($item) || !is_string($item['text']??null) || strlen($item['text'])>1048576
                    || !in_array($item['scope']??null,['private','public'],true)
                    || !in_array($item['atlas']??null,['Ćwiczenia','Anatomia'],true)
                    || !is_string($item['name']??null)) throw new \InvalidArgumentException('Invalid publication');
                require_once __DIR__.'/AtlasCatalog.php';
                $plan=AtlasCatalog::plan($item['atlas'],$item['name']);
                if ($plan['category']!=='Opisy') throw new \InvalidArgumentException('Text required');
                $payload=array_intersect_key($item,array_flip(['scope','atlas','name','text']));
                $q->execute([bin2hex(random_bytes(16)),$batch,json_encode($payload,JSON_THROW_ON_ERROR),time(),time()]);
            }
            $this->db->commit();
        } catch (\Throwable $e) { $this->db->rollBack(); throw $e; }
        return $batch;
    }
    public function claim(): ?array
    {
        $lease=bin2hex(random_bytes(16)); $now=time();
        // Expired claims are ambiguous: never automatically repeat a remote write.
        $q=$this->db->prepare("UPDATE publication_job SET state='uncertain' WHERE state='running' AND expires<?");
        $q->execute([$now]);
        $q=$this->db->prepare("UPDATE publication_job SET state='running',lease=?,expires=?,attempts=attempts+1
            WHERE id=(SELECT id FROM publication_job WHERE state='queued' AND available<=? ORDER BY created,id LIMIT 1)
            AND state='queued'");
        $q->execute([$lease,$now+3600,$now]);
        if ($q->rowCount()!==1) return null;
        $q=$this->db->prepare('SELECT id,payload FROM publication_job WHERE lease=?');
        $q->execute([$lease]); $row=$q->fetch(\PDO::FETCH_ASSOC);
        return ['id'=>$row['id'],'lease'=>$lease,'payload'=>json_decode($row['payload'],true,32,JSON_THROW_ON_ERROR)];
    }
    public function finish(string $id,string $lease,bool $success,array $result=[]): void
    {
        $q=$this->db->prepare("UPDATE publication_job SET state=?,result=?,lease=NULL,expires=NULL WHERE id=? AND lease=? AND state='running'");
        $q->execute([$success?'complete':'uncertain',json_encode($result,JSON_THROW_ON_ERROR),$id,$lease]);
        if ($q->rowCount()!==1) throw new \RuntimeException('Lease conflict');
    }
    public function status(string $batch): array
    {
        $q=$this->db->prepare('SELECT id,state,attempts,result FROM publication_job WHERE batch=? ORDER BY created,id');
        $q->execute([$batch]); return $q->fetchAll(\PDO::FETCH_ASSOC);
    }
}
