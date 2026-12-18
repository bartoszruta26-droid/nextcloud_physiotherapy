<?php
declare(strict_types=1);
namespace NextGpt;
require_once __DIR__.'/ServerRegistry.php';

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
                                 private ?array $rights, private array $scopes = ['private','public']) {}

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
        return new self($token,$id,$rights,array_unique($scopes));
    }

    public function allows(string $action): bool
    {
        if ($this->rights===null) return $action!=='updateText';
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

    public function permits(string $action, array $input): bool
    {
        if (!$this->allows($action)) return false;
        if ($action === 'enqueueBatch') {
            $items = $input['items'] ?? null;
            if (!is_array($items) || !$items) return false;
            foreach ($items as $item) {
                if (!is_array($item) || !in_array($item['scope'] ?? null, $this->scopes, true)) return false;
            }
            return true;
        }
        return in_array($input['scope'] ?? 'private', $this->scopes, true);
    }

    public function filter(array $schema): array
    {
        $schema['paths']=array_filter($schema['paths'],fn($path)=>$this->allows($path['post']['operationId']??''));
        return $schema;
    }
}
