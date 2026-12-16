<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Controller;

use OCP\AppFramework\Http\JSONResponse;

final class PublicPlanResponse {
 public static function json(array $data, int $status = 200): JSONResponse {
  $response = new JSONResponse($data, $status);
  $response->addHeader('Cache-Control', 'no-store');
  $response->addHeader('Referrer-Policy', 'no-referrer');
  $response->addHeader('X-Robots-Tag', 'noindex, nofollow');
  return $response;
 }
}
