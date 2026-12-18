<?php
declare(strict_types=1);
namespace NextGpt;

/** Persistent upload checkpoints. Database must reside outside the web root. */
final class UploadCheckpoint
{
    public function __construct(private \PDO $db)
    {
        $db->setAttribute(\PDO::ATTR_ERRMODE, \PDO::ERRMODE_EXCEPTION);
        $db->exec('CREATE TABLE IF NOT EXISTS upload_checkpoint (
            id TEXT PRIMARY KEY, binding TEXT NOT NULL, total INTEGER NOT NULL,
            sent INTEGER NOT NULL DEFAULT 0, updated INTEGER NOT NULL)');
    }

    /** Binding is a SHA-256 digest of destination identity and source fingerprint. */
    public function begin(string $id, string $binding, int $total): void
    {
        if (!preg_match('/^[a-f0-9]{32}$/D', $id)
            || !preg_match('/^[a-f0-9]{64}$/D', $binding) || $total <= 0) {
            throw new \InvalidArgumentException('Invalid checkpoint');
        }
        $q = $this->db->prepare('INSERT INTO upload_checkpoint (id,binding,total,sent,updated) VALUES (?,?,?,0,?)');
        $q->execute([$id,$binding,$total,time()]);
    }

    public function load(string $id, string $binding): ?array
    {
        $q = $this->db->prepare('SELECT total,sent,updated FROM upload_checkpoint WHERE id=? AND binding=?');
        $q->execute([$id,$binding]);
        $row = $q->fetch(\PDO::FETCH_ASSOC);
        return $row === false ? null : array_map('intval', $row);
    }

    /** Compare-and-set prevents stale workers from moving a checkpoint backwards. */
    public function advance(string $id, string $binding, int $previous, int $sent): void
    {
        if ($previous < 0 || $sent <= $previous) {
            throw new \InvalidArgumentException('Invalid checkpoint offset');
        }
        $q = $this->db->prepare('UPDATE upload_checkpoint SET sent=?,updated=? WHERE id=? AND binding=? AND sent=? AND total>=?');
        $q->execute([$sent,time(),$id,$binding,$previous,$sent]);
        if ($q->rowCount() !== 1) {
            throw new \RuntimeException('Checkpoint conflict');
        }
    }

    public function remove(string $id, string $binding): void
    {
        $q = $this->db->prepare('DELETE FROM upload_checkpoint WHERE id=? AND binding=?');
        $q->execute([$id,$binding]);
    }
}
