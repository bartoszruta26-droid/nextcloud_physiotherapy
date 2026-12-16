<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Controller;

use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\JSONResponse;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\IRequest;
use OCP\IUserSession;
use OCA\NextcloudPhysiotherapy\Service\PublicPlanPreview;

final class PublicPlanController extends Controller {
 public function __construct(IRequest $request, private IUserSession $session, private PublicPlanPreview $preview) {
  parent::__construct('nextcloud_physiotherapy', $request);
 }

 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function preview(string $planId, int $revision): JSONResponse {
  $user = $this->session->getUser();
  if ($user === null || !$user->isEnabled()) {
   return PublicPlanResponse::json([], 403);
  }
  try {
   return PublicPlanResponse::json($this->preview->prepare($user->getUID(), $planId, $revision));
  } catch (\InvalidArgumentException $e) {
   return PublicPlanResponse::json(['error' => 'Plan unavailable or changed'], 400);
  }
 }
}
