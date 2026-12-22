<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Controller;

use OCA\NextcloudPatients\Service\Access;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\JSONResponse;
use OCP\Files\File;
use OCP\Files\IRootFolder;
use OCP\IRequest;
use OCP\IUserSession;

final class ChartFileController extends Controller {
 public function __construct(IRequest $request, private Access $access,
  private IUserSession $session, private IRootFolder $files) {
  parent::__construct('nextcloud_patients', $request);
 }

 /** @NoAdminRequired */
 #[NoAdminRequired]
 public function resolve(string $path = '', string $id = ''): JSONResponse {
  $user = $this->session->getUser();
  $role = $this->access->role();
  if (!$user || !$role || ($path !== '' && $role === Access::READ)) {
   return new JSONResponse([], 403);
  }
  try {
   $folder = $this->files->getUserFolder($user->getUID());
   if ($id !== '') {
    if ($path !== '' || !preg_match('/^[1-9][0-9]{0,18}$/D', $id) || (string)(int)$id !== $id) {
     return new JSONResponse([], 400);
    }
    $nodes = $folder->getById((int)$id);
    $node = count($nodes) === 1 ? reset($nodes) : null;
   } else {
    $relative = ltrim($path, '/');
    if (strlen($relative)>4096 || str_contains($relative, '\\') ||
        preg_match('/[\x00-\x1f]/', $relative) || array_intersect(explode('/', $relative), ['', '.', '..'])) {
     return new JSONResponse([], 400);
    }
    $node = $folder->get($relative);
   }
   if ($node instanceof File && $node->isReadable() && $node->getId()>0) {
    $relative = $folder->getRelativePath($node->getPath());
    if (is_string($relative) && $relative !== '') {
     $response = new JSONResponse([
      'id'=>(string)$node->getId(), 'name'=>$node->getName(),
      'version'=>hash('sha256', $node->getEtag()),
      'location'=>hash('sha256', $relative),
     ]);
     $response->addHeader('Cache-Control', 'no-store');
     return $response;
    }
   }
  } catch (\OCP\Files\NotFoundException | \OCP\Files\NotPermittedException $e) {
   // Do not distinguish removal from revoked access.
  }
  return new JSONResponse([], 404);
 }
}
