<?php
declare(strict_types=1);

namespace NextGpt;

/** Bounded-memory chunk reader for the Nextcloud DAV upload protocol. */
final class ChunkReader
{
    public const DEFAULT_SIZE = 10 * 1024 * 1024;
    public const MAX_LENGTH = 8 * 1024 * 1024 * 1024;

    /** @param resource $source
     * @return \Generator<int,string>
     */
    public static function read($source, int $length, int $chunkSize = self::DEFAULT_SIZE): \Generator
    {
        if (!is_resource($source) || get_resource_type($source) !== 'stream'
            || $length <= 0 || $length > self::MAX_LENGTH
            || $chunkSize <= 0 || $chunkSize > self::DEFAULT_SIZE
            || intdiv($length - 1, $chunkSize) >= 10000) {
            throw new \InvalidArgumentException('Invalid chunk source or dimensions');
        }
        $remaining = $length;
        $index = 1;
        while ($remaining > 0) {
            $size = min($remaining, $chunkSize);
            $data = '';
            while (strlen($data) < $size) {
                $block = fread($source, $size - strlen($data));
                if ($block === false || $block === '') {
                    throw new \RuntimeException('Incomplete chunk source');
                }
                $data .= $block;
            }
            $remaining -= $size;
            yield $index++ => $data;
        }
    }
}
