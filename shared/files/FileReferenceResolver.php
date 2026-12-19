<?php
declare(strict_types=1);
namespace PhysiotherapyShared\Files;

use OCP\Files\IRootFolder;
use OCP\Files\File;

/**
 * Resolve references on the current authenticated user's mount tree.
 * Never accept the user ID or classification from an untrusted request.
 * Domain-level patient ACL must be enforced by the supplied policy.
 */
final class FileReferenceResolver
{
    private IRootFolder $root;
    private \Closure $policy;

    public function __construct(IRootFolder $root, callable $policy)
    {
        $this->root = $root;
        $this->policy = \Closure::fromCallable($policy);
    }

    public function resolve(string $authenticatedUid, array $reference): array
    {
        $id = $reference['fileId'] ?? null;
        $classification = $reference['classification'] ?? null;
        $etag = $reference['etag'] ?? null;
        if ($authenticatedUid === '' || !is_int($id) || $id <= 0 ||
            !in_array($classification, ['educational','private','medical'], true) ||
            ($etag !== null && !is_string($etag))) {
            throw new \InvalidArgumentException('Invalid file reference');
        }
        // The policy must independently check the stored reference and patient ACL.
        if (($this->policy)($authenticatedUid, $reference) !== true) {
            return ['state'=>'unavailable'];
        }
        try {
            $folder = $this->root->getUserFolder($authenticatedUid);
            $nodes = $folder->getById($id);
            foreach ($nodes as $node) {
                if (!$node instanceof File || !$node->isReadable()) { continue; }
                $path = $folder->getRelativePath($node->getPath());
                if ($path === null || $path === false) { continue; }
                $current = $node->getEtag();
                return [
                    'state'=>$etag !== null && $etag !== $current ? 'changed' : 'available',
                    'fileId'=>$id,
                    'etag'=>$current,
                    'path'=>$path,
                    'mimeType'=>$node->getMimeType(),
                    'size'=>$node->getSize(),
                ];
            }
        } catch (\OCP\Files\NotFoundException | \OCP\Files\NotPermittedException $e) {
            return ['state'=>'unavailable'];
        }
        // Do not distinguish deletion from lost permission to unauthorized callers.
        return ['state'=>'unavailable'];
    }
}
