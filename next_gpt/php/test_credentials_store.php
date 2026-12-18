<?php
declare(strict_types=1);
require_once __DIR__ . '/CredentialStore.php';
use NextGpt\CredentialCipher;
use NextGpt\CredentialStore;

function expectRejected(callable $fn): void {
    try { $fn(); } catch (RuntimeException | InvalidArgumentException $e) { return; }
    throw new LogicException('Expected rejection');
}
$dir = sys_get_temp_dir() . '/next-gpt-test-' . bin2hex(random_bytes(16));
if (!mkdir($dir, 0700)) { throw new RuntimeException('Cannot create test directory'); }
$file = $dir . '/settings';
try {
    $cipher = new CredentialCipher(random_bytes(32));
    $store = new CredentialStore($file, $cipher);
    if ($store->load() !== []) { throw new LogicException('Expected empty configuration'); }
    $cfg = ['NC_LOGIN'=>'alice', 'NC_PASSWORD'=>'example-secret-123'];
    $store->save($cfg);
    clearstatcache(true, $file);
    if ($store->load() !== $cfg || (fileperms($file) & 0777) !== 0600
        || str_contains(file_get_contents($file), $cfg['NC_PASSWORD'])) {
        throw new LogicException('Encrypted round trip failed');
    }
    $store->save(['NC_LOGIN'=>'bob']);
    if ($store->load() !== ['NC_LOGIN'=>'bob']) { throw new LogicException('Replacement failed'); }
    expectRejected(fn() => (new CredentialStore($file, new CredentialCipher(random_bytes(32))))->load());
    chmod($file, 0644);
    clearstatcache(true, $file);
    expectRejected(fn() => $store->load());
    chmod($file, 0600);
    unlink($file);
    symlink($dir . '/missing', $file);
    expectRejected(fn() => $store->load());
    expectRejected(fn() => $store->save($cfg));
    unlink($file);
    chmod($dir, 0755);
    clearstatcache(true, $dir);
    expectRejected(fn() => $store->save($cfg));
} finally {
    chmod($dir, 0700);
    if (is_link($file) || file_exists($file)) { unlink($file); }
    rmdir($dir);
}
echo "Credential store tests passed\n";
