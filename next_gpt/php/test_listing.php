<?php
declare(strict_types=1);
require_once __DIR__ . '/WebDavListing.php';
use NextGpt\WebDavListing;

$xml = '<d:multistatus xmlns:d="DAV:"><d:response><d:href>/atlas/a.png</d:href><d:propstat><d:prop><d:displayname>a.png</d:displayname><d:getcontentlength>12</d:getcontentlength><d:getcontenttype>image/png</d:getcontenttype></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat><d:propstat><d:prop><d:getcontentlength>99</d:getcontentlength></d:prop><d:status>HTTP/1.1 404 Not Found</d:status></d:propstat></d:response></d:multistatus>';
$rows = WebDavListing::parse($xml);
if (count($rows) !== 1 || $rows[0]['size'] !== 12 || $rows[0]['mime'] !== 'image/png' || $rows[0]['directory']) {
    throw new RuntimeException('Unexpected DAV metadata');
}
foreach (['<!DOCTYPE x><x/>', '<broken>', '<x/>'] as $bad) {
    try {
        WebDavListing::parse($bad);
        throw new LogicException('Expected XML rejection');
    } catch (InvalidArgumentException $e) {}
}
echo "DAV listing tests passed\n";
