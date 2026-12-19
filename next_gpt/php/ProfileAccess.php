<?php
declare(strict_types=1);
namespace NextGpt;
require_once __DIR__.'/ServerRegistry.php';

require_once __DIR__.'/AtlasCatalog.php';

final class ProfileAccess
{
    private const RIGHTS = [
        'catalog'=>['atlasMedia','mediaCoverage'],
        'read'=>['browse','metadata','readText','verifyFile','searchMedia','indexMedia'],
        'write'=>['createFolder','publishText','upload','enqueueBinary','enqueueBatch'],
        'history'=>['history','binaryStatus','batchStatus'],
        'draft'=>['draftMedia'],
        'edit'=>['updateText'],
        'move'=>['moveResource']
    ];

    private function __construct(public readonly string $token, public readonly ?string $profile,
                                 private ?array $rights, private array $scopes = ['private','public'],
                                 private ?array $folders = null) {}

    public static function authenticate(string $header, mixed $requested): ?self
    {
        if (!str_starts_with($header,'Bearer ') || strlen($header)<39) return null;
        $token=substr($header,7);
        $policy=getenv('NEXT_GPT_CLIENTS');
        if ($policy===false) {
            $legacy=getenv('NEXT_GPT_API_TOKEN');
            if ($requested!==null || !is_string($legacy) || !hash_equals($legacy,$token)) return null;
            return new self($token,null,null);
        }
        // An explicitly configured policy disables the shared token, even on errors.
        $clients=json_decode($policy,true,8,JSON_THROW_ON_ERROR);
        $entry=$clients[hash('sha256',$token)]??null;
        $id=$entry['profile']??null;
        $rights=$entry['rights']??null;
        if (!is_string($id) || ($requested!==null && $requested!==$id)
            || !is_array($rights) || !array_is_list($rights)) return null;
        ServerRegistry::validateId($id);
        foreach ($rights as $right) {
            if (!is_string($right) || !isset(self::RIGHTS[$right])) return null;
        }
        $scopes = array_key_exists('scopes', $entry) ? $entry['scopes'] : ['private','public'];
        if (!is_array($scopes) || !array_is_list($scopes) || !$scopes) return null;
        foreach ($scopes as $scope) {
            if (!in_array($scope, ['private','public'], true)) return null;
        }
        if (array_key_exists('expiresAt', $entry)
            && (!is_int($entry['expiresAt']) || $entry['expiresAt'] <= time())) return null;
        $folders = null;
        if (array_key_exists('folders', $entry)) {
            $folders = $entry['folders'];
            if (!is_array($folders) || !$folders) return null;
            foreach ($folders as $scope => $rules) {
                if (!in_array($scope, $scopes, true) || !is_array($rules) || !$rules) return null;
                foreach ($rules as $mode => $roots) {
                    if (!in_array($mode, ['read','write'], true)
                        || !is_array($roots) || !array_is_list($roots) || !$roots) return null;
                    foreach ($roots as $root) {
                        if (!is_string($root)) return null;
                        try { WebDavDestination::path($root); }
                        catch (\InvalidArgumentException $e) { return null; }
                    }
                }
            }
        }
        return new self($token,$id,$rights,array_unique($scopes),$folders);
    }

    public function allows(string $action): bool
    {
        if ($this->rights===null) return $action!=='updateText';
        // Profile-wide queries cannot be confined to a subtree.
        if ($this->folders !== null && !in_array($action, [
            'browse','metadata','readText','verifyFile','createFolder','copyResource',
            'moveResource','updateText','publishText','upload','enqueueBinary','enqueueBatch'
        ], true)) return false;
        // Status and history records are shared across the whole profile.
        if (count($this->scopes) < 2 && in_array($action, self::RIGHTS['history'], true)) return false;
        if (!in_array('private', $this->scopes, true)
            && in_array($action, ['draftMedia','atlasMedia','mediaCoverage','updateText'], true)) return false;
        $has=fn(string $right)=>in_array($right,$this->rights,true);
        if ($action==='updateText') return $has('read') && $has('write') && $has('edit');
        if ($action==='copyResource') return $has('read') && $has('write');
        if ($action==='moveResource') return $has('read') && $has('write') && $has('move');
        foreach ($this->rights as $right) {
            if (in_array($action,self::RIGHTS[$right],true)) return true;
        }
        return false;
    }

    private function within(string $scope, string $mode, mixed $path, bool $allowRoot = false): bool
    {
        if (!is_string($path)) return false;
        try { WebDavDestination::path($path); }
        catch (\InvalidArgumentException $e) { return false; }
        foreach ($this->folders[$scope][$mode] ?? [] as $root) {
            if (($allowRoot && $path === $root) || str_starts_with($path, $root.'/')) return true;
        }
        return false;
    }

    private function publicationAllowed(string $scope, array $item): bool
    {
        if ($this->folders === null) return true;
        if (!is_string($item['atlas'] ?? null) || !is_string($item['name'] ?? null)) return false;
        try { $plan = AtlasCatalog::plan($item['atlas'], $item['name']); }
        catch (\InvalidArgumentException $e) { return false; }
        return $this->within($scope, 'write', $plan['path']);
    }

    public function permits(string $action, array $input): bool
    {
        if (!$this->allows($action)) return false;
        if ($action === 'enqueueBatch') {
            $items = $input['items'] ?? null;
            if (!is_array($items) || !$items) return false;
            foreach ($items as $item) {
                if (!is_array($item) || !in_array($item['scope'] ?? null, $this->scopes, true)
                    || !$this->publicationAllowed($item['scope'], $item)) return false;
            }
            return true;
        }
        $scope = $input['scope'] ?? 'private';
        if (!in_array($scope, $this->scopes, true)) return false;
        if ($this->folders === null) return true;
        $path = $input['path'] ?? null;
        return match ($action) {
            'browse','metadata' => $this->within($scope, 'read', $path, true),
            'readText','verifyFile' => $this->within($scope, 'read', $path),
            'createFolder' => $this->within($scope, 'write', $path),
            'updateText' => $scope === 'private' && $this->within($scope, 'read', $path)
                && $this->within($scope, 'write', $path),
            'copyResource','moveResource' => $this->within($scope, 'read', $path)
                && ($action === 'copyResource' || $this->within($scope, 'write', $path))
                && $this->within($scope, 'write', $input['destination'] ?? null),
            'publishText','upload','enqueueBinary' => $this->publicationAllowed($scope, $input),
            default => false,
        };
    }

    public function filter(array $schema): array
    {
        $schema['paths']=array_filter($schema['paths'],fn($path)=>$this->allows($path['post']['operationId']??''));
        return $schema;
    }
}
