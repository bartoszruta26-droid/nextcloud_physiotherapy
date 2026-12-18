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
        $db->exec('CREATE TABLE IF NOT EXISTS next_gpt_progress (id TEXT PRIMARY KEY, sent INTEGER NOT NULL)');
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

    public function unverified(string $id, bool $mismatch): void
    {
        $q = $this->db->prepare("UPDATE next_gpt_transfer SET state=?,updated=? WHERE id=? AND state='pending'");
        $q->execute([$mismatch ? 'mismatch' : 'unverified', time(), $id]);
        if ($q->rowCount() !== 1) throw new \RuntimeException('Transfer state conflict');
    }

    public function finish(string $id, bool $success): void
    {
        $q = $this->db->prepare("UPDATE next_gpt_transfer SET state=?,updated=? WHERE id=? AND state='pending'");
        $q->execute([$success ? 'complete' : 'failed',time(),$id]);
        if ($q->rowCount() !== 1) {
            throw new \RuntimeException('Transfer state conflict');
        }
    }

    /** Record cancellation after the worker has stopped; does not interrupt network I/O. */
    public function cancel(string $id): void
    {
        $q = $this->db->prepare("UPDATE next_gpt_transfer SET state='cancelled',updated=? WHERE id=? AND state='pending'");
        $q->execute([time(),$id]);
        if ($q->rowCount() !== 1) {
            throw new \RuntimeException('Transfer state conflict');
        }
    }

    /** Record monotonic byte progress only for pending transfers. */
    public function progress(string $id, int $sent): void
    {
        if ($sent < 0) {
            throw new \InvalidArgumentException('Invalid progress');
        }
        $q = $this->db->prepare("INSERT INTO next_gpt_progress (id,sent)
            SELECT id,? FROM next_gpt_transfer WHERE id=? AND state='pending' AND bytes>=?
            ON CONFLICT(id) DO UPDATE SET sent=excluded.sent WHERE excluded.sent>=next_gpt_progress.sent");
        $q->execute([$sent,$id,$sent]);
        if ($q->rowCount() !== 1) {
            throw new \RuntimeException('Progress conflict');
        }
    }

    public function find(string $id): ?array
    {
        if (!preg_match('/^[a-f0-9]{32}$/D', $id)) {
            throw new \InvalidArgumentException('Invalid transfer ID');
        }
        $q = $this->db->prepare("SELECT t.*, CASE WHEN t.state='complete' THEN t.bytes ELSE COALESCE(p.sent,0) END AS sent FROM next_gpt_transfer t LEFT JOIN next_gpt_progress p ON p.id=t.id WHERE t.id=?");
        $q->execute([$id]);
        $row = $q->fetch(\PDO::FETCH_ASSOC);
        return $row === false ? null : $row;
    }

    public function recent(int $limit = 50): array
    {
        if ($limit < 1 || $limit > 200) {
            throw new \InvalidArgumentException('Invalid history limit');
        }
        $q = $this->db->prepare("SELECT t.*, CASE WHEN t.state='complete' THEN t.bytes ELSE COALESCE(p.sent,0) END AS sent FROM next_gpt_transfer t LEFT JOIN next_gpt_progress p ON p.id=t.id ORDER BY t.updated DESC,t.id DESC LIMIT ?");
        $q->bindValue(1,$limit,\PDO::PARAM_INT);
        $q->execute();
        return $q->fetchAll(\PDO::FETCH_ASSOC);
    }
}
