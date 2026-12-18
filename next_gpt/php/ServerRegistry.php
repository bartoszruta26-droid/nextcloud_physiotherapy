<?php
declare(strict_types=1);
namespace NextGpt;
require_once __DIR__.'/CredentialStore.php';
require_once __DIR__.'/WebDavDestination.php';

/** Administrator-managed encrypted connection profiles. */
final class ServerRegistry {
    public function __construct(private CredentialStore $store) {}
    public static function validateId(string $id): void {
        if (!preg_match('/^[a-z][a-z0-9_-]{0,47}$/D',$id)) throw new \InvalidArgumentException('Invalid profile ID');
    }
    public function put(string $id,string $label,array $config): void {
        self::validateId($id);
        if (trim($label)==='' || strlen($label)>120) throw new \InvalidArgumentException('Invalid label');
        $allowed=['NC_URL','NC_LOGIN','NC_PASSWORD','NC_FOLDER','NC_SHARE_TOKEN','NC_SHARE_PASSWORD'];
        foreach ($config as $key=>$value) {
            if (!in_array($key,$allowed,true)||!is_string($value)) throw new \InvalidArgumentException('Invalid configuration');
        }
        $private=!empty($config['NC_LOGIN']);
        $public=!empty($config['NC_SHARE_TOKEN']);
        if (!$private&&!$public) throw new \InvalidArgumentException('No destination');
        if ($private) WebDavDestination::resolve($config,'private');
        if ($public) WebDavDestination::resolve($config,'public');
        $data=$this->store->load();
        $data[$id]=['label'=>$label,'config'=>$config];
        if(count($data)>100) throw new \RuntimeException('Profile limit');
        $this->store->save($data);
    }
    public function get(string $id): array {
        self::validateId($id);
        return $this->store->load()[$id]['config']??throw new \OutOfBoundsException('Unknown profile');
    }
    public function list(): array {
        $result=[];
        foreach($this->store->load() as $id=>$row) {
            $result[]=['id'=>$id,'label'=>$row['label'],'private'=>!empty($row['config']['NC_LOGIN']),'public'=>!empty($row['config']['NC_SHARE_TOKEN'])];
        }
        return $result;
    }
}
