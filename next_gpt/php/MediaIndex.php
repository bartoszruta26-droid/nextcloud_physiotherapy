<?php
declare(strict_types=1);
namespace NextGpt;
require_once __DIR__.'/WebDavDestination.php';
require_once __DIR__.'/AtlasCatalog.php';

/** Searchable local catalog of remote media metadata, isolated by destination. */
final class MediaIndex
{
    public function __construct(private \PDO $db)
    {
        $db->setAttribute(\PDO::ATTR_ERRMODE,\PDO::ERRMODE_EXCEPTION);
        $db->exec('CREATE TABLE IF NOT EXISTS media_index (destination TEXT NOT NULL, scope TEXT NOT NULL, path TEXT NOT NULL, name TEXT NOT NULL, mime TEXT, bytes INTEGER, directory INTEGER NOT NULL, etag TEXT, updated INTEGER NOT NULL, PRIMARY KEY(destination,scope,path))');
        $db->exec('CREATE TABLE IF NOT EXISTS atlas_media (
            revision INTEGER PRIMARY KEY AUTOINCREMENT, destination TEXT NOT NULL,
            path TEXT NOT NULL, etag TEXT NOT NULL, exercise TEXT NOT NULL,
            structure TEXT NOT NULL, author TEXT NOT NULL, license TEXT NOT NULL,
            approved INTEGER DEFAULT NULL, fileId TEXT)');
        if (!in_array('fileId', $db->query('PRAGMA table_info(atlas_media)')->fetchAll(\PDO::FETCH_COLUMN,1),true)) {
            $db->beginTransaction();
            try {
                $db->exec('UPDATE atlas_media SET approved=approved WHERE 0');
                if (!in_array('fileId', $db->query('PRAGMA table_info(atlas_media)')->fetchAll(\PDO::FETCH_COLUMN,1),true)) {
                    $db->exec('ALTER TABLE atlas_media ADD COLUMN fileId TEXT');
                }
                $db->commit();
            } catch (\Throwable $e) {
                $db->rollBack();
                throw $e;
            }
        }
        $db->exec('CREATE TABLE IF NOT EXISTS atlas_locations (
            destination TEXT NOT NULL, fileId TEXT NOT NULL, currentPath TEXT NOT NULL,
            PRIMARY KEY(destination,fileId))');
        $db->exec('CREATE INDEX IF NOT EXISTS atlas_links ON atlas_media(destination,exercise,structure,path)');
        $db->exec('CREATE INDEX IF NOT EXISTS media_name ON media_index(destination,scope,name)');
    }
    /** Upgrade only the namespace proven by the currently loaded credentials. */
    public function destination(array $config, string $scope): string
    {
        $target = WebDavDestination::resolve($config,$scope);
        $principal = $scope === 'private' ? $config['NC_LOGIN'] : $config['NC_SHARE_TOKEN'];
        $stable = hash('sha256', "atlas-v2\0".$scope."\0".$target['url']."\0".$principal);
        $legacy = hash('sha256',$target['url']."\0".$target['headers']['Authorization']);
        $check = $this->db->prepare('SELECT EXISTS(SELECT 1 FROM atlas_media WHERE destination=?)
            OR EXISTS(SELECT 1 FROM atlas_locations WHERE destination=?)
            OR EXISTS(SELECT 1 FROM media_index WHERE destination=?)');
        $check->execute([$legacy,$legacy,$legacy]);
        $needed = $check->fetchColumn();
        $check->closeCursor();
        if (!$needed) return $stable;

        $this->db->beginTransaction();
        try {
            // Fail on collisions rather than overwrite newer locations or search results.
            foreach (['atlas_media','atlas_locations','media_index'] as $table) {
                $q = $this->db->prepare("UPDATE $table SET destination=? WHERE destination=?");
                $q->execute([$stable,$legacy]);
            }
            $this->db->commit();
        } catch (\Throwable $error) {
            if ($this->db->inTransaction()) $this->db->rollBack();
            throw $error;
        }
        return $stable;
    }

    private function locate(string $destination, string $id, string $path): void
    {
        $q = $this->db->prepare('INSERT INTO atlas_locations VALUES (?,?,?)
            ON CONFLICT(destination,fileId) DO UPDATE SET currentPath=excluded.currentPath');
        $q->execute([$destination,$id,$path]);
    }

    public function renamed(string $destination, string $source, string $target): void
    {
        WebDavDestination::path($target);
        $q = $this->db->prepare('UPDATE atlas_locations SET currentPath=? WHERE destination=? AND currentPath=?');
        $q->execute([$target,$destination,$source]);
    }

    private static function sameFile(array $row, array $file): bool
    {
        return ($file['directory'] ?? true) === false && ($file['etag'] ?? null) === $row['etag']
            && ($row['fileId'] === null || ($file['fileId'] ?? null) === $row['fileId']);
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
                if (!$directory && $scope==='private' && isset($entry['fileId'])) {
                    $this->locate($destination,$entry['fileId'],$path);
                }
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

    private static function identifier(string $value): void
    {
        if ($value !== '' && !preg_match('/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,127}$/D', $value)) {
            throw new \InvalidArgumentException('Invalid atlas identifier');
        }
    }

    public function draft(string $destination, string $path, string $exercise, string $structure,
                          string $author, string $license, callable $stat): array
    {
        self::identifier($exercise);
        self::identifier($structure);
        $plan = AtlasCatalog::plan(explode('/', $path)[0], basename($path));
        if ($path !== $plan['path'] || ($exercise === '' && $structure === '')) {
            throw new \InvalidArgumentException('Expected an atlas file and at least one link');
        }
        foreach ([$author, $license] as $label) {
            if (trim($label) === '' || strlen($label) > 256 || preg_match('/[\x00-\x1f\x7f]/', $label)) {
                throw new \InvalidArgumentException('Invalid attribution');
            }
        }
        $file = $stat('private', $path);
        $etag = $file['etag'] ?? '';
        if (($file['directory'] ?? true) || !is_string($etag) || trim($etag) === '') {
            throw new \RuntimeException('File version unavailable');
        }
        $q = $this->db->prepare('INSERT INTO atlas_media
            (destination,path,etag,exercise,structure,author,license,fileId) VALUES (?,?,?,?,?,?,?,?)');
        $id = $file['fileId'] ?? null;
        if ($id !== null) $this->locate($destination,$id,$path);
        $q->execute([$destination,$path,$etag,$exercise,$structure,$author,$license,$id]);
        return ['revision'=>(int)$this->db->lastInsertId(),'etag'=>$etag,'status'=>'draft'];
    }

    public function pending(string $destination, int $after=0): array
    {
        $q = $this->db->prepare('SELECT revision,path,exercise,structure,author,license,etag,fileId
            FROM atlas_media WHERE destination=? AND approved IS NULL AND revision>?
            ORDER BY revision LIMIT 50');
        $q->execute([$destination,$after]);
        return $q->fetchAll(\PDO::FETCH_ASSOC);
    }

    public function approveRevision(string $destination,int $revision,callable $stat): void
    {
        $q = $this->db->prepare('SELECT path,etag,fileId FROM atlas_media
            WHERE destination=? AND revision=? AND approved IS NULL');
        $q->execute([$destination,$revision]);
        $row = $q->fetch(\PDO::FETCH_ASSOC);
        $q->closeCursor();
        if (!$row || !self::sameFile($row,$stat('private',$row['path']))) {
            throw new \RuntimeException('Draft unavailable or changed');
        }
        $q = $this->db->prepare('UPDATE atlas_media SET approved=?
            WHERE destination=? AND revision=? AND approved IS NULL AND etag=? AND path=? AND fileId IS ?');
        $q->execute([time(),$destination,$revision,$row['etag'],$row['path'],$row['fileId']]);
        if ($q->rowCount()!==1) throw new \RuntimeException('Concurrent review');
    }

    private function approved(string $destination, string $exercise, string $structure, int $after, int $limit): array
    {
        return iterator_to_array($this->approvedRows($destination,$exercise,$structure,$after,$limit), false);
    }

    private function approvedRows(string $destination, string $exercise, string $structure, int $after, int $limit): \Generator
    {
        self::identifier($exercise);
        self::identifier($structure);
        if (($exercise === '' && $structure === '') || $after < 0) {
            throw new \InvalidArgumentException('Select exercise or structure');
        }
        $sql = 'SELECT revision,path,etag,exercise,structure,author,license,approved,fileId,
            (SELECT currentPath FROM atlas_locations l WHERE l.destination=a.destination AND l.fileId=a.fileId) AS candidate
            FROM atlas_media a
            WHERE destination=? AND revision>? AND approved IS NOT NULL
            AND NOT EXISTS (SELECT 1 FROM atlas_media b WHERE b.destination=a.destination
                AND (b.fileId=a.fileId OR (b.path=a.path AND (a.fileId IS NULL OR b.fileId IS NULL))) AND b.exercise=a.exercise AND b.structure=a.structure
                AND b.approved IS NOT NULL AND b.revision>a.revision)';
        $args = [$destination,$after];
        foreach (['exercise'=>$exercise,'structure'=>$structure] as $key=>$id) {
            if ($id !== '') {
                $sql .= " AND $key=?";
                $args[] = $id;
            }
        }
        $q = $this->db->prepare($sql.' ORDER BY revision LIMIT '.$limit);
        $q->execute($args);
        while ($row = $q->fetch(\PDO::FETCH_ASSOC)) {
            $candidate = $row['candidate'];
            unset($row['candidate']);
            if ($candidate !== null && dirname($candidate) === dirname($row['path'])
                && strtolower(pathinfo($candidate,PATHINFO_EXTENSION)) === strtolower(pathinfo($row['path'],PATHINFO_EXTENSION))) {
                $row['path'] = $candidate;
            }
            yield $row;
        }
    }

    public function coverage(string $destination, string $exercise, string $structure, callable $stat): array
    {
        $rows = $this->approved($destination,$exercise,$structure,0,501);
        $states = array_fill_keys(['text','image','video','audio','captions'], 'missing');
        $cache = [];
        $truncated = count($rows)>500;
        foreach (array_slice($rows,0,500) as $row) {
            $path = $row['path'];
            $kind = AtlasCatalog::kind($path);
            if ($states[$kind] === 'available') continue;
            if (!array_key_exists($path,$cache)) {
                if (count($cache)>=20) {
                    $states[$kind] = 'unknown';
                    $truncated = true;
                    continue;
                }
                try {
                    $file = $stat('private',$path);
                    $cache[$path] = ($file['directory'] ?? true) ? null : $file;
                } catch (\RuntimeException $e) {
                    $cache[$path] = null;
                }
            }
            if ($cache[$path] && self::sameFile($row,$cache[$path])) {
                $states[$kind] = 'available';
            } elseif (empty($cache[$path]['etag'])) {
                $states[$kind] = 'unknown';
            } elseif ($states[$kind] !== 'unknown') {
                $states[$kind] = 'changed';
            }
        }
        if (count($rows)>500) {
            foreach ($states as $kind=>$state) {
                if ($state !== 'available') $states[$kind] = 'unknown';
            }
        }
        return ['schema'=>1,'states'=>$states,'checked'=>count($cache),'truncated'=>$truncated];
    }

    public function catalog(string $destination, string $exercise, string $structure, callable $stat, int $after=0, string $setVersion=''): array
    {
        $meta = [];
        if ($setVersion === '') {
            $rows = $this->approved($destination,$exercise,$structure,$after,21);
        } else {
            if ($after < 0 || ($setVersion === 'latest' ? $after !== 0 : !preg_match('/^[a-f0-9]{64}$/D',$setVersion))) {
                throw new \InvalidArgumentException('Invalid set cursor');
            }
            // One SQLite statement binds the page and digest to the same snapshot.
            $hash = hash_init('sha256');
            hash_update($hash, json_encode(['atlas-v1',$destination,$exercise,$structure],JSON_THROW_ON_ERROR));
            $rows = [];
            foreach ($this->approvedRows($destination,$exercise,$structure,0,-1) as $row) {
                hash_update($hash, "\n".json_encode($row,JSON_THROW_ON_ERROR));
                if ($row['revision'] > $after && count($rows) < 21) $rows[] = $row;
            }
            $version = hash_final($hash);
            if ($setVersion !== 'latest' && !hash_equals($version,$setVersion)) {
                return ['schema'=>1,'entries'=>[],'unavailable'=>0,'next'=>null,'restart'=>true,'setVersion'=>$version];
            }
            $meta = ['restart'=>false,'setVersion'=>$version];
        }
        $next = count($rows)>20 ? $rows[19]['revision'] : null;
        $entries = [];
        $unavailable = 0;
        foreach (array_slice($rows,0,20) as $row) {
            try {
                $file = $stat('private',$row['path']);
                if (self::sameFile($row,$file)) {
                    $entries[] = $row;
                    continue;
                }
            } catch (\RuntimeException $e) {
                // A failed DAV lookup must not disclose a cached path.
            }
            ++$unavailable;
        }
        return $meta + ['schema'=>1,'entries'=>$entries,'unavailable'=>$unavailable,'next'=>$next];
    }
}
