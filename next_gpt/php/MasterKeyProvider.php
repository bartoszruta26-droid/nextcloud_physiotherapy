<?php
declare(strict_types=1);
namespace NextGpt;
require_once __DIR__ . '/CredentialCipher.php';

/** Read a dedicated PHP encryption key from the service environment. */
final class MasterKeyProvider
{
    public const VARIABLE = 'NEXT_GPT_PHP_MASTER_KEY';

    public static function decode(string $encoded): string
    {
        $key = base64_decode($encoded, true);
        if ($key === false || strlen($key) !== 32 || base64_encode($key) !== $encoded) {
            throw new \InvalidArgumentException('Invalid master key format');
        }
        return $key;
    }

    public static function fromEnvironment(): CredentialCipher
    {
        $value = getenv(self::VARIABLE);
        if ($value === false || $value === '') {
            throw new \RuntimeException('Master key not configured');
        }
        return new CredentialCipher(self::decode($value));
    }
}
