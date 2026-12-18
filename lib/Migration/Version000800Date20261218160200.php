<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Migration;
use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;
use OCP\DB\Types;
class Version000800Date20261218160200 extends SimpleMigrationStep {
 public function changeSchema(IOutput $output,Closure $schemaClosure,array $options):?ISchemaWrapper {
  $schema=$schemaClosure();
  if($schema->hasTable('physio_chart_plans'))return null;
  $t=$schema->createTable('physio_chart_plans');
  foreach(['patient_id'=>32,'owner'=>64,'plan_id'=>32] as $name=>$length)
   $t->addColumn($name,Types::STRING,['length'=>$length,'notnull'=>true]);
  $t->addColumn('created_at',Types::BIGINT,['notnull'=>true]);
  $t->addColumn('revision',Types::INTEGER,['notnull'=>true]);
  $t->addColumn('payload',Types::TEXT,['notnull'=>true]);
  $t->setPrimaryKey(['plan_id','revision'],'physio_chart_pk');
  $t->addIndex(['patient_id','owner'],'physio_chart_idx');
  return $schema;
 }
}
