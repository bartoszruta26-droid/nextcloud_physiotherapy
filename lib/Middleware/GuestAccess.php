<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Middleware;

use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\JSONResponse;
use OCP\AppFramework\Middleware;
use OCP\IUserSession;

final class GuestDenied extends \RuntimeException {}

final class GuestAccess extends Middleware {
 public function __construct(private IUserSession $session) {}

 public function isGuest(): bool {
  return $this->session->getUser()?->getBackend() instanceof \OCA\Guests\UserBackend;
 }

 public function beforeController(Controller $controller, string $methodName): void {
  if (!$this->isGuest()) return;
  $allowed = [
   \OCA\NextcloudPhysiotherapy\Controller\PageController::class . ':index',
   \OCA\NextcloudPhysiotherapy\Controller\PlanShareController::class . ':incoming',
   \OCA\NextcloudPhysiotherapy\Controller\PlanShareController::class . ':read',
   \OCA\NextcloudPhysiotherapy\Controller\SharedTherapySessionController::class . ':record',
  ];
  if (in_array(get_class($controller) . ':' . $methodName, $allowed, true)) return;
  throw new GuestDenied();
 }

 public function afterException(Controller $controller, string $methodName, \Exception $exception) {
  if (!$exception instanceof GuestDenied) throw $exception;
  $response = new JSONResponse(['error'=>'guest_access_denied'], 403);
  $response->addHeader('Cache-Control', 'no-store');
  return $response;
 }
}
