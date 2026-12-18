<?php
declare(strict_types=1);
namespace NextGpt;
require_once __DIR__ . '/AtlasCatalog.php';
require_once __DIR__ . '/WebDavClient.php';

final class AtlasUpload
{
    public function __construct(private \Closure $mkdir, private \Closure $stat, private \Closure $upload) {}

    public static function fromClient(WebDavClient $client): self
    {
        return new self($client->mkdir(...), $client->stat(...), $client->upload(...));
    }

    /** @param resource $source */
    public function save(string $scope, string $atlas, string $name, $source, int $size): array
    {
        if (!in_array($scope, ['private','public'], true) || !is_resource($source)
            || get_resource_type($source) !== 'stream' || $size < 0) {
            throw new \InvalidArgumentException('Invalid atlas upload');
        }
        $plan = AtlasCatalog::plan($atlas, $name);
        foreach ($plan['folders'] as $folder) {
            try {
                ($this->mkdir)($scope, $folder);
            } catch (\RuntimeException $e) {
                if ($e->getCode() !== 405) {
                    throw $e;
                }
                $entry = ($this->stat)($scope, $folder);
                if (($entry['directory'] ?? false) !== true) {
                    throw new \RuntimeException('Atlas folder conflicts with existing file');
                }
            }
        }
        $status = ($this->upload)($scope, $plan['path'], $source, $size);
        return ['path'=>$plan['path'], 'category'=>$plan['category'], 'status'=>$status];
    }
}
