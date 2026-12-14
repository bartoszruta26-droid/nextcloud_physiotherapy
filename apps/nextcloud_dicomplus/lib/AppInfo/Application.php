<?php
declare(strict_types=1);
namespace OCA\NextcloudDicomplus\AppInfo;
use OCP\AppFramework\App;
final class Application extends App{
 public function __construct(array $urlParams=[]){parent::__construct('nextcloud_dicomplus',$urlParams);}
}