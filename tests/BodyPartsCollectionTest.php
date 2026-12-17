<?php
declare(strict_types=1);

use OCA\NextcloudAnatomyAtlas\Service\ModelLibrary;

require_once __DIR__ . '/../apps/nextcloud_anatomy_atlas/lib/Service/ModelLibrary.php';

$models = ModelLibrary::models();
$packed = array_filter($models, static fn(array $model): bool => isset($model['offset']));
if (count($models) !== 3210 || count($packed) !== 2621) {
    throw new RuntimeException('Unexpected catalogue size');
}
foreach ($packed as $id => $model) {
    $data = ModelLibrary::read($model);
    if ($data === null || !str_contains($data, 'File ID : ' . $id)) {
        throw new RuntimeException('Invalid mesh ' . $id);
    }
}
$bad = reset($packed);
$bad['sha256'] = str_repeat('0', 64);
if (ModelLibrary::read($bad) !== null) {
    throw new RuntimeException('Invalid digest accepted');
}
echo "BodyParts3D packs OK\n";
