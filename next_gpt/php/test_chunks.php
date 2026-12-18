<?php
declare(strict_types=1);
require_once __DIR__ . '/ChunkReader.php';
use NextGpt\ChunkReader;

$s = fopen('php://temp', 'w+b');
try {
    fwrite($s, 'abcdefghijk');
    rewind($s);
    $parts = iterator_to_array(ChunkReader::read($s, 11, 4));
    if ($parts !== [1 => 'abcd', 2 => 'efgh', 3 => 'ijk']) {
        throw new RuntimeException('Unexpected chunk boundaries');
    }
    rewind($s);
    try {
        iterator_to_array(ChunkReader::read($s, 12, 4));
        throw new LogicException('Expected incomplete source rejection');
    } catch (RuntimeException $e) {
        if ($e->getMessage() !== 'Incomplete chunk source') {
            throw $e;
        }
    }
    foreach ([0, -1, 10001] as $length) {
        try {
            iterator_to_array(ChunkReader::read($s, $length, 1));
            throw new LogicException('Expected invalid dimensions rejection');
        } catch (InvalidArgumentException $e) {}
    }
} finally {
    fclose($s);
}
echo "Chunk reader tests passed\n";
