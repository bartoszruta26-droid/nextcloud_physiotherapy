<?php
declare(strict_types=1);
require_once __DIR__ . '/UploadIdentity.php';
use NextGpt\UploadIdentity;
$s = fopen('php://temp','w+b');
try {
    fwrite($s,'abc');
    fseek($s,1);
    $a = UploadIdentity::fingerprint($s,3,'https://example.test/a');
    if (ftell($s)!==1 || $a===UploadIdentity::fingerprint($s,3,'https://example.test/b')) {
        throw new RuntimeException('Identity binding failed');
    }
    foreach ([2,4] as $length) {
        try {
            UploadIdentity::fingerprint($s,$length,'https://example.test/a');
            throw new LogicException('Expected length rejection');
        } catch (RuntimeException $e) {}
        if (ftell($s)!==1) { throw new RuntimeException('Position not restored'); }
    }
    rewind($s);
    fwrite($s,'xyz');
    if ($a===UploadIdentity::fingerprint($s,3,'https://example.test/a')) {
        throw new RuntimeException('Modified source accepted');
    }
} finally { fclose($s); }
echo "Upload identity tests passed\n";
