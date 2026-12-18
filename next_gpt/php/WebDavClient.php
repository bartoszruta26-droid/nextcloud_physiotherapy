<?php
declare(strict_types=1);

namespace NextGpt;

require_once __DIR__ . '/WebDavDestination.php';

/** Streaming WebDAV transport; configuration must originate from a trusted administrator. */
final class WebDavClient
{
    public function __construct(private array $config) {}

    /** @param resource $stream */
    public function upload(string $scope, string $path, $stream, int $size): int
    {
        if (!is_resource($stream) || get_resource_type($stream) !== 'stream' || $size < 0) {
            throw new \InvalidArgumentException('Invalid upload stream or size');
        }
        return $this->request($scope, $path, [
            CURLOPT_UPLOAD => true,
            CURLOPT_INFILE => $stream,
            CURLOPT_INFILESIZE => $size,
        ], ['If-None-Match: *', 'Content-Type: application/octet-stream']);
    }

    /** @param resource $stream */
    public function download(string $scope, string $path, $stream): int
    {
        if (!is_resource($stream) || get_resource_type($stream) !== 'stream') {
            throw new \InvalidArgumentException('Invalid download stream');
        }
        return $this->request($scope, $path, [
            CURLOPT_WRITEFUNCTION => static function ($ch, string $data) use ($stream): int {
                $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
                if ($status < 200 || $status >= 300) {
                    return strlen($data);
                }
                $written = fwrite($stream, $data);
                return $written === false ? 0 : $written;
            },
        ], []);
    }

    /** Create a directory within the configured destination. */
    public function mkdir(string $scope, string $path): int
    {
        return $this->request($scope, $path, [CURLOPT_CUSTOMREQUEST => 'MKCOL'], []);
    }

    /** Move a file within the same destination without overwriting. */
    public function move(string $scope, string $source, string $destination): int
    {
        if ($destination === '' || $source === $destination) {
            throw new \InvalidArgumentException('Invalid move destination');
        }
        $target = WebDavDestination::resolve($this->config, $scope, $destination);
        return $this->request($scope, $source, [CURLOPT_CUSTOMREQUEST => 'MOVE'], [
            'Destination: ' . $target['url'],
            'Overwrite: F',
        ]);
    }

    private function request(string $scope, string $path, array $options, array $extra): int
    {
        if ($path === '') {
            throw new \InvalidArgumentException('File path required');
        }
        $target = WebDavDestination::resolve($this->config, $scope, $path);
        $headers = $extra;
        foreach ($target['headers'] as $name => $value) {
            $headers[] = $name . ': ' . $value;
        }
        if (!extension_loaded('curl')) {
            throw new \RuntimeException('PHP cURL extension required');
        }
        $handle = curl_init($target['url']);
        if ($handle === false) {
            throw new \RuntimeException('Cannot initialize WebDAV transport');
        }
        try {
            if (!curl_setopt_array($handle, $options + [
                CURLOPT_HTTPHEADER => $headers,
                CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
                CURLOPT_FOLLOWLOCATION => false,
                CURLOPT_SSL_VERIFYPEER => true,
                CURLOPT_SSL_VERIFYHOST => 2,
                CURLOPT_CONNECTTIMEOUT => 15,
                CURLOPT_TIMEOUT => 900,
                CURLOPT_FAILONERROR => true,
                CURLOPT_PROXY => '',
                CURLOPT_WRITEFUNCTION => static fn($ch, string $data): int => strlen($data),
            ])) {
                throw new \RuntimeException('Cannot configure WebDAV transport');
            }
            $ok = curl_exec($handle);
            $status = (int) curl_getinfo($handle, CURLINFO_RESPONSE_CODE);
            if ($ok === false || $status < 200 || $status >= 300) {
                throw new \RuntimeException('WebDAV transfer failed (HTTP ' . $status . ')');
            }
            return $status;
        } finally {
            curl_close($handle);
        }
    }
}
