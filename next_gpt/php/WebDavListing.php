<?php
declare(strict_types=1);

namespace NextGpt;

/** Parse bounded DAV multistatus metadata without loading external entities. */
final class WebDavListing
{
    public static function parse(string $xml): array
    {
        if (strlen($xml) > 8 * 1024 * 1024 || preg_match('/<!\s*(DOCTYPE|ENTITY)\b/i', $xml)) {
            throw new \InvalidArgumentException('Unsafe DAV XML');
        }
        if (!class_exists(\DOMDocument::class)) {
            throw new \RuntimeException('PHP DOM extension required');
        }
        $doc = new \DOMDocument();
        if (!@$doc->loadXML($xml, LIBXML_NONET)) {
            throw new \InvalidArgumentException('Invalid DAV XML');
        }
        if ($doc->doctype !== null || $doc->documentElement?->namespaceURI !== 'DAV:'
            || $doc->documentElement?->localName !== 'multistatus') {
            throw new \InvalidArgumentException('Invalid DAV multistatus');
        }
        $xp = new \DOMXPath($doc);
        $xp->registerNamespace('d', 'DAV:');
        $rows = [];
        foreach ($xp->query('/d:multistatus/d:response') as $response) {
            $href = $xp->evaluate('string(d:href)', $response);
            if ($href === '') {
                continue;
            }
            $row = ['href' => $href, 'name' => '', 'directory' => false,
                'size' => null, 'mime' => null, 'etag' => null];
            $valid = false;
            foreach ($xp->query('d:propstat', $response) as $stat) {
                if (!preg_match('/^HTTP\/\d(?:\.\d)? 200(?: |$)/', trim($xp->evaluate('string(d:status)', $stat)))) {
                    continue;
                }
                $valid = true;
                foreach ($xp->query('d:prop/*', $stat) as $prop) {
                    if ($prop->namespaceURI === 'http://owncloud.org/ns' && $prop->localName === 'fileid') {
                        $id = trim($prop->textContent);
                        if (preg_match('/^[1-9][0-9]{0,18}$/D', $id)) $row['fileId'] = $id;
                    }
                    if ($prop->namespaceURI !== 'DAV:') {
                        continue;
                    }
                    $value = $prop->textContent;
                    switch ($prop->localName) {
                        case 'displayname': $row['name'] = $value; break;
                        case 'resourcetype': $row['directory'] = $xp->query('d:collection', $prop)->length > 0; break;
                        case 'getcontentlength':
                            $size = filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => 0]]);
                            $row['size'] = $size === false ? null : $size;
                            break;
                        case 'getcontenttype': $row['mime'] = $value; break;
                        case 'getetag': $row['etag'] = $value; break;
                    }
                }
            }
            if ($row['name'] === '') $row['name'] = rawurldecode(basename(rtrim($href,'/')));
            if ($valid) {
                $rows[] = $row;
            }
        }
        // href is untrusted metadata, never a transport URL.
        return $rows;
    }
}
