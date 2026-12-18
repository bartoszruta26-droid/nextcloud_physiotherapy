<?php
declare(strict_types=1);

require_once __DIR__ . '/WebDavDestination.php';
require_once __DIR__ . '/WebDavClient.php';

use NextGpt\WebDavDestination;
use NextGpt\WebDavClient;

function check(bool $condition, string $message): void {
    if (!$condition) {
        throw new RuntimeException($message);
    }
}
function rejects(callable $fn): void {
    try {
        $fn();
    } catch (InvalidArgumentException $e) {
        return;
    }
    throw new RuntimeException('Expected invalid argument rejection');
}

$config = [
    'NC_URL' => 'https://cloud.example.test/nextcloud',
    'NC_LOGIN' => 'alice',
    'NC_PASSWORD' => 'test-only',
    'NC_FOLDER' => 'Atlas ćwiczeń',
    'NC_SHARE_TOKEN' => 'example-token',
];
$private = WebDavDestination::resolve($config, 'private', 'films/a b.mp4');
check($private['url'] === 'https://cloud.example.test/nextcloud/remote.php/dav/files/alice/Atlas%20%C4%87wicze%C5%84/films/a%20b.mp4', 'Private URL encoding');
check($private['headers']['Authorization'] === 'Basic ' . base64_encode('alice:test-only'), 'Private authorization');
$public = WebDavDestination::resolve($config, 'public', 'image.png');
check($public['url'] === 'https://cloud.example.test/nextcloud/public.php/webdav/image.png', 'Public URL');
check($public['headers']['Authorization'] === 'Basic ' . base64_encode('example-token:'), 'Public authorization');
foreach (['../a', 'a//b', '%2e%2e/a', 'a\\b', "a\nb", ' a', '/a', '.hidden'] as $bad) {
    rejects(static fn() => WebDavDestination::path($bad));
}
foreach (['http://example.test', 'https://user@example.test', 'https://example.test?x=1', 'https://example.test/#x'] as $bad) {
    rejects(static fn() => WebDavDestination::resolve(array_replace($config, ['NC_URL' => $bad]), 'private'));
}
rejects(static fn() => WebDavDestination::resolve($config, 'unknown'));
rejects(static fn() => WebDavDestination::resolve(array_replace($config, ['NC_SHARE_TOKEN' => '']), 'public'));
$client = new WebDavClient($config);
rejects(static fn() => $client->upload('private', 'a', null, 1));
rejects(static fn() => $client->download('private', 'a', null));
$stream = fopen('php://temp', 'w+b');
try {
    rejects(static fn() => $client->upload('private', 'a', $stream, -1));
    rejects(static fn() => $client->download('private', '', $stream));
} finally {
    fclose($stream);
}
rejects(static fn() => $client->move('private', 'a', ''));
rejects(static fn() => $client->move('private', 'a', 'a'));
rejects(static fn() => $client->move('private', 'a', '../outside'));
echo "WebDAV validation tests passed\n";
