<?php
declare(strict_types=1);
namespace NextGpt;
require_once __DIR__ . '/WebDavClient.php';

/** Read-only connection diagnostics; never return credentials or remote error bodies. */
final class ConnectionTester
{
    private \Closure $stat;

    public function __construct(private array $config, ?\Closure $stat = null)
    {
        $this->stat = $stat ?? \Closure::fromCallable([new WebDavClient($config), 'stat']);
    }

    public function check(string $scope): array
    {
        try {
            WebDavDestination::resolve($this->config, $scope);
            $entry = ($this->stat)($scope, '');
            return !empty($entry['directory'])
                ? ['ok' => true, 'code' => 'reachable']
                : ['ok' => false, 'code' => 'not_directory'];
        } catch (\InvalidArgumentException $e) {
            return ['ok' => false, 'code' => 'invalid_configuration'];
        } catch (\RuntimeException $e) {
            $status = $e->getCode();
            return ['ok' => false, 'code' => match ($status) {
                401 => 'authentication_failed',
                403 => 'access_denied',
                404 => 'not_found',
                429 => 'rate_limited',
                500, 502, 503, 504 => 'server_unavailable',
                default => 'connection_failed',
            }];
        }
    }
}
