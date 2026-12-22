<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Controller;

use OCA\NextcloudPhysiotherapy\Service\PatientLink;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IRequest;
use OCP\IUserSession;

final class PatientLinkController extends Controller {
 public function __construct(IRequest $request, private IUserSession $session, private PatientLink $links) {
  parent::__construct('nextcloud_physiotherapy', $request);
 }

 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function create(string $planId, int $revision, string $reviewDigest, string $password, int $days, bool $reviewed=false): JSONResponse {
  $user = $this->session->getUser();
  if (!$user?->isEnabled()) return PublicPlanResponse::json([], 403);
  try {
   return PublicPlanResponse::json($this->links->create($user->getUID(), $planId, $revision, $reviewDigest, $reviewed, $password, $days), 201);
  } catch (\InvalidArgumentException $e) {
   return PublicPlanResponse::json([], 400);
  } catch (\Throwable $e) {
   return PublicPlanResponse::json([], 503);
  }
 }

 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function revoke(string $name, int $fileId, string $shareId): JSONResponse {
  $user = $this->session->getUser();
  if (!$user?->isEnabled()) return PublicPlanResponse::json([], 403);
  try {
   $done = $this->links->revoke($user->getUID(), $name, $fileId, $shareId);
   return PublicPlanResponse::json(['revoked'=>$done], $done ? 200 : 404);
  } catch (\Throwable $e) {
   return PublicPlanResponse::json([], 503);
  }
 }
}
