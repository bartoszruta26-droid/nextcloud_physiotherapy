<?php
declare(strict_types=1);

namespace OCA\NextcloudPhysiotherapy\Migration;

use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\DB\Types;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;

class Version000700Date20261216150000 extends SimpleMigrationStep {
 public function changeSchema(IOutput $output, Closure $schemaClosure, array $options): ?ISchemaWrapper {
  $schema = $schemaClosure();
  if ($schema->hasTable('physio_cal_map')) {
   return null;
  }
  $table = $schema->createTable('physio_cal_map');
  $table->addColumn('id', Types::BIGINT, ['autoincrement' => true, 'notnull' => true]);
  $table->addColumn('owner_id', Types::STRING, ['length' => 64, 'notnull' => true]);
  $table->addColumn('scope_key', Types::STRING, ['length' => 64, 'notnull' => true]);
  $table->addColumn('uid_key', Types::STRING, ['length' => 64, 'notnull' => true]);
  $table->addColumn('calendar_id', Types::STRING, ['length' => 128, 'notnull' => true]);
  $table->addColumn('session_id', Types::STRING, ['length' => 128, 'notnull' => true]);
  $table->addColumn('event_uid', Types::STRING, ['length' => 39, 'notnull' => true]);
  $table->addColumn('etag', Types::TEXT, ['notnull' => true]);
  $table->addColumn('sequence_no', Types::INTEGER, ['notnull' => true]);
  $table->setPrimaryKey(['id']);
  $table->addUniqueIndex(['owner_id', 'scope_key'], 'physio_cal_scope_uq');
  $table->addUniqueIndex(['owner_id', 'uid_key'], 'physio_cal_uid_uq');
  return $schema;
 }
}
