<?php
declare(strict_types=1);
namespace NextGpt;
require_once __DIR__ . '/AtlasCatalog.php';
require_once __DIR__ . '/WebDavClient.php';
require_once __DIR__ . '/ChunkedUpload.php';
require_once __DIR__ . '/TransferHistory.php';

final class AtlasUpload
{
    public function __construct(private \Closure $mkdir, private \Closure $stat, private \Closure $upload, private ?\Closure $chunked = null, private ?TransferHistory $history = null, private ?\Closure $inspect = null) {}

    public static function fromClient(WebDavClient $client, ?ChunkedUpload $chunked = null, ?TransferHistory $history = null): self
    {
        return new self($client->mkdir(...), $client->stat(...), $client->uploadWithDigest(...), $chunked === null ? null : $chunked->upload(...), $history, $client->inspect(...));
    }

    /** @param resource $source */
    public function save(string $scope, string $atlas, string $name, $source, int $size, ?callable $progress = null, ?callable $cancelled = null): array
    {
        if (!in_array($scope, ['private','public'], true) || !is_resource($source)
            || get_resource_type($source) !== 'stream' || $size < 0) {
            throw new \InvalidArgumentException('Invalid atlas upload');
        }
        $plan = AtlasCatalog::plan($atlas, $name);
        $useChunks = $scope === 'private' && $plan['category'] === 'Filmy' && $size > 10 * 1024 * 1024;
        if ($useChunks && ($this->chunked === null || $size > ChunkReader::MAX_LENGTH)) {
            throw new \InvalidArgumentException('Chunked upload unavailable or size exceeds limit');
        }
        if ($cancelled !== null && !$useChunks) {
            throw new \InvalidArgumentException('Cancellation supported only for chunked uploads');
        }
        $id = $this->history?->begin($scope, $plan['path'], $size);
        $checking = false;
        $mismatch = false;
        $progressWarning = false;
        $report = $progress;
        if ($id !== null) {
            $report = function (int $sent, int $total) use ($id, $progress, &$progressWarning): void {
                try {
                    $this->history->progress($id, $sent);
                } catch (\Throwable $e) {
                    $progressWarning = true;
                }
                if ($progress !== null) {
                    $progress($sent, $total);
                }
            };
        }
        try {
            foreach ($plan['folders'] as $folder) {
                if ($cancelled !== null && $cancelled()) {
                    throw new UploadCancelled('Upload cancelled');
                }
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
            if ($useChunks) {
                $transfer = ($this->chunked)($plan['path'], $source, $size, $report, $cancelled);
                $result = ['path'=>$plan['path'], 'category'=>$plan['category'], 'transfer'=>$transfer];
            } else {
                $status = ($this->upload)($scope, $plan['path'], $source, $size);
                $result = ['path'=>$plan['path'], 'category'=>$plan['category'], 'status'=>is_array($status) ? $status['status'] : $status];
            }
            if ($this->inspect !== null) {
                $digest = $useChunks ? $transfer['sha256'] : $status['sha256'];
                $result['sha256'] = $digest;
                // Public drop folders may only grant write access.
                $result['verification'] = 'skipped_public';
                if ($scope === 'private') {
                    $checking = true;
                    $copy = ($this->inspect)($scope, $plan['path'], $digest);
                    if ($copy['matches'] !== true || $copy['bytes'] !== $size) {
                        $mismatch = true;
                        throw new \RuntimeException('Uploaded copy differs from source');
                    }
                    $result['verification'] = 'verified';
                }
            }
        } catch (\Throwable $e) {
            if ($id !== null) {
                try {
                    if ($checking) {
                        $this->history->unverified($id, $mismatch);
                    } elseif ($e instanceof UploadCancelled) {
                        $this->history->cancel($id);
                    } else {
                        $this->history->finish($id, false);
                    }
                } catch (\Throwable $ignored) {}
            }
            throw $e;
        }
        if ($id !== null) {
            $result['history_id'] = $id;
            try {
                $this->history->finish($id, true);
            } catch (\Throwable $e) {
                // The remote upload already succeeded; do not encourage a duplicate retry.
                $result['history_warning'] = 'history_finalization_failed';
            }
        }
        if ($progressWarning) {
            $result['progress_warning'] = 'history_progress_failed';
        }
        return $result;
    }
}
