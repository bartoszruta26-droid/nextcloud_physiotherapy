<?php
declare(strict_types=1);
namespace NextGpt;

require_once __DIR__.'/CredentialStore.php';
require_once __DIR__.'/TransferHistory.php';
require_once __DIR__.'/WebDavDestination.php';

final class LegacyImport
{
    private string $key;

    public function __construct(string $encoded)
    {
        $key = base64_decode(strtr($encoded, '-_', '+/'), true);
        if ($key === false || strlen($key) !== 32) {
            throw new \InvalidArgumentException('Invalid legacy key');
        }
        $this->key = $key;
    }

    private function decrypt(string $token): array
    {
        $raw = base64_decode(strtr($token, '-_', '+/'), true);
        if ($raw === false || strlen($raw) < 73 || ord($raw[0]) !== 128 ||
            !hash_equals(hash_hmac('sha256', substr($raw, 0, -32), substr($this->key, 0, 16), true), substr($raw, -32))) {
            throw new \RuntimeException('Legacy authentication failed');
        }
        $json = openssl_decrypt(substr($raw, 25, -32), 'aes-128-cbc',
            substr($this->key, 16), OPENSSL_RAW_DATA, substr($raw, 9, 16));
        if ($json === false) throw new \RuntimeException('Invalid ciphertext');
        return json_decode($json, true, 32, JSON_THROW_ON_ERROR);
    }

    private function account(array $config, string $scope): string
    {
        $fields = $scope === 'private' ? ['NC_URL','NC_LOGIN','NC_FOLDER'] : ['NC_URL','NC_SHARE_TOKEN'];
        // Match Python json.dumps for a list of strings including separator spaces.
        $values = array_map(fn($k) => json_encode($config[$k] ?? null, JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR), $fields);
        return hash('sha256', '['.implode(', ', $values).']');
    }

    /** Target is a fresh, offline workspace. Never replay legacy request arguments. */
    public function migrate(string $settings, iterable $rows, CredentialStore $store, \PDO $db): array
    {
        $config = array_intersect_key($this->decrypt($settings), array_flip([
            'NC_URL','NC_LOGIN','NC_PASSWORD','NC_FOLDER','NC_SHARE_TOKEN','NC_SHARE_PASSWORD'
        ]));
        foreach ($config as $value) {
            if (!is_string($value)) throw new \RuntimeException('Invalid setting');
        }
        WebDavDestination::resolve($config, 'private');
        if (!empty($config['NC_SHARE_TOKEN'])) WebDavDestination::resolve($config, 'public');
        new TransferHistory($db);
        $db->beginTransaction();
        try {
            $insert = $db->prepare('INSERT INTO next_gpt_transfer (id,scope,path,bytes,state,updated) VALUES (?,?,?,?,?,?)');
            $progress = $db->prepare('INSERT INTO next_gpt_progress (id,sent) VALUES (?,?)');
            $counts = ['imported'=>0,'otherAccount'=>0,'unknownSize'=>0,'interrupted'=>0];
            foreach ($rows as $row) {
                $item = $this->decrypt($row['payload']);
                $scope = $item['scope'];
                if (!in_array($scope, ['private','public'], true)) throw new \RuntimeException('Bad scope');
                if (($scope === 'public' && empty($config['NC_SHARE_TOKEN'])) ||
                    !hash_equals($this->account($config, $scope), $item['account'])) {
                    ++$counts['otherAccount'];
                    continue;
                }
                WebDavDestination::resolve($config, $scope, $item['path']);
                $total = $item['progress']['total'] ?? 0;
                $sent = $item['progress']['sent'] ?? 0;
                if (!preg_match('/^[a-f0-9]{24}$/D', $row['id']) || $item['path'] === '' ||
                    !is_int($total) || !is_int($sent) || $sent < 0 || $sent > $total ||
                    !is_int($row['ts']) || $row['ts'] < 0) {
                    throw new \RuntimeException('Invalid legacy transfer');
                }
                $id = '00000000'.$row['id'];
                $state = match ($row['state']) {
                    'zapisano' => 'complete',
                    'w toku' => 'interrupted',
                    default => 'failed'
                };
                if ($state === 'interrupted') ++$counts['interrupted'];
                if (!isset($item['progress']['total'])) ++$counts['unknownSize'];
                $insert->execute([$id,$scope,$item['path'],$total,$state,$row['ts']]);
                $progress->execute([$id,$sent]);
                ++$counts['imported'];
            }
            $store->save($config);
            if ($store->load() !== $config) throw new \RuntimeException('Settings verification failed');
            $db->commit();
            return $counts;
        } catch (\Throwable $e) {
            $db->rollBack();
            throw $e;
        }
    }
}
