<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Migration;
use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;
use OCP\DB\Types;
class Version000800Date20261218160100 extends SimpleMigrationStep {
 public function changeSchema(IOutput $output,Closure $schemaClosure,array $options):?ISchemaWrapper {
  $schema=$schemaClosure();
  if($schema->hasTable('physio_patient_plan_links'))return null;
  $t=$schema->createTable('physio_patient_plan_links');
  foreach(['grant_id'=>32,'patient_id'=>32,'owner'=>64,'recipient'=>64,'plan_id'=>32] as $name=>$length)
   $t->addColumn($name,Types::STRING,['length'=>$length,'notnull'=>true]);
  $t->addColumn('created_at',Types::BIGINT,['notnull'=>true]);
  $t->setPrimaryKey(['grant_id'],'physio_pt_plan_pk');
  $t->addIndex(['patient_id','owner'],'physio_pt_plan_idx');
  return $schema;
 }
}
