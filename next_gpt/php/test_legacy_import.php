<?php
declare(strict_types=1);
use NextGpt\{CredentialStore,MasterKeyProvider,TransferHistory};
require_once __DIR__.'/LegacyImport.php';
require_once __DIR__.'/MasterKeyProvider.php';

function checkImport(bool $ok): void {
    if (!$ok) throw new RuntimeException('Unexpected import result');
}
umask(0077);
$dir = sys_get_temp_dir().'/legacy-'.bin2hex(random_bytes(10));
mkdir($dir,0700);
// Synthetic fixtures produced by Python cryptography.fernet.Fernet.
putenv('NEXT_GPT_MASTER_KEY=Ap6ZzOqS9xz8ZZA63QKGYUsNv3r0aIgioMvxg7KM76Y=');
putenv('NEXT_GPT_PHP_MASTER_KEY='.base64_encode(random_bytes(32)));
$run = function () use ($dir) {
    exec(escapeshellarg(PHP_BINARY).' '.escapeshellarg(__DIR__.'/import-legacy.php').' '.
        escapeshellarg($dir).' '.escapeshellarg($dir.'/new').' 2>&1', $lines, $code);
    return $code;
};
try {
    file_put_contents($dir.'/settings.json','gAAAAABrJRnftDk2lxkYVc4coxsy49w6r-UTiGHJssfP1RyOloOqW6FHgq8wVGJM9P_dMEGCQPwsgVY8QX43prE2Lzq9GD_c2x8-VXOYDTvikQiN0HbcBjKG9mZiWLBrmZTvsHlWc03yy614Wv8mutDw9J7Z_ItXzI0GPPfbMYtGWTpBztjh3nMH6nBtBl3KSq0Wac5DvTSddMBYG-2x4W4o9XriYZKxiKQXt4BNOmnRN8GxbFt1GsQ=');
    $source = new PDO('sqlite:'.$dir.'/history.db');
    $source->exec('CREATE TABLE jobs (id TEXT PRIMARY KEY, ts INTEGER, state TEXT, payload BLOB)');
    $q = $source->prepare('INSERT INTO jobs VALUES (?,123,?,?)');
    $q->execute([str_repeat('a',24),'w toku','gAAAAABrJRnfiOzJGJEmAH5IXVYOcOWBQZNZXhenUqbK_ybsJNYRQWlzKOQKeMTkQ42mLn5p62mGBBioZxd2UF-54BDJB14XWlygm6ZOrEnrfJTmKaxmeRjKRb2GX6FVjgfFX0e8zCnT1tQ61aGD7Ro01UvNYxEM3F39UEnNb03EjCECmvJyzPKhM5JxmUE2JUT6s_zKctN1-3F_Ot5NYMOSK8V1lSs71vA_S2r6PVM3kR89OHAyNqSuYfEfR3BBqJY69yWxwaodTrZXvvHvzT5x6GjeluDqEaLAbp4ehoYwaSbrD7AWUUL0J3Gpl6eGkSSuWecTC3tB']);
    $q->execute([str_repeat('b',24),'błąd','invalid']);
    checkImport($run() !== 0 && !file_exists($dir.'/new'));
    $source->exec("DELETE FROM jobs WHERE state='błąd'");
    $q->execute([str_repeat('b',24),'zapisano','gAAAAABrJRnfiOzJGJEmAH5IXVYOcOWBQZNZXhenUqbK_ybsJNYRQWlzKOQKeMTkQ42mLn5p62mGBBioZxd2UF-54BDJB14XWlygm6ZOrEnrfJTmKaxmeRjKRb2GX6FVjgfFX0e8zCnT1tQ61aGD7Ro01UvNYxEM3F39UEnNb03EjCECmvJyzPKhM5JxmUE2JUT6s_zKctN1-3F_Ot5NYMOSK8V1lSs71vA_S2r6PVM3kR89OHAyNqSuYfEfR3BBqJY69yWxwaodTrZXvvHvzT5x6GjeluDqEaLAbp4ehoYwaSbrD7AWUUL0J3Gpl6eGkSSuWecTC3tB']);
    checkImport($run() === 0);
    $store = new CredentialStore($dir.'/new/settings.enc', MasterKeyProvider::fromEnvironment());
    checkImport($store->load()['NC_PASSWORD'] === 'fixture');
    $history = new TransferHistory(new PDO('sqlite:'.$dir.'/new/transfers.sqlite'));
    $row = $history->find('00000000'.str_repeat('a',24));
    checkImport($row['state']==='interrupted' && $row['sent']===3 && $row['bytes']===10);
    checkImport($history->find('00000000'.str_repeat('b',24))['state']==='complete');
    checkImport($run() !== 0 && count($history->recent())===2);
    echo "Legacy import passed\n";
} finally {
    foreach (glob($dir.'/new/*') as $path) unlink($path);
    if (is_dir($dir.'/new')) rmdir($dir.'/new');
    foreach (glob($dir.'/*') as $path) unlink($path);
    rmdir($dir);
}
