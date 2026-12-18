<?php
declare(strict_types=1);
namespace NextGpt;
require_once __DIR__.'/AtlasCatalog.php';

final class ActionAttachment
{
    public static function receive(array $input, callable $publish, ?callable $fetch = null): array
    {
        $refs = $input['openaiFileIdRefs'] ?? null;
        $name = $input['name'] ?? null;
        $atlas = $input['atlas'] ?? null;
        $scope = $input['scope'] ?? 'private';
        if (!is_array($refs) || array_keys($refs) !== [0] || !is_array($refs[0])
            || !is_string($name) || !is_string($atlas) || !in_array($scope, ['private','public'], true)) {
            throw new \InvalidArgumentException('Invalid attachment');
        }
        AtlasCatalog::plan($atlas, $name);
        $source = $refs[0]['name'] ?? null;
        $url = $refs[0]['download_link'] ?? null;
        if (!is_string($source) || !str_contains($source, '.')
            || strcasecmp(pathinfo($source, PATHINFO_EXTENSION), pathinfo($name, PATHINFO_EXTENSION)) !== 0
            || !is_string($url) || strlen($url) > 16384
            || !preg_match('~\Ahttps://[a-z0-9-]{1,63}\.oaiusercontent\.com(?::443)?/[^\x00-\x20\x7f\\\\#]+\z~iD', $url)) {
            throw new \InvalidArgumentException('Invalid attachment source');
        }
        $limit = match (AtlasCatalog::kind($name)) {
            'video' => 256 * 1048576,
            'text', 'captions' => 1048576,
            default => 32 * 1048576,
        };
        $stream = tmpfile();
        if (!$stream) throw new \RuntimeException('Staging unavailable');
        $size = 0;
        $failed = false;
        try {
            $write = static function (string $bytes) use ($stream, $limit, &$size, &$failed): int {
                $n = strlen($bytes);
                if ($failed || $size + $n > $limit || fwrite($stream, $bytes) !== $n) {
                    $failed = true;
                    return 0;
                }
                $size += $n;
                return $n;
            };
            $status = ($fetch ?? self::download(...))($url, $write);
            if ($failed || $status !== 200 || !$size || !rewind($stream)) {
                throw new \RuntimeException('Incomplete attachment');
            }
            return $publish(['scope'=>$scope,'atlas'=>$atlas,'name'=>$name], $stream, $size);
        } finally {
            fclose($stream);
        }
    }

    private static function download(string $url, callable $write): int
    {
        $ch = curl_init($url);
        if (!$ch || !curl_setopt_array($ch, [
            CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
            CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_CONNECTTIMEOUT => 10,
            CURLOPT_TIMEOUT => 120,
            CURLOPT_FAILONERROR => true,
            CURLOPT_WRITEFUNCTION => static fn($handle, string $data): int => $write($data),
        ]) || !curl_exec($ch)) {
            throw new \RuntimeException('Attachment download failed');
        }
        return (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    }
}
