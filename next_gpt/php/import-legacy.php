<?php
declare(strict_types=1);
use NextGpt\{LegacyImport,CredentialStore,MasterKeyProvider};

if (PHP_SAPI !== 'cli') exit(1);
require_once __DIR__.'/LegacyImport.php';
require_once __DIR__.'/MasterKeyProvider.php';

umask(0077);
$created = false;
try {
    if ($argc !== 3) throw new RuntimeException();
    [, $source, $target] = $argv;
    foreach ([$source, dirname($target)] as $dir) {
        if (!is_dir($dir) || is_link($dir) || (fileperms($dir) & 0077)) throw new RuntimeException();
    }
    $file = $source.'/settings.json';
    $history = $source.'/history.db';
    foreach ([$file, $history] as $path) {
        if (!is_file($path) || is_link($path) || (fileperms($path) & 0077)) throw new RuntimeException();
    }
    if (filesize($file) > 1048576) throw new RuntimeException();
    $legacy = new LegacyImport((string)getenv('NEXT_GPT_MASTER_KEY'));
    $cipher = MasterKeyProvider::fromEnvironment();
    $db = new PDO('sqlite:'.$history, null, null, [PDO::SQLITE_ATTR_OPEN_FLAGS=>PDO::SQLITE_OPEN_READONLY]);
    $rows = $db->query('SELECT id,ts,state,payload FROM jobs');
    if (!mkdir($target, 0700)) throw new RuntimeException();
    $created = true;
    $counts = $legacy->migrate(file_get_contents($file), $rows,
        new CredentialStore($target.'/settings.enc', $cipher), new PDO('sqlite:'.$target.'/transfers.sqlite'));
    echo json_encode($counts, JSON_THROW_ON_ERROR), PHP_EOL;
} catch (Throwable $e) {
    if ($created) {
        foreach (['settings.enc','transfers.sqlite','transfers.sqlite-journal'] as $name) {
            if (is_file($target.'/'.$name)) unlink($target.'/'.$name);
        }
        rmdir($target);
    }
    fwrite(STDERR, "Import failed. Check private directories, key pair and encrypted legacy files.\n");
    exit(1);
}
