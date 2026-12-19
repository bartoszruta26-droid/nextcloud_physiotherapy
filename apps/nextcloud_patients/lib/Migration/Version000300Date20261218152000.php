<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Migration;
use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\Migration\SimpleMigrationStep;
use OCP\Migration\IOutput;
final class Version000300Date20261218152000 extends SimpleMigrationStep {
 public function changeSchema(IOutput $output, Closure $schemaClosure, array $options): ?ISchemaWrapper {
  $schema=$schemaClosure();
  if (!$schema->hasTable('physio_lab_results')) {
   $t=$schema->createTable('physio_lab_results');
   foreach (['id'=>32,'patient_id'=>32,'author'=>64,'loinc'=>20,'unit'=>40,'observed_on'=>10] as $name=>$length) {
    $t->addColumn($name,'string',['length'=>$length,'notnull'=>true]);
   }
   $t->addColumn('payload','text',['notnull'=>true]);
   $t->addColumn('created_at','bigint',['notnull'=>true]);
   $t->setPrimaryKey(['id']);
   $t->addIndex(['patient_id','observed_on','id'],'physio_lab_date');
   $t->addIndex(['patient_id','loinc','unit'],'physio_lab_trend');
  }
  return $schema;
 }
}
