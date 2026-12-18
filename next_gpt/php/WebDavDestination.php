<?php
declare(strict_types=1);

namespace NextGpt;

final class WebDavDestination
{
    public static function path(string $value): string
    {
        if (preg_match('/[\\\\%\x00-\x1f\x7f]/', $value)) {
            throw new \InvalidArgumentException('Invalid path');
        }
        $parts = explode('/', $value);
        foreach ($parts as $part) {
            if ($part === '' || trim($part) !== $part || str_starts_with($part, '.')) {
                throw new \InvalidArgumentException('Invalid path segment');
            }
        }
        return implode('/', array_map('rawurlencode', $parts));
    }

    /** @return array{url:string,headers:array<string,string>} */
    public static function resolve(array $cfg, string $scope, string $name = ''): array
    {
        $server = rtrim($cfg['NC_URL'] ?? '', '/');
        $parsed = parse_url($server);
        if (!$parsed || ($parsed['scheme'] ?? '') !== 'https' || empty($parsed['host'])
            || isset($parsed['user'], $parsed['pass']) || isset($parsed['user'])
            || isset($parsed['query']) || isset($parsed['fragment'])
            || preg_match('/[\x00-\x20\x7f\\\\]/', $server)) {
            throw new \InvalidArgumentException('Invalid Nextcloud URL');
        }
        if ($scope === 'private') {
            $user = $cfg['NC_LOGIN'] ?? '';
            $password = $cfg['NC_PASSWORD'] ?? '';
            if ($password === '' || str_contains($user, '/') || str_contains($user, ':')) {
                throw new \InvalidArgumentException('Invalid credentials');
            }
            $root = '/remote.php/dav/files/' . self::path($user) . '/' . self::path($cfg['NC_FOLDER'] ?? '');
        } elseif ($scope === 'public' && !empty($cfg['NC_SHARE_TOKEN'])) {
            $user = $cfg['NC_SHARE_TOKEN'];
            $password = $cfg['NC_SHARE_PASSWORD'] ?? '';
            if (str_contains($user, ':')) {
                throw new \InvalidArgumentException('Invalid share token');
            }
            $root = '/public.php/webdav';
        } else {
            throw new \InvalidArgumentException('Disabled destination');
        }
        return [
            'url' => $server . $root . '/' . ($name === '' ? '' : self::path($name)),
            'headers' => [
                'Authorization' => 'Basic ' . base64_encode($user . ':' . $password),
                'X-Requested-With' => 'XMLHttpRequest',
            ],
        ];
    }
}
