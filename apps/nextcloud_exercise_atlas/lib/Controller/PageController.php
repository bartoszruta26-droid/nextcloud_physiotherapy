<?php
declare(strict_types=1);
namespace OCA\NextcloudExerciseAtlas\Controller;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\Attribute\NoCSRFRequired;
use OCP\IRequest;
use OCP\IURLGenerator;
use OCA\NextcloudExerciseAtlas\Service\MuscleDiagram;
use OCP\IUserSession;
use OCA\NextcloudExerciseAtlas\Service\ExerciseStore;
use OCA\NextcloudExerciseAtlas\Service\OptionalApps;
final class PageController extends Controller {
 public function __construct(IRequest $request,private IUserSession $session,private ExerciseStore $store, private OptionalApps $optionalApps, private IURLGenerator $urls){parent::__construct('nextcloud_exercise_atlas',$request);}
 #[NoAdminRequired]
 #[NoCSRFRequired]
 public function index(string $q = '', string $category = '', string $muscle = '', string $difficulty = '', string $equipment = '', string $ordering = '', int $offset = 0, int $limit = 20, string $sex = 'male', string $view = 'front'): TemplateResponse {
  $user=$this->session->getUser();
  $q=mb_substr(trim($q),0,160,'UTF-8');
  $categories=\OCA\NextcloudExerciseAtlas\Service\ExerciseData::CATEGORIES;
  if (!in_array($category,$categories,true)) $category='';
  $exercises=$user===null?[]:$this->store->list($user->getUID());
  $muscles=\OCA\NextcloudExerciseAtlas\Service\ExerciseData::muscleOptions($exercises);
  $muscle=mb_substr(trim($muscle),0,100,'UTF-8');
  if (!in_array($difficulty,['beginner','intermediate','advanced'],true)) $difficulty='';
  $equipment=mb_substr(trim($equipment),0,100,'UTF-8');
  $exercises=\OCA\NextcloudExerciseAtlas\Service\ExerciseData::filter($exercises,$q,$category,'',$difficulty,$equipment);
  $muscleCounts=\OCA\NextcloudExerciseAtlas\Service\ExerciseData::muscleCounts($exercises);
  if ($muscle!=='') $exercises=\OCA\NextcloudExerciseAtlas\Service\ExerciseData::filter($exercises,'','',$muscle);
  $exercises=\OCA\NextcloudExerciseAtlas\Service\ExerciseData::order($exercises,$ordering);
  $page=\OCA\NextcloudExerciseAtlas\Service\ExerciseData::pageInfo(count($exercises),$offset,$limit);
  $exercises=\OCA\NextcloudExerciseAtlas\Service\ExerciseData::page($exercises,$page['offset'],$page['limit']);
  $diagram=MuscleDiagram::selection($sex,$view);
  $diagram['paths']=MuscleDiagram::paths($diagram['sex'],$diagram['view']);
  $diagram['url']=$this->urls->imagePath('nextcloud_exercise_atlas',$diagram['file']);
  return new TemplateResponse('nextcloud_exercise_atlas','main',['optionalApps'=>$this->optionalApps->links(),'exercises'=>$exercises,'query'=>$q,'category'=>$category,'categories'=>$categories,'muscles'=>$muscles,'muscle'=>$muscle,'difficulty'=>$difficulty,'equipment'=>$equipment,'ordering'=>$ordering,'page'=>$page,'diagram'=>$diagram,'muscleCounts'=>$muscleCounts,'mappedMuscles'=>MuscleDiagram::filterOptions()]);
 }
}
