<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Migration;
use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;
final class Version000701Date20261218140100 extends SimpleMigrationStep {
 public function changeSchema(IOutput $output,Closure $schemaClosure,array $options):?ISchemaWrapper {
  $s=$schemaClosure();
  if($s->hasTable('physio_patient_plans'))return null;
  $t=$s->createTable('physio_patient_plans');
  foreach(['plan_id','patient_id'] as $name)$t->addColumn($name,'string',['length'=>32,'notnull'=>true]);
  $t->addColumn('owner','string',['length'=>64,'notnull'=>true]);
  $t->addColumn('linked_at','bigint',['notnull'=>true]);
  $t->setPrimaryKey(['plan_id']);
  $t->addIndex(['owner','patient_id'],'phys_pt_plan_idx');
  return $s;
 }
}
