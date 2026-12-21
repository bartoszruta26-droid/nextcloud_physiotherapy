<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Service;

final class DuplicateObservations extends \RuntimeException {
 /** @param list<int> $positions One-based positions in the submitted batch. */
 public function __construct(public array $positions) {
  parent::__construct('Duplicate laboratory observations');
 }
}
