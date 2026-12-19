<?php
declare(strict_types=1);
namespace PhysiotherapyShared\Api\V1;

/**
 * Internal capability registry. Discovery is not authorization.
 * Adapters must enforce the current user's permissions on every operation.
 */
final class ServiceRegistry
{
    private array $services = [];
    private const MODULES = ['next_gpt','physiotherapy','patients','anatomy_atlas','exercise_atlas','dicom_viewer_plus'];

    public static function resourceId(string $module, string $kind, string $id): string
    {
        if (!in_array($module, self::MODULES, true)
            || !preg_match('/\A[a-z][a-z0-9_]{0,63}\z/', $kind)
            || !preg_match('/\A[A-Za-z0-9._~-]{1,128}\z/', $id)) {
            throw new \InvalidArgumentException('Invalid resource identifier');
        }
        return $module.':'.$kind.':'.$id;
    }

    public function register(string $module, string $service, string $version, callable $handler): void
    {
        self::resourceId($module, 'service', $service);
        if (!preg_match('/\A(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})\z/', $version)) {
            throw new \InvalidArgumentException('Invalid service version');
        }
        $key = $module.':'.$service;
        if (isset($this->services[$key][$version])) {
            throw new \LogicException('Duplicate service version');
        }
        $this->services[$key][$version] = $handler;
    }

    public function discover(): array
    {
        $result = [];
        foreach ($this->services as $key => $versions) {
            $available = array_keys($versions);
            usort($available, 'version_compare');
            $result[$key] = $available;
        }
        ksort($result);
        return $result;
    }

    public function resolve(string $module, string $service, string $minimum): ?callable
    {
        self::resourceId($module, 'service', $service);
        if (!preg_match('/\A(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})\z/', $minimum)) {
            throw new \InvalidArgumentException('Invalid minimum version');
        }
        $versions = $this->services[$module.':'.$service] ?? [];
        $major = explode('.', $minimum)[0];
        $best = null;
        foreach ($versions as $version => $handler) {
            if (explode('.', $version)[0] !== $major || version_compare($version, $minimum, '<')) {
                continue;
            }
            // Pre-1.0 contracts require exact compatibility.
            if ($major === '0' && $version !== $minimum) { continue; }
            if ($best === null || version_compare($version, $best, '>')) { $best = $version; }
        }
        return $best === null ? null : $versions[$best];
    }

    public static function unavailable(): array
    {
        return ['apiVersion'=>'1.0.0','error'=>['code'=>'DEPENDENCY_UNAVAILABLE',
            'message'=>'Required service is unavailable or incompatible.']];
    }
}
