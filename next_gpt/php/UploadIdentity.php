<?php
declare(strict_types=1);
namespace NextGpt;
require_once __DIR__ . '/ChunkReader.php';

/** Validate a local source before a previously recorded upload can be resumed. */
final class UploadIdentity
{
    /** @param resource $source */
    public static function fingerprint($source, int $length, string $destination): string
    {
        if (!is_resource($source) || get_resource_type($source) !== 'stream'
            || $length <= 0 || $length > ChunkReader::MAX_LENGTH
            || $destination === '' || !stream_get_meta_data($source)['seekable']) {
            throw new \InvalidArgumentException('Invalid resumable source');
        }
        $position = ftell($source);
        if ($position === false || fseek($source, 0) !== 0) {
            throw new \RuntimeException('Cannot seek source');
        }
        try {
            $hash = hash_init('sha256');
            hash_update($hash, hash('sha256', $destination, true));
            foreach (ChunkReader::read($source, $length) as $data) {
                hash_update($hash, $data);
            }
            if (fread($source, 1) !== '' || !feof($source)) {
                throw new \RuntimeException('Source length mismatch');
            }
            return hash_final($hash);
        } finally {
            if (fseek($source, $position) !== 0) {
                throw new \RuntimeException('Cannot restore source position');
            }
        }
    }
}
