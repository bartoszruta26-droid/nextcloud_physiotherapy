<?php
declare(strict_types=1);
require_once __DIR__ . '/CredentialCipher.php';
use NextGpt\CredentialCipher;
$key = random_bytes(32);
$cipher = new CredentialCipher($key);
$a = $cipher->encrypt('test-secret');
$b = $cipher->encrypt('test-secret');
if ($a === $b || $cipher->decrypt($a) !== 'test-secret' || $cipher->decrypt($cipher->encrypt('')) !== '') {
    throw new RuntimeException('Credential round trip failed');
}
$raw = base64_decode(substr($a, 3), true);
$raw[strlen($raw)-1] = chr(ord($raw[strlen($raw)-1]) ^ 1);
foreach ([[$cipher, 'v1:' . base64_encode($raw)], [new CredentialCipher(random_bytes(32)), $a]] as [$c, $value]) {
    try {
        $c->decrypt($value);
        throw new LogicException('Expected authentication failure');
    } catch (RuntimeException $e) {
        if ($e->getMessage() !== 'Credential authentication failed') {
            throw $e;
        }
    }
}
echo "Credential encryption tests passed\n";
