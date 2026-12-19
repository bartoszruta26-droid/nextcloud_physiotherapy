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
        'collection/' => 'Pozostałe',
        'extras/' => 'Ścięgna, więzadła, troczki i kość gnykowa',
    ];

    /** Read only the requested gzip member of the local pack. */
    public static function read(array $model): ?string {
        $path = self::ROOT . $model['file'];
        if (!is_readable($path)) {
            return null;
        }
        if (!isset($model['offset'])) {
            $data = file_get_contents($path);
            return $data === false ? null : $data;
        }
        if (!function_exists('gzdecode')) {
            return null;
        }
        $chunk = file_get_contents($path, false, null, $model['offset'], $model['length']);
        if ($chunk === false || strlen($chunk) !== $model['length']) {
            return null;
        }
        $data = @gzdecode($chunk, $model['size']);
        if ($data === false || strlen($data) !== $model['size'] || hash('sha256', $data) !== $model['sha256']) {
            return null;
        }
        return $data;
    }

    /** Public model identifiers and labels only, without storage metadata. */
    public static function directory(): array {
        $items = [];
        foreach (self::models() as $id => $model) {
            if (preg_match('/^FJ[0-9]{4}M?$/D', $id)) {
                $items[] = ['id' => $id, 'label' => $model['label']];
            }
        }
        return $items;
    }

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
                $triangles = ctype_digit($fields[4]) ? (int)$fields[4] : 0;
                if ($dir === 'collection/') {
                    if (count($fields) !== 11) {
                        continue;
                    }
                    [$pack, $fma, $name, , , $digest, $source, $offset, $length, $size, $system] = $fields;
                    $id = explode('_', basename($source))[0];
                    if (!preg_match('/^FJ[0-9]+M?$/D', $id) || !preg_match('/^[0-9]{3}\.bin$/D', $pack)
                        || isset($models[$id]) || !preg_match('/^[0-9a-f]{64}$/D', $digest)
                        || !ctype_digit($offset) || !ctype_digit($length) || !ctype_digit($size)
                        || (int)$length < 1 || (int)$length > 8388608 || (int)$size < 1 || (int)$size > 16777216) {
                        continue;
                    }
                    $models[$id] = [
                        'triangles' => $triangles,
                        'file' => $dir . $pack, 'label' => "$system · $name · $fma · $id",
                        'offset' => (int)$offset, 'length' => (int)$length, 'size' => (int)$size, 'sha256' => $digest,
                    ];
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
                    $models[$id] = ['triangles' => $triangles, 'file' => $dir . $filename, 'label' => "$group · $name · $fma · $id"];
                }
            }
        }
        return $models;
    }
}
