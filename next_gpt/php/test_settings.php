<?php
declare(strict_types=1);
require_once __DIR__ . '/SettingsController.php';
use NextGpt\{SettingsController, CredentialStore, CredentialCipher};
$dir = sys_get_temp_dir().'/next-gpt-'.bin2hex(random_bytes(16));
if (!mkdir($dir,0700)) { throw new RuntimeException('Cannot create test directory'); }
$file = $dir.'/settings';
try {
    $store = new CredentialStore($file,new CredentialCipher(random_bytes(32)));
    $controller = new SettingsController($store);
    $cfg = ['NC_URL'=>'https://cloud.example.test','NC_LOGIN'=>'alice','NC_PASSWORD'=>'secret','NC_FOLDER'=>'Atlas'];
    $controller->save($cfg);
    $summary = $controller->summary();
    if ($summary !== ['url'=>$cfg['NC_URL'],'login'=>'alice','folder'=>'Atlas','private_configured'=>true,'public_configured'=>false]) {
        throw new LogicException('Unexpected settings summary');
    }
    foreach ([array_replace($cfg,['NC_URL'=>'http://cloud.example.test']),array_replace($cfg,['NC_FOLDER'=>'../bad']),$cfg+['unknown'=>'x'],array_replace($cfg,['NC_PASSWORD'=>123]),['NC_URL'=>$cfg['NC_URL']]] as $bad) {
        try {
            $controller->save($bad);
            throw new LogicException('Invalid settings accepted');
        } catch (InvalidArgumentException $e) {}
        if ($controller->summary() !== $summary) { throw new LogicException('Invalid update changed settings'); }
    }
    $controller->save(['NC_URL'=>$cfg['NC_URL'],'NC_SHARE_TOKEN'=>'share-secret']);
    if ($controller->summary()['public_configured'] !== true || $controller->summary()['private_configured'] !== false
        || str_contains(json_encode($controller->summary()),'share-secret')) {
        throw new LogicException('Public settings failure');
    }
} finally {
    if (file_exists($file)) { unlink($file); }
    rmdir($dir);
}
echo "Settings tests passed\n";
