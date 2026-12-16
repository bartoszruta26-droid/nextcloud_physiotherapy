<?php
declare(strict_types=1);
namespace OCA\NextcloudAnatomyAtlas\Controller;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\JSONResponse;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\IRequest;
use OCA\NextcloudAnatomyAtlas\Service\AnatomyCatalogue;
final class CatalogueController extends Controller {
 public function __construct(IRequest $request) {parent::__construct('nextcloud_anatomy_atlas',$request);}
 #[NoAdminRequired]
 public function index(string $q='',string $group=''): JSONResponse {
  $groups=AnatomyCatalogue::filter($q,$group);
  return new JSONResponse(array_values(array_filter(AnatomyCatalogue::records(),static fn(array $record): bool=>isset($groups[$record['group']][$record['name']]))));
 }
 #[NoAdminRequired]
 public function show(string $id): JSONResponse {
  $record=AnatomyCatalogue::find($id);
  return $record===null?new JSONResponse(['error'=>'Not found'],404):new JSONResponse($record);
 }
}
