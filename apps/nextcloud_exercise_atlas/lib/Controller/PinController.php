<?php
declare(strict_types=1);
namespace OCA\NextcloudExerciseAtlas\Controller;

use OCA\NextcloudExerciseAtlas\Service\PinBoards;
use OCA\NextcloudExerciseAtlas\Service\ExerciseStore;
use OCA\NextcloudExerciseAtlas\Service\ExerciseData;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\JSONResponse;
use OCP\Http\Client\IClientService;
use OCP\IRequest;
use OCP\IUserSession;

final class PinController extends Controller {
 public function __construct(IRequest $request,private IUserSession $session,private IClientService $http,private ExerciseStore $store){
  parent::__construct('nextcloud_exercise_atlas',$request);
 }

 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function refresh(string $board):JSONResponse {
  $user=$this->session->getUser();
  if(!$user?->isEnabled() || $user->getBackend() instanceof \OCA\Guests\UserBackend)return new JSONResponse([],403);
  if(!isset(PinBoards::GROUPS[$board]))return new JSONResponse([],400);
  try{
   $response=$this->http->newClient()->get(PinBoards::BASE.$board.'.rss',[
    'timeout'=>12,'allow_redirects'=>false,'stream'=>true,
   ]);
   $stream=$response->getBody();
   $xml=is_resource($stream)?stream_get_contents($stream,2097153):(string)$stream;
   if(!$xml || strlen($xml)>2097152 || stripos($xml,'<!DOCTYPE')!==false || str_contains($xml,"\0"))throw new \RuntimeException();
   $feed=@simplexml_load_string($xml,'SimpleXMLElement',LIBXML_NONET|LIBXML_NOCDATA);
   if(!$feed || !isset($feed->channel))throw new \RuntimeException();
   $items=[];
   foreach($feed->channel->item as $item){
    if(!preg_match('~^https://(?:www\.)?pinterest\.com/pin/((?:[0-9]{5,24}|e1_[A-Za-z0-9_-]{20,128}))/?(?:\?.*)?$~D',trim((string)$item->link),$m))continue;
    $items[$m[1]]=['id'=>$m[1],'title'=>mb_substr(trim(strip_tags((string)$item->title)),0,160)];
    if(count($items)>=100)break;
   }
   if(!$items)throw new \RuntimeException();
   return new JSONResponse(array_values($items));
  }catch(\Throwable $e){return new JSONResponse([],502);}
 }

 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function approve(string $board,string $pin,string $title,string $section,string $category,string $difficulty,string $instructions):JSONResponse {
  $user=$this->session->getUser();
  if(!$user?->isEnabled() || $user->getBackend() instanceof \OCA\Guests\UserBackend)return new JSONResponse([],403);
  $group=PinBoards::GROUPS[$board]??[];
  if(!$group || !preg_match('/^(?:[0-9]{5,24}|e1_[A-Za-z0-9_-]{20,128})$/D',$pin) || !in_array($section,array_slice($group,1),true) || trim($instructions)==='')return new JSONResponse([],400);
  $url='https://www.pinterest.com/pin/'.$pin.'/';
  $description=$group[0].' / '.$section."\n".$url;
  try{
   $data=ExerciseData::validate(compact('title','description','category','difficulty','instructions'));
  }catch(\InvalidArgumentException $e){return new JSONResponse([],400);}
  $uid=$user->getUID();
  $id=substr(hash('sha256',"pinterest\0".$uid."\0".$pin),0,32);
  if($this->store->owns($id,$uid))return new JSONResponse([],409);
  $this->store->insertPin($uid,$id,$data);
  return new JSONResponse(['id'=>$id],201);
 }
}
