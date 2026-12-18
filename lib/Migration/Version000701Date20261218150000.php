<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Migration;

use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;

/** Durable patient-to-program association, separate from revocable sharing grants. */
final class Version000701Date20261218150000 extends SimpleMigrationStep {
 public function changeSchema(IOutput $output, Closure $schemaClosure, array $options): ?ISchemaWrapper {
  $schema=$schemaClosure();
  if($schema->hasTable('physio_patient_plans')) return null;
  $table=$schema->createTable('physio_patient_plans');
  $table->addColumn('id','string',['length'=>32,'notnull'=>true]);
  $table->addColumn('owner','string',['length'=>64,'notnull'=>true]);
  $table->addColumn('patient_id','string',['length'=>32,'notnull'=>true]);
  $table->addColumn('plan_id','string',['length'=>32,'notnull'=>true]);
  $table->addColumn('created_at','bigint',['notnull'=>true]);
  $table->setPrimaryKey(['id']);
  $table->addUniqueIndex(['owner','patient_id','plan_id'],'phys_pp_unique');
  $table->addIndex(['owner','plan_id'],'phys_pp_plan_idx');
  return $schema;
 }
}
