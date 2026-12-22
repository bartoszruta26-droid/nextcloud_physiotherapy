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

 public function forget(string $uid,string $module,string $id): void {
  $this->config->deleteUserValue($uid,self::APP,$this->key($module,$id));
 }
}
