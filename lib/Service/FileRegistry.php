<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;

use OCP\IConfig;

final class FileRegistry {
 private const APP='nextcloud_physiotherapy';
 private const PREFIX='fileref_v1_';
 public const MODULES=['physiotherapy','patients','anatomy','exercise','dicom','next_gpt'];

 public function __construct(private IConfig $config) {}

 private function key(string $module,string $id): string {
  if (!in_array($module,self::MODULES,true)) throw new \InvalidArgumentException('invalid_module');
  FileReferences::ids([$id]);
  return self::PREFIX.$module.'_'.$id;
 }

 public function remember(string $uid,string $module,array $file): void {
  if (($file['status']??null)!=='available') throw new \InvalidArgumentException('unavailable');
  $key=$this->key($module,$file['id']);
  $snapshot=['location'=>$file['location'],'version'=>$file['version']];
  $this->config->setUserValue($uid,self::APP,$key,json_encode($snapshot,JSON_THROW_ON_ERROR));
 }

 public function includeFile(string $uid,string $module,array $file): string {
  $key=$this->key($module,$file['id']);
  if ($file['status']!=='available') return 'unavailable';
  $raw=$this->config->getUserValue($uid,self::APP,$key,'');
  if ($raw==='') {
   $this->remember($uid,$module,$file);
   return 'added';
  }
  $saved=json_decode($raw,true);
  return ($saved['location']??null)===$file['location'] && ($saved['version']??null)===$file['version']
   ? 'unchanged' : 'changed';
 }

 public function forget(string $uid,string $module,string $id): void {
  $this->config->deleteUserValue($uid,self::APP,$this->key($module,$id));
 }

 public function page(string $uid,string $module,string $after,callable $resolve): array {
  $this->key($module,$after===''?'1':$after);
  $prefix=self::PREFIX.$module.'_';
  $ids=[];
  foreach ($this->config->getUserKeys($uid,self::APP) as $key) {
   if (!str_starts_with($key,$prefix)) continue;
   $id=substr($key,strlen($prefix));
   if (preg_match('/^[1-9][0-9]{0,18}$/D',$id) && (string)(int)$id===$id && (int)$id>(int)$after) $ids[]=$id;
  }
  usort($ids,static fn($a,$b)=>(int)$a<=>(int)$b);
  $items=[];
  foreach (array_slice($ids,0,25) as $id) {
   $raw=$this->config->getUserValue($uid,self::APP,$prefix.$id,'');
   if ($raw==='') continue;
   $saved=json_decode($raw,true);
   $file=$resolve($id);
   if ($file['status']==='available') {
    $file['locationChanged']=($saved['location']??null)!==$file['location'];
    $file['versionChanged']=($saved['version']??null)!==$file['version'];
   }
   $items[]=$file;
  }
  return ['items'=>$items,'next'=>count($ids)>25?$ids[24]:null];
 }
}
