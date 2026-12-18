<?php
declare(strict_types=1);
namespace NextGpt;
require_once __DIR__ . '/ChunkReader.php';
require_once __DIR__ . '/ChunkTransport.php';
require_once __DIR__ . '/WebDavDestination.php';

/** Orchestrates private Nextcloud chunk uploads through an injected DAV transport.
 * Transport must throw on non-success HTTP responses and enforce TLS.
 */
final class UploadCancelled extends \RuntimeException {}

final class ChunkedUpload
{
    private \Closure $request;

    public function __construct(private array $config, ?\Closure $request = null)
    {
        $this->request = $request ?? \Closure::fromCallable(new ChunkTransport());
    }

    /** @param resource $source */
    public function upload(string $path, $source, int $length, ?callable $progress = null, ?callable $cancelled = null): array
    {
        if ($path === '' || !is_resource($source) || get_resource_type($source) !== 'stream'
            || $length <= 0 || $length > ChunkReader::MAX_LENGTH) {
            throw new \InvalidArgumentException('Invalid upload source');
        }
        if (stream_get_meta_data($source)['seekable']) {
            require_once __DIR__ . '/UploadIdentity.php';
            if (ftell($source) !== 0) {
                throw new \InvalidArgumentException('Upload source must start at offset zero');
            }
            UploadIdentity::fingerprint($source, $length, $path);
        }
        $check = static function () use ($cancelled): void {
            if ($cancelled !== null && $cancelled()) {
                throw new UploadCancelled('Upload cancelled');
            }
        };
        $check();
        $target = WebDavDestination::resolve($this->config, 'private', $path);
        $id = bin2hex(random_bytes(16));
        $staging = rtrim($this->config['NC_URL'], '/') . '/remote.php/dav/uploads/'
            . WebDavDestination::path($this->config['NC_LOGIN']) . '/' . $id;
        $headers = $target['headers'] + ['Destination' => $target['url'], 'OC-Total-Length' => (string)$length];
        $send = $this->request;
        $sent = 0;
        $hash = hash_init('sha256');
        $send('MKCOL', $staging, $headers, null);
        try {
            foreach (ChunkReader::read($source, $length) as $index => $data) {
                $check();
                $send('PUT', $staging . '/' . sprintf('%05d', $index), $headers, $data);
                hash_update($hash, $data);
                $sent += strlen($data);
                if ($progress !== null) {
                    $progress($sent, $length);
                }
            }
            $check();
            $send('MOVE', $staging . '/.file', $headers + ['Overwrite' => 'F'], null);
        } catch (\Throwable $e) {
            try {
                $send('DELETE', $staging, $target['headers'], null);
            } catch (\Throwable $ignored) {}
            throw $e;
        }
        return ['bytes' => $sent, 'sha256' => hash_final($hash), 'upload_id' => $id];
    }
}
