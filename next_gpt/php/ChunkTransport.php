<?php
declare(strict_types=1);
namespace NextGpt;

/** HTTPS transport for internally generated chunk upload URLs. */
final class ChunkTransport
{
    public function __invoke(string $method, string $url, array $headers, ?string $body): void
    {
        if (!in_array($method, ['MKCOL','PUT','MOVE','DELETE'], true)
            || parse_url($url, PHP_URL_SCHEME) !== 'https') {
            throw new \InvalidArgumentException('Invalid DAV request');
        }
        if (!extension_loaded('curl')) {
            throw new \RuntimeException('PHP cURL extension required');
        }
        $lines = [];
        foreach ($headers as $name => $value) {
            if (!preg_match('/^[A-Za-z0-9-]+$/D', $name) || preg_match('/[\r\n\x00]/', $value)) {
                throw new \InvalidArgumentException('Invalid DAV header');
            }
            $lines[] = $name . ': ' . $value;
        }
        // Only PUT of the same numbered chunk is safe to retry automatically.
        for ($attempt = 1; ; $attempt++) {
            try {
                $this->send($method, $url, $lines, $body);
                return;
            } catch (\RuntimeException $e) {
                if ($method !== 'PUT' || $attempt >= 3
                    || !in_array($e->getCode(), [408, 429, 500, 502, 503, 504, -7, -28, -55, -56], true)) {
                    throw $e;
                }
                usleep(250000 * (2 ** ($attempt - 1)));
            }
        }
    }

    private function send(string $method, string $url, array $lines, ?string $body): void
    {
        $ch = curl_init($url);
        if ($ch === false) {
            throw new \RuntimeException('Cannot initialize DAV transport');
        }
        try {
            $options = [
                CURLOPT_CUSTOMREQUEST => $method,
                CURLOPT_HTTPHEADER => $lines,
                CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
                CURLOPT_FOLLOWLOCATION => false,
                CURLOPT_SSL_VERIFYPEER => true,
                CURLOPT_SSL_VERIFYHOST => 2,
                CURLOPT_PROXY => '',
                CURLOPT_CONNECTTIMEOUT => 15,
                CURLOPT_TIMEOUT => 900,
                CURLOPT_WRITEFUNCTION => static fn($ch, string $data): int => strlen($data),
            ];
            if ($body !== null) {
                $options[CURLOPT_POSTFIELDS] = $body;
            }
            if (!curl_setopt_array($ch, $options)) {
                throw new \RuntimeException('Cannot configure DAV transport');
            }
            $ok = curl_exec($ch);
            $status = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
            if ($ok === false || $status < 200 || $status >= 300) {
                throw new \RuntimeException('DAV request failed (HTTP ' . $status . ')', $ok === false ? -curl_errno($ch) : $status);
            }
        } finally {
            curl_close($ch);
        }
    }
}
