<?php
declare(strict_types=1);

use NextGpt\{CredentialCipher, CredentialStore, MasterKeyProvider};

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}
require_once __DIR__.'/MasterKeyProvider.php';
require_once __DIR__.'/CredentialStore.php';

umask(0077);
ini_set('display_errors', '0');
ini_set('zend.exception_ignore_args', '1');

// Offline only. Each replacement is atomic. Re-running with the same pair
// authenticates already converted files and leaves their ciphertext intact.
try {
    $mode = $argv[1] ?? '';
    if ($argc !== 2 || !in_array($mode, ['check', 'apply'], true)) {
        throw new InvalidArgumentException();
    }
    $dir = getenv('NEXT_GPT_DATA_DIR');
    if (!$dir || is_link($dir) || !is_dir($dir) || (fileperms($dir) & 0077) !== 0) {
        throw new RuntimeException();
    }
    $source = MasterKeyProvider::decode((string)getenv(MasterKeyProvider::VARIABLE));
    $target = MasterKeyProvider::decode((string)getenv('NEXT_GPT_PHP_NEW_MASTER_KEY'));
    if (hash_equals($source, $target)) {
        throw new InvalidArgumentException();
    }
    $old = new CredentialCipher($source);
    $new = new CredentialCipher($target);
    $lockPath = $dir.'/profiles.lock';
    if (is_link($lockPath) || (file_exists($lockPath) && !is_file($lockPath))) {
        throw new RuntimeException();
    }
    $lock = fopen($lockPath, 'c');
    if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) {
        throw new RuntimeException();
    }
    $pending = [];
    $ready = 0;
    foreach (['profiles.enc', 'settings.enc'] as $name) {
        $path = $dir.'/'.$name;
        if (is_link($path)) {
            throw new RuntimeException();
        }
        if (!file_exists($path)) {
            continue;
        }
        $dest = new CredentialStore($path, $new);
        try {
            $dest->load();
            ++$ready;
        } catch (RuntimeException $error) {
            $data = (new CredentialStore($path, $old))->load();
            // Require a lossless round trip before replacing either file.
            $raw = $old->decrypt(file_get_contents($path));
            $encoded = json_encode($data, JSON_THROW_ON_ERROR, 32);
            if ($raw !== $encoded || strlen($new->encrypt($encoded)) > 1048576) {
                throw new RuntimeException();
            }
            $pending[$path] = [$dest, $data];
        }
    }
    if (!$pending && !$ready) {
        throw new RuntimeException();
    }
    $count = count($pending);
    if ($mode === 'apply') {
        foreach ($pending as $path => [$dest, $data]) {
            $dest->save($data);
            clearstatcache(true, $path);
            if (!is_file($path) || $dest->load() !== $data) {
                throw new RuntimeException();
            }
        }
        $ready += $count;
        $count = 0;
    }
    echo "Target key verified: $ready, pending: $count\n";
} catch (Throwable $error) {
    fwrite(STDERR, "Key rotation failed. Keep both keys and verify the offline configuration.\n");
    exit(1);
}
