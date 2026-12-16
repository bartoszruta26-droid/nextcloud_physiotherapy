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
 public function index(): TemplateResponse {
  $user=$this->session->getUser();
  return new TemplateResponse('nextcloud_exercise_atlas','main',['optionalApps'=>$this->optionalApps->available(),'exercises'=>$user===null?[]:$this->store->list($user->getUID())]);
 }
}
