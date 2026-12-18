<?php
declare(strict_types=1);
namespace NextGpt;

/** Local transfer history. Use a private SQLite database outside the web root. */
final class TransferHistory
{
    public function __construct(private \PDO $db)
    {
        $db->setAttribute(\PDO::ATTR_ERRMODE, \PDO::ERRMODE_EXCEPTION);
        $db->exec('CREATE TABLE IF NOT EXISTS next_gpt_transfer (
            id TEXT PRIMARY KEY, scope TEXT NOT NULL, path TEXT NOT NULL,
            bytes INTEGER NOT NULL, state TEXT NOT NULL, updated INTEGER NOT NULL)');
    }

    public function begin(string $scope, string $path, int $bytes): string
    {
        if (!in_array($scope, ['private','public'], true) || $path === '' || $bytes < 0
            || strlen($path) > 4096 || preg_match('/[\x00-\x1f\x7f]/', $path)) {
            throw new \InvalidArgumentException('Invalid transfer');
        }
        $id = bin2hex(random_bytes(16));
        $q = $this->db->prepare('INSERT INTO next_gpt_transfer VALUES (?,?,?,?,?,?)');
        $q->execute([$id,$scope,$path,$bytes,'pending',time()]);
        return $id;
    }

    public function finish(string $id, bool $success): void
    {
        $q = $this->db->prepare("UPDATE next_gpt_transfer SET state=?,updated=? WHERE id=? AND state='pending'");
        $q->execute([$success ? 'complete' : 'failed',time(),$id]);
        if ($q->rowCount() !== 1) {
            throw new \RuntimeException('Transfer state conflict');
        }
    }

    public function recent(int $limit = 50): array
    {
        if ($limit < 1 || $limit > 200) {
            throw new \InvalidArgumentException('Invalid history limit');
        }
        $q = $this->db->prepare('SELECT * FROM next_gpt_transfer ORDER BY updated DESC,id DESC LIMIT ?');
        $q->bindValue(1,$limit,\PDO::PARAM_INT);
        $q->execute();
        return $q->fetchAll(\PDO::FETCH_ASSOC);
    }
}
