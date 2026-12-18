<?php
declare(strict_types=1);
require_once __DIR__ . '/MasterKeyProvider.php';
use NextGpt\MasterKeyProvider;
$key = random_bytes(32);
if (MasterKeyProvider::decode(base64_encode($key)) !== $key) {
    throw new LogicException('Key decoding failed');
}
foreach (['', 'invalid!', base64_encode(random_bytes(31)), base64_encode($key)."\n"] as $bad) {
    try {
        MasterKeyProvider::decode($bad);
        throw new LogicException('Invalid key accepted');
    } catch (InvalidArgumentException $e) {}
}
$name = MasterKeyProvider::VARIABLE;
$old = getenv($name);
try {
    putenv($name);
    try {
        MasterKeyProvider::fromEnvironment();
        throw new LogicException('Missing key accepted');
    } catch (RuntimeException $e) {}
    putenv($name.'='.base64_encode($key));
    $cipher = MasterKeyProvider::fromEnvironment();
    if ($cipher->decrypt($cipher->encrypt('test')) !== 'test') {
        throw new LogicException('Cipher initialization failed');
    }
} finally {
    putenv($old === false ? $name : $name.'='.$old);
}
echo "Master key tests passed\n";
