<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Migration;

use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;

final class Version000701Date20261218140000 extends SimpleMigrationStep {
 public function changeSchema(IOutput $output, Closure $schemaClosure, array $options): ?ISchemaWrapper {
  $schema = $schemaClosure();
  if ($schema->hasTable('physio_sessions')) return null;
  $table = $schema->createTable('physio_sessions');
  $table->addColumn('id','string',['length'=>32,'notnull'=>true]);
  $table->addColumn('recipient','string',['length'=>64,'notnull'=>true]);
  $table->addColumn('grant_id','string',['length'=>64,'notnull'=>true]);
  $table->addColumn('revision','integer',['notnull'=>true]);
  $table->addColumn('created_at','bigint',['notnull'=>true]);
  $table->addColumn('payload','text',['notnull'=>true]);
  $table->setPrimaryKey(['id']);
  $table->addIndex(['recipient','grant_id','created_at'],'phys_sess_history_idx');
  return $schema;
 }
}
