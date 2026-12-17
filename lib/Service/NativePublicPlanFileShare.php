<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;

use DateTime;
use InvalidArgumentException;
use OCP\Constants;
use OCP\Files\File;
use OCP\IURLGenerator;
use OCP\Share\IManager;
use OCP\Share\IShare;
use RuntimeException;

/** Internal service. No controller route or guest-page access is registered. */
final class NativePublicPlanFileShare {
 public function __construct(
  private PublicPlanSettings $settings,
  private NativePublicPlanPolicy $policy,
  private PublicPlanFileExport $export,
  private IManager $sharing,
  private IURLGenerator $urls
 ) {}
 public function create(string $owner,string $planId,int $revision,string $reviewDigest,bool $reviewed,?string $password,int $days,int $now):array {
  if(!$reviewed||!$this->settings->nativeFileLinksEnabled())throw new InvalidArgumentException('Native file links unavailable');
  $password=NativeFileShareOptions::password($password);
  $expiry=$this->policy->expiry($owner,$password!==null,$days,$now);
  $created=$this->export->createReviewedFile($owner,$planId,$revision,$reviewDigest,$reviewed);
  $file=$created['node'];
  if(!$file instanceof File||$file->getOwner()?->getUID()!==$owner)throw new RuntimeException('Unexpected export location');
  $fileId=$file->getId();
  if(!is_int($fileId)||$fileId<1)throw new RuntimeException('Unexpected export identifier');
  $request=$this->sharing->newShare();
  $request->setNode($file)->setShareType(IShare::TYPE_LINK)->setSharedBy($owner)
   ->setPermissions(Constants::PERMISSION_READ)->setExpirationDate(new DateTime('@'.$expiry));
  if($password!==null)$request->setPassword($password);
  $share=$this->sharing->createShare($request);
  try{
   $node=$share->getNode();
   if(!$node instanceof File || $node->getId()!==$fileId || $node->getOwner()?->getUID()!==$owner)
    throw new RuntimeException('Unexpected shared file');
   $expires=$share->getExpirationDate()?->getTimestamp();
   $token=$share->getToken();
   if($share->getShareType()!==IShare::TYPE_LINK||$share->getPermissions()!==Constants::PERMISSION_READ
    ||$share->getSharedBy()!==$owner||$expires===null||$expires<=$now||$expires>$expiry
    ||($password!==null&&($share->getPassword()===null||$share->getPassword()===''))
    ||!is_string($token)||$token==='')throw new RuntimeException('Unexpected native share configuration');
   $url=$this->urls->linkToRouteAbsolute('files_sharing.sharecontroller.showShare',['token'=>$token]);
   return ['name'=>$created['name'],'revision'=>$revision,'url'=>$url,'expiresAt'=>$expires,'passwordProtected'=>$share->getPassword()!==null&&$share->getPassword()!==''];
  }catch(\Throwable $e){
   // No application exception or response includes a token/password. Leave the file
   // available for the owner to inspect in Files after a failed/uncertain share.
   try{
    $this->sharing->deleteShare($share);
   }catch(\Throwable $cleanup){
    throw new RuntimeException('Native link removal unconfirmed. Check sharing in Files.');
   }
   throw new RuntimeException('Native link configuration unavailable');
  }
 }
}
