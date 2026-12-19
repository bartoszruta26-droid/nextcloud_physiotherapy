<?php
declare(strict_types=1);

use NextGpt\{CredentialCipher, CredentialStore};

require_once __DIR__.'/CredentialStore.php';
umask(0077);
$dir = sys_get_temp_dir().'/rotation-'.bin2hex(random_bytes(12));
if (!mkdir($dir, 0700)) throw new RuntimeException();
$a = random_bytes(32);
$b = random_bytes(32);
$profiles = $dir.'/profiles.enc';
$settings = $dir.'/settings.enc';
$secret = bin2hex(random_bytes(18));
$config = ['NC_PASSWORD'=>$secret, 'NC_FOLDER'=>'Ćwiczenia'];
$registry = ['atlas'=>$config];

function verifyRotation(bool $condition): void {
    if (!$condition) throw new RuntimeException('Unexpected key rotation result');
}
function rotateCli(string $mode, string $from, string $to, bool $success): void {
    global $dir, $secret;
    $process = proc_open([PHP_BINARY, __DIR__.'/rotate-key.php', $mode],
        [1=>['pipe','w'], 2=>['pipe','w']], $pipes, null, [
            'NEXT_GPT_DATA_DIR'=>$dir,
            'NEXT_GPT_PHP_MASTER_KEY'=>base64_encode($from),
            'NEXT_GPT_PHP_NEW_MASTER_KEY'=>base64_encode($to),
        ]);
    $output = stream_get_contents($pipes[1]).stream_get_contents($pipes[2]);
    foreach ($pipes as $pipe) fclose($pipe);
    verifyRotation(proc_close($process) === ($success ? 0 : 1));
    foreach ([$secret, base64_encode($from), base64_encode($to)] as $s) {
        verifyRotation(!str_contains($output, $s));
    }
}
try {
    rotateCli('apply', $a, $b, false);
    $old = new CredentialCipher($a);
    $new = new CredentialCipher($b);
    (new CredentialStore($profiles, $old))->save($registry);
    $initial = file_get_contents($profiles);
    file_put_contents($settings, $old->encrypt('{}').'!');
    rotateCli('apply', $a, $b, false);
    verifyRotation(file_get_contents($profiles) === $initial);
    unlink($settings);
    symlink($profiles, $settings);
    rotateCli('apply', $a, $b, false);
    unlink($settings);
    (new CredentialStore($settings, $old))->save($config);
    rotateCli('apply', $a, $a, false);
    rotateCli('apply', random_bytes(32), $b, false);
    rotateCli('check', $a, $b, true);
    verifyRotation(file_get_contents($profiles) === $initial);
    verifyRotation((new CredentialStore($settings, $old))->load() === $config);
    rotateCli('apply', $a, $b, true);
    verifyRotation((new CredentialStore($profiles, $new))->load() === $registry);
    verifyRotation((new CredentialStore($settings, $new))->load() === $config);
    $converted = file_get_contents($profiles);
    verifyRotation($initial !== $converted);
    // Simulate interruption between the two replacements.
    (new CredentialStore($settings, $old))->save($config);
    rotateCli('apply', $a, $b, true);
    verifyRotation(file_get_contents($profiles) === $converted);
    verifyRotation((new CredentialStore($settings, $new))->load() === $config);
    rotateCli('apply', $a, $b, true);
    rotateCli('apply', $b, $a, true);
    verifyRotation((new CredentialStore($profiles, $old))->load() === $registry);
    verifyRotation((new CredentialStore($settings, $old))->load() === $config);
    echo "Credential rotation tests passed\n";
} finally {
    foreach (glob($dir.'/*') as $file) unlink($file);
    rmdir($dir);
}
