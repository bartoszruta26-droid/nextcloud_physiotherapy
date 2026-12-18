<?php
declare(strict_types=1);
namespace NextGpt;

/** Authenticated encryption for credentials; keep the key outside the database. */
final class CredentialCipher
{
    public function __construct(private string $key)
    {
        if (!extension_loaded('sodium')) {
            throw new \RuntimeException('PHP sodium extension required');
        }
        if (strlen($key) !== SODIUM_CRYPTO_SECRETBOX_KEYBYTES) {
            throw new \InvalidArgumentException('Invalid credential key length');
        }
    }

    public function encrypt(string $secret): string
    {
        $nonce = random_bytes(SODIUM_CRYPTO_SECRETBOX_NONCEBYTES);
        return 'v1:' . base64_encode($nonce . sodium_crypto_secretbox($secret, $nonce, $this->key));
    }

    public function decrypt(string $encoded): string
    {
        if (!str_starts_with($encoded, 'v1:')) {
            throw new \InvalidArgumentException('Unknown credential format');
        }
        $raw = base64_decode(substr($encoded, 3), true);
        $n = SODIUM_CRYPTO_SECRETBOX_NONCEBYTES;
        if ($raw === false || strlen($raw) < $n + SODIUM_CRYPTO_SECRETBOX_MACBYTES) {
            throw new \InvalidArgumentException('Invalid encrypted credential');
        }
        $plain = sodium_crypto_secretbox_open(substr($raw, $n), substr($raw, 0, $n), $this->key);
        if ($plain === false) {
            throw new \RuntimeException('Credential authentication failed');
        }
        return $plain;
    }
}
