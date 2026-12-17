<?php
declare(strict_types=1);
namespace OCA\NextcloudAnatomyAtlas\Service;

final class ModelLibrary {
    public const ROOT = __DIR__ . '/../../third_party/bodyparts3d-43/';
    private const GROUPS = [
        'trunk/' => 'Tułów i narządy',
        '' => 'Kończyny', 'spine/' => 'Kręgosłup', 'thorax/' => 'Klatka piersiowa',
        'hands/' => 'Ręce', 'feet/' => 'Stopy', 'skull/' => 'Czaszka i zęby',
        'muscles/' => 'Mięśnie', 'muscle-packs/' => 'Mięśnie i pasma',
        'extras/' => 'Ścięgna, więzadła, troczki i kość gnykowa',
    ];

    public static function models(): array {
        $models = [];
        foreach (self::GROUPS as $dir => $group) {
            $manifest = self::ROOT . $dir . 'manifest.tsv';
            if (!is_readable($manifest)) {
                continue;
            }
            foreach (array_slice(file($manifest, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES), 1) as $line) {
                $fields = explode("\t", $line);
                if (count($fields) < 7) {
                    continue;
                }
                if ($dir === 'muscle-packs/') {
                    [$pack, $id, $fma, $name] = $fields;
                    $filename = $pack . '.glb';
                } else {
                    [$filename, $fma, $name] = $fields;
                    $id = explode('_', basename($fields[6]))[0];
                }
                if (preg_match('/^FJ[0-9]+M?$/D', $id) && preg_match('/^[a-zA-Z0-9-]+\.(obj|glb)$/D', $filename)) {
                    $models[$id] = ['file' => $dir . $filename, 'label' => "$group · $name · $fma · $id"];
                }
            }
        }
        return $models;
    }
}
