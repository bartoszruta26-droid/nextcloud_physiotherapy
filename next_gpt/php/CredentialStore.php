<?php
declare(strict_types=1);
namespace NextGpt;
require_once __DIR__ . '/CredentialCipher.php';

/** Encrypted configuration in a dedicated, administrator-owned private directory. */
final class CredentialStore
{
    public function __construct(private string $file, private CredentialCipher $cipher) {}

    private function checkDirectory(): void
    {
        $dir = dirname($this->file);
        if (!is_dir($dir) || is_link($dir) || (fileperms($dir) & 0077) !== 0) {
            throw new \RuntimeException('Private configuration directory required');
        }
    }

    public function load(): array
    {
        $this->checkDirectory();
        if (is_link($this->file)) {
            throw new \RuntimeException('Symbolic configuration link rejected');
        }
        if (!file_exists($this->file)) {
            return [];
        }
        if (!is_file($this->file) || (fileperms($this->file) & 0077) !== 0
            || filesize($this->file) > 1048576) {
            throw new \RuntimeException('Invalid configuration file');
        }
        $raw = file_get_contents($this->file);
        if ($raw === false) {
            throw new \RuntimeException('Cannot read configuration');
        }
        $data = json_decode($this->cipher->decrypt($raw), true, 32, JSON_THROW_ON_ERROR);
        if (!is_array($data)) {
            throw new \RuntimeException('Invalid configuration data');
        }
        return $data;
    }

    public function save(array $config): void
    {
        $this->checkDirectory();
        if (is_link($this->file)) {
            throw new \RuntimeException('Symbolic configuration link rejected');
        }
        $payload = $this->cipher->encrypt(json_encode($config, JSON_THROW_ON_ERROR, 32));
        if (strlen($payload) > 1048576) {
            throw new \InvalidArgumentException('Configuration too large');
        }
        $tmp = dirname($this->file) . '/.next-gpt-' . bin2hex(random_bytes(16));
        $handle = fopen($tmp, 'xb');
        if ($handle === false) {
            throw new \RuntimeException('Cannot create configuration');
        }
        try {
            if (!chmod($tmp, 0600) || fwrite($handle, $payload) !== strlen($payload)
                || !fflush($handle) || !fsync($handle)) {
                throw new \RuntimeException('Cannot persist configuration');
            }
            fclose($handle);
            if (!rename($tmp, $this->file)) {
                throw new \RuntimeException('Cannot replace configuration');
            }
        } finally {
            if (is_resource($handle)) {
                fclose($handle);
            }
            if (file_exists($tmp)) {
                unlink($tmp);
            }
        }
    }
}
