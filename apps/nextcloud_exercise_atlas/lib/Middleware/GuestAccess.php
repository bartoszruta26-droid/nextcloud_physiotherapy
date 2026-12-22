<?php
declare(strict_types=1);
namespace OCA\NextcloudExerciseAtlas\Middleware;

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
   \OCA\NextcloudExerciseAtlas\Controller\PageController::class . ':index',
   \OCA\NextcloudExerciseAtlas\Controller\ExerciseController::class . ':index',
   \OCA\NextcloudExerciseAtlas\Controller\MediaController::class . ':index',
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
