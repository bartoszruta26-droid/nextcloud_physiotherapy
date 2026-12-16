<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Controller;

use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IRequest;

/**
 * Reserved for the native public-page integration.
 * Intentionally has no public-page annotation or registered route.
 */
final class PublicPlanPageController extends Controller {
 public function __construct(IRequest $request) {
  parent::__construct('nextcloud_physiotherapy', $request);
 }

 public function unavailable(): JSONResponse {
  return PublicPlanResponse::json(['error' => 'Not found'], 404);
 }
}
