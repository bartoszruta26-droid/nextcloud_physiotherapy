<?php
declare(strict_types=1);
namespace NextGpt;
require_once __DIR__ . '/CredentialStore.php';
require_once __DIR__ . '/WebDavDestination.php';

/** Administrator-only configuration service; HTTP authorization belongs to the caller. */
final class SettingsController
{
    private const FIELDS = ['NC_URL','NC_LOGIN','NC_PASSWORD','NC_FOLDER','NC_SHARE_TOKEN','NC_SHARE_PASSWORD'];
    public function __construct(private CredentialStore $store) {}

    public function save(array $config): void
    {
        foreach ($config as $key => $value) {
            if (!in_array($key, self::FIELDS, true) || !is_string($value)
                || strlen($value) > 4096 || preg_match('/[\x00-\x1f\x7f]/', $value)) {
                throw new \InvalidArgumentException('Invalid configuration field');
            }
        }
        $config += array_fill_keys(self::FIELDS, '');
        $private = $config['NC_LOGIN'] !== '' || $config['NC_PASSWORD'] !== '' || $config['NC_FOLDER'] !== '';
        $public = $config['NC_SHARE_TOKEN'] !== '';
        if (!$private && !$public) {
            throw new \InvalidArgumentException('At least one destination required');
        }
        if ($private) {
            WebDavDestination::resolve($config, 'private');
        }
        if ($public) {
            WebDavDestination::resolve($config, 'public');
        } elseif ($config['NC_SHARE_PASSWORD'] !== '') {
            throw new \InvalidArgumentException('Share token required');
        }
        $this->store->save($config);
    }

    /** Never expose passwords or share tokens to the panel. */
    public function summary(): array
    {
        $config = $this->store->load();
        return [
            'url' => $config['NC_URL'] ?? '',
            'login' => $config['NC_LOGIN'] ?? '',
            'folder' => $config['NC_FOLDER'] ?? '',
            'private_configured' => !empty($config['NC_PASSWORD']),
            'public_configured' => !empty($config['NC_SHARE_TOKEN']),
        ];
    }
}
