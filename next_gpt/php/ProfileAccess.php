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
                                 private ?array $rights) {}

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
        return new self($token,$id,$rights);
    }

    public function allows(string $action): bool
    {
        if ($this->rights===null) return $action!=='updateText';
        $has=fn(string $right)=>in_array($right,$this->rights,true);
        if ($action==='updateText') return $has('read') && $has('write') && $has('edit');
        if ($action==='copyResource') return $has('read') && $has('write');
        if ($action==='moveResource') return $has('read') && $has('write') && $has('move');
        foreach ($this->rights as $right) {
            if (in_array($action,self::RIGHTS[$right],true)) return true;
        }
        return false;
    }

    public function filter(array $schema): array
    {
        $schema['paths']=array_filter($schema['paths'],fn($path)=>$this->allows($path['post']['operationId']??''));
        return $schema;
    }
}
