<?php
declare(strict_types=1);

namespace NextGpt;

require_once __DIR__ . '/WebDavDestination.php';
require_once __DIR__ . '/WebDavListing.php';

/** Streaming WebDAV transport; configuration must originate from a trusted administrator. */
final class WebDavClient
{
    public function __construct(private array $config) {}

    /** @param resource $stream */
    public function upload(string $scope, string $path, $stream, int $size): int
    {
        return $this->uploadWithDigest($scope, $path, $stream, $size)['status'];
    }

    /** Hash exactly the bytes supplied to cURL, including non-seekable input. */
    public function uploadWithDigest(string $scope, string $path, $stream, int $size): array
    {
        if (!is_resource($stream) || get_resource_type($stream) !== 'stream' || $size < 0) {
            throw new \InvalidArgumentException('Invalid upload stream or size');
        }
        if ($path === '') {
            throw new \InvalidArgumentException('File path required');
        }
        $this->requireCurl();
        $hash = hash_init('sha256');
        $remaining = $size;
        $status = $this->request($scope, $path, [
            CURLOPT_READFUNCTION => static function ($ch, $fd, int $limit) use ($stream, $hash, &$remaining): string {
                if ($remaining === 0) return '';
                $data = fread($stream, min($remaining, $limit));
                if ($data === false || $data === '') throw new \RuntimeException('Incomplete upload input');
                hash_update($hash, $data);
                $remaining -= strlen($data);
                return $data;
            },
            CURLOPT_UPLOAD => true,
            CURLOPT_INFILE => $stream,
            CURLOPT_INFILESIZE => $size,
        ], ['If-None-Match: *', 'Content-Type: application/octet-stream']);
        if ($remaining !== 0) throw new \RuntimeException('Incomplete upload');
        return ['status'=>$status, 'sha256'=>hash_final($hash)];
    }

    /** @param resource $stream */
    public function download(string $scope, string $path, $stream): int
    {
        if (!is_resource($stream) || get_resource_type($stream) !== 'stream') {
            throw new \InvalidArgumentException('Invalid download stream');
        }
        if ($path === '') {
            throw new \InvalidArgumentException('File path required');
        }
        $this->requireCurl();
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

    /** Read small UTF-8 documents or verify a remote object without buffering it. */
    public function inspect(string $scope, string $path, ?string $expected = null): array
    {
        if (trim($path) === '' || ($expected !== null && !preg_match('/^[a-f0-9]{64}$/D', $expected))) {
            throw new \InvalidArgumentException('Invalid path or digest');
        }
        $this->requireCurl();
        $hash = hash_init('sha256');
        $bytes = 0;
        $text = '';
        $etag = null;
        $status = $this->request($scope, $path, [
            CURLOPT_HEADERFUNCTION => static function ($ch,string $line) use (&$etag): int {
                if (str_starts_with($line,'HTTP/')) $etag = null;
                if (stripos($line,'ETag:')===0) {
                    $value = trim(substr($line,5));
                    $etag = self::strongTag($value) ? $value : null;
                }
                return strlen($line);
            },
            CURLOPT_WRITEFUNCTION => static function ($ch, string $data) use ($hash, &$bytes, &$text, $expected): int {
                if (curl_getinfo($ch, CURLINFO_RESPONSE_CODE) !== 200) return strlen($data);
                $bytes += strlen($data);
                if ($expected === null) {
                    if ($bytes > 65536) throw new \InvalidArgumentException('Document too large');
                    $text .= $data;
                }
                hash_update($hash, $data);
                return strlen($data);
            },
        ], []);
        if ($status !== 200) throw new \RuntimeException('Incomplete download');
        $digest = hash_final($hash);
        $result = ['bytes'=>$bytes, 'sha256'=>$digest];
        if ($expected !== null) return $result + ['matches'=>hash_equals($expected, $digest)];
        if (str_contains($text, "\0") || !preg_match('//u', $text)) {
            throw new \InvalidArgumentException('UTF-8 text required');
        }
        return $result + ['text'=>$text,'etag'=>$etag];
    }

    private static function strongTag(string $tag): bool
    {
        return preg_match('/\A"[a-zA-Z0-9._:-]{1,256}"\z/D',$tag)===1;
    }

    public function updateText(string $path,string $text,string $etag,string $baseSha256): array
    {
        if (!preg_match('/^[a-f0-9]{64}$/D',$baseSha256) || !self::strongTag($etag) || strlen($text)>65536 || str_contains($text,"\0")
            || !preg_match('//u',$text) || !in_array(strtolower(pathinfo($path,PATHINFO_EXTENSION)),
                ['txt','md','csv','json','vtt','srt'],true)) {
            throw new \InvalidArgumentException('Invalid document or version');
        }
        try {
            $before = $this->inspect('private',$path);
            if ($before['etag']!==$etag || !hash_equals($baseSha256,$before['sha256'])) {
                return ['updated'=>false,'error'=>'version_conflict'];
            }
            $status = $this->request('private',$path,[
                CURLOPT_CUSTOMREQUEST=>'PUT',
                CURLOPT_POSTFIELDS=>$text,
            ],['If-Match: '.$etag,'Content-Type: text/plain; charset=utf-8']);
        } catch (\RuntimeException $error) {
            if (in_array($error->getCode(),[404,412],true)) {
                return ['updated'=>false,'error'=>'version_conflict'];
            }
            throw $error;
        }
        $digest = hash('sha256',$text);
        try {
            $copy = $this->inspect('private',$path);
            if (hash_equals($digest,$copy['sha256'])) {
                return ['updated'=>true,'verification'=>'verified','etag'=>$copy['etag'],'sha256'=>$digest];
            }
        } catch (\Throwable $ignored) {
            // PUT succeeded. Never retry automatically after an inconclusive readback.
        }
        return ['updated'=>true,'verification'=>'unconfirmed','status'=>$status];
    }

    /** Create a directory within the configured destination. */
    public function mkdir(string $scope, string $path): int
    {
        if ($path === '') {
            throw new \InvalidArgumentException('File path required');
        }
        $this->requireCurl();
        return $this->request($scope, $path, [CURLOPT_CUSTOMREQUEST => 'MKCOL'], []);
    }

    /** Move a file within the same destination without overwriting. */
    public function move(string $scope, string $source, string $destination): int
    {
        return $this->transferResource('MOVE', $scope, $source, $destination);
    }

    public function copy(string $scope, string $source, string $destination): int
    {
        return $this->transferResource('COPY', $scope, $source, $destination);
    }

    private function transferResource(string $method, string $scope, string $source, string $destination): int
    {
        if ($source === '' || $destination === '' || $source === $destination
            || str_starts_with($destination, $source . '/') || str_starts_with($source, $destination . '/')) {
            throw new \InvalidArgumentException('Invalid transfer destination');
        }
        $target = WebDavDestination::resolve($this->config, $scope, $destination);
        $this->requireCurl();
        return $this->request($scope, $source, [CURLOPT_CUSTOMREQUEST => $method], [
            'Destination: ' . $target['url'],
            'Overwrite: F',
        ]);
    }

    /** Return bounded DAV metadata for a directory, including its immediate children. */
    public function listing(string $scope, string $path = ''): string
    {
        return $this->properties($scope, $path, 1);
    }

    /** Read metadata of one resource without enumerating its children. */
    public function stat(string $scope, string $path = ''): array
    {
        $entries = WebDavListing::parse($this->properties($scope, $path, 0));
        if (count($entries) !== 1) {
            throw new \RuntimeException('Unexpected DAV metadata response');
        }
        return $entries[0];
    }

    private function properties(string $scope, string $path, int $depth): string
    {
        $this->requireCurl();
        $xml = '';
        $this->request($scope, $path, [
            CURLOPT_CUSTOMREQUEST => 'PROPFIND',
            CURLOPT_POSTFIELDS => '<?xml version="1.0"?><d:propfind xmlns:d="DAV:"><d:prop><d:displayname/><d:resourcetype/><d:getcontentlength/><d:getcontenttype/><d:getetag/><oc:fileid xmlns:oc="http://owncloud.org/ns"/></d:prop></d:propfind>',
            CURLOPT_WRITEFUNCTION => static function ($ch, string $data) use (&$xml): int {
                if (strlen($xml) + strlen($data) > 8 * 1024 * 1024) {
                    return 0;
                }
                $xml .= $data;
                return strlen($data);
            },
        ], ['Depth: ' . $depth, 'Content-Type: application/xml; charset=utf-8'], true);
        return $xml;
    }

    /** Structured metadata; href values are display metadata, not request targets. */
    public function listEntries(string $scope, string $path = ''): array
    {
        $rows = WebDavListing::parse($this->listing($scope, $path));
        $url = WebDavDestination::resolve($this->config,$scope,$path)['url'];
        $self = rtrim(rawurldecode(parse_url($url, PHP_URL_PATH)), '/');
        return array_values(array_filter($rows, static function ($row) use ($self) {
            return rtrim(rawurldecode((string)parse_url($row['href'], PHP_URL_PATH)), '/') !== $self;
        }));
    }

    private function requireCurl(): void
    {
        if (!extension_loaded('curl')) {
            throw new \RuntimeException('PHP cURL extension required');
        }
    }

    private function request(string $scope, string $path, array $options, array $extra, bool $allowRoot = false): int
    {
        if ($path === '' && !$allowRoot) {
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
                throw new \RuntimeException('WebDAV transfer failed (HTTP ' . $status . ')', $status);
            }
            return $status;
        } finally {
            curl_close($handle);
        }
    }
}
