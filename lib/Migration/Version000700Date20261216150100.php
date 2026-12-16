<?php
declare(strict_types=1);

namespace OCA\NextcloudPhysiotherapy\Migration;

use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;

class Version000700Date20261216150100 extends SimpleMigrationStep {
 public function changeSchema(IOutput $output, Closure $schemaClosure, array $options): ?ISchemaWrapper {
  $schema = $schemaClosure();
  $table = $schema->getTable('physio_cal_map');
  if ($table->hasIndex('physio_cal_page_idx')) {
   return null;
  }
  $table->addIndex(['owner_id', 'calendar_id', 'id'], 'physio_cal_page_idx');
  return $schema;
 }
}
