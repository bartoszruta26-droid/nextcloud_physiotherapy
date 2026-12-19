<?php
declare(strict_types=1);
// CLI only; run against a dedicated synthetic fixture account.
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
function requiredEnv(string $name): string {
    $value = getenv($name);
    if ($value === false || $value === '') { throw new RuntimeException("Missing ".$name); }
    return $value;
}
function request(string $base, string $token, string $operation, array $data): array {
    $ch = curl_init(rtrim($base, '/').'/'.$operation);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode($data, JSON_THROW_ON_ERROR),
        CURLOPT_HTTPHEADER => ['Authorization: Bearer '.$token, 'Content-Type: application/json'],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 180,
    ]);
    $raw = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);
    if ($raw === false || $status < 200 || $status >= 300) {
        throw new RuntimeException($operation.' failed; HTTP '.$status);
    }
    $decoded = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
    if (!is_array($decoded)) { throw new RuntimeException('Invalid response'); }
    return $decoded;
}
if (getenv('NEXT_GPT_LIVE_URL') === false && getenv('NEXT_GPT_LIVE_TOKEN') === false
    && getenv('NEXT_GPT_LIVE_FIXTURE_PATH') === false && getenv('NEXT_GPT_LIVE_FIXTURE_LOCAL') === false) {
    echo "SKIP live acceptance: no fixture configured\n";
    exit(0);
}
try {
    $base = requiredEnv('NEXT_GPT_LIVE_URL');
    $parts = parse_url($base);
    if (!is_array($parts) || ($parts['scheme'] ?? '') !== 'https' ||
        empty($parts['host']) || isset($parts['user'], $parts['pass']) ||
        isset($parts['user']) || isset($parts['query']) || isset($parts['fragment'])) {
        throw new RuntimeException('HTTPS gateway URL required, without credentials or query');
    }
    $token = requiredEnv('NEXT_GPT_LIVE_TOKEN');
    $path = requiredEnv('NEXT_GPT_LIVE_FIXTURE_PATH');
    $local = requiredEnv('NEXT_GPT_LIVE_FIXTURE_LOCAL');
    if (!is_file($local) || filesize($local) > 65536) {
        throw new RuntimeException('Fixture must be a local text file of at most 64 KiB');
    }
    $sha = hash_file('sha256', $local);
    if ($sha === false) { throw new RuntimeException('Cannot hash fixture'); }
    request($base, $token, 'browse', ['scope'=>'private','path'=>'']);
    echo "PASS browse\n";
    $read = request($base, $token, 'readText', ['scope'=>'private','path'=>$path]);
    if (($read['sha256'] ?? null) !== $sha) { throw new RuntimeException('readText hash mismatch'); }
    echo "PASS readText\n";
    $verified = request($base, $token, 'verifyFile', ['scope'=>'private','path'=>$path,'sha256'=>$sha]);
    if (($verified['matches'] ?? null) !== true) { throw new RuntimeException('Positive integrity check failed'); }
    $wrong = ($sha[0] === '0' ? '1' : '0').substr($sha, 1);
    $negative = request($base, $token, 'verifyFile', ['scope'=>'private','path'=>$path,'sha256'=>$wrong]);
    if (($negative['matches'] ?? null) !== false) { throw new RuntimeException('Negative integrity check failed'); }
    echo "PASS integrity positive and negative\n";
    exit(0);
} catch (Throwable $e) {
    // Do not print exception details: URLs, response data or paths may contain secrets.
    fwrite(STDERR, "FAIL live acceptance; inspect local gateway logs securely.\n");
    exit(1);
}
