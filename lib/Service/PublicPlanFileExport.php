<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Service;

use InvalidArgumentException;
use OCP\Files\IRootFolder;
use OCP\IUserSession;

final class PublicPlanFileExport {
 public function __construct(private PublicPlanPreview $preview,private IRootFolder $root,private IUserSession $session){}
 public function saveText(string $owner,string $planId,int $revision,string $reviewDigest,bool $reviewed):array {
  $created=$this->createReviewedFile($owner,$planId,$revision,$reviewDigest,$reviewed);
  return ['name'=>$created['name'],'fileId'=>$created['node']->getId(),'revision'=>$revision,'shared'=>false];
 }
 /** Internal service only. Never serialize the returned native file node. */
 public function createReviewedFile(string $owner,string $planId,int $revision,string $reviewDigest,bool $reviewed):array {
  $user=$this->session->getUser();
  if(!$reviewed||$user===null||!$user->isEnabled()||$user->getUID()!==$owner||!PlanShareData::validUid($owner)||preg_match('/^[a-f0-9]{64}$/D',$reviewDigest)!==1)throw new InvalidArgumentException('Export unavailable');
  $data=$this->preview->prepare($owner,$planId,$revision);
  if(!hash_equals($data['reviewDigest'],$reviewDigest))throw new InvalidArgumentException('Review no longer matches');
  $folder=$this->root->getUserFolder($owner);
  $name=$folder->getNonExistingName('konspekt-cwiczen-'.bin2hex(random_bytes(8)).'.txt');
  $node=$folder->newFile($name,$data['text']);
  return ['name'=>$name,'node'=>$node];
 }
}
