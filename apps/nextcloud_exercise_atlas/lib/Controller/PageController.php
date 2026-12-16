<?php
declare(strict_types=1);
namespace OCA\NextcloudExerciseAtlas\Controller;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\Attribute\NoCSRFRequired;
use OCP\IRequest;
use OCP\IUserSession;
use OCA\NextcloudExerciseAtlas\Service\ExerciseStore;
use OCA\NextcloudExerciseAtlas\Service\OptionalApps;
final class PageController extends Controller {
 public function __construct(IRequest $request,private IUserSession $session,private ExerciseStore $store, private OptionalApps $optionalApps){parent::__construct('nextcloud_exercise_atlas',$request);}
 #[NoAdminRequired]
 #[NoCSRFRequired]
 public function index(string $q = '', string $category = ''): TemplateResponse {
  $user=$this->session->getUser();
  $q=mb_substr(trim($q),0,160,'UTF-8');
  $categories=\OCA\NextcloudExerciseAtlas\Service\ExerciseData::CATEGORIES;
  if (!in_array($category,$categories,true)) $category='';
  $exercises=$user===null?[]:$this->store->list($user->getUID());
  $exercises=array_values(array_filter($exercises,static function(array $e) use ($q,$category): bool {
   if ($category!=='' && ($e['category']??'')!==$category) return false;
   return $q==='' || mb_stripos(implode(' ',[$e['title']??'',$e['bodyRegion']??'',$e['description']??'',$e['equipment']??'',$e['instructions']??'']),$q,0,'UTF-8')!==false;
  }));
  return new TemplateResponse('nextcloud_exercise_atlas','main',['optionalApps'=>$this->optionalApps->links(),'exercises'=>$exercises,'query'=>$q,'category'=>$category,'categories'=>$categories]);
 }
}
