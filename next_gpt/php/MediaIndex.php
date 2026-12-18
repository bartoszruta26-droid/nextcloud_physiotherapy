<?php
declare(strict_types=1);
namespace NextGpt;
require_once __DIR__.'/WebDavDestination.php';

/** Searchable local catalog of remote media metadata, isolated by destination. */
final class MediaIndex
{
    public function __construct(private \PDO $db)
    {
        $db->setAttribute(\PDO::ATTR_ERRMODE,\PDO::ERRMODE_EXCEPTION);
        $db->exec('CREATE TABLE IF NOT EXISTS media_index (destination TEXT NOT NULL, scope TEXT NOT NULL, path TEXT NOT NULL, name TEXT NOT NULL, mime TEXT, bytes INTEGER, directory INTEGER NOT NULL, etag TEXT, updated INTEGER NOT NULL, PRIMARY KEY(destination,scope,path))');
        $db->exec('CREATE INDEX IF NOT EXISTS media_name ON media_index(destination,scope,name)');
    }
    public function scan(string $destination,string $scope,string $root,callable $list,int $limit=10000): array
    {
        if (!preg_match('/^[a-f0-9]{64}$/D',$destination)||!in_array($scope,['private','public'],true)||$limit<1||$limit>100000) throw new \InvalidArgumentException('Invalid scan');
        if ($root!=='') WebDavDestination::path($root);
        $pending=[$root]; $visited=[]; $count=0;
        $q=$this->db->prepare('INSERT INTO media_index VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(destination,scope,path) DO UPDATE SET name=excluded.name,mime=excluded.mime,bytes=excluded.bytes,directory=excluded.directory,etag=excluded.etag,updated=excluded.updated');
        while ($pending && $count<$limit) {
            $folder=array_pop($pending);
            if(isset($visited[$folder])) continue;
            $visited[$folder]=true;
            foreach ($list($scope,$folder) as $entry) {
                $name=$entry['name']??'';
                if (!is_string($name)||$name===''||str_contains($name,'/')) continue;
                try {WebDavDestination::path($name);} catch (\InvalidArgumentException $e) {continue;}
                $href=rtrim((string)($entry['href']??''),'/');
                // A depth-one DAV response includes the queried collection itself.
                if ($folder!=='' && rawurldecode(basename($href))===basename($folder) && str_ends_with(rawurldecode($href),'/'.$folder)) continue;
                if ($root==='' && $folder==='' && $href!=='' && !str_ends_with(rawurldecode($href),'/'.$name)) continue;
                $path=ltrim($folder.'/'.$name,'/');
                $directory=($entry['directory']??false)===true;
                $q->execute([$destination,$scope,$path,$name,$entry['mime']??null,$entry['size']??null,(int)$directory,$entry['etag']??null,time()]);
                if($directory && substr_count($path,'/')<32) $pending[]=$path;
                if(++$count >= $limit) return ['indexed'=>$count,'complete'=>false];
            }
        }
        return ['indexed'=>$count,'complete'=>true];
    }
    public function search(string $destination,string $scope,string $term,int $limit=100): array
    {
        if ($limit<1||$limit>500||strlen($term)>256) throw new \InvalidArgumentException('Invalid search');
        $q=$this->db->prepare('SELECT path,name,mime,bytes,directory,etag,updated FROM media_index WHERE destination=? AND scope=? AND instr(lower(name),lower(?))>0 ORDER BY name,path LIMIT ?');
        $q->bindValue(1,$destination);$q->bindValue(2,$scope);$q->bindValue(3,$term);$q->bindValue(4,$limit,\PDO::PARAM_INT);$q->execute();
        return $q->fetchAll(\PDO::FETCH_ASSOC);
    }
}
