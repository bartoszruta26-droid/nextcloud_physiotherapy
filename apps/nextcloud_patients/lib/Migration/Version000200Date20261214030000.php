<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Migration;
use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;
final class Version000200Date20261214030000 extends SimpleMigrationStep {
 public function changeSchema(IOutput $output,Closure $schemaClosure,array $options):?ISchemaWrapper {
  $s=$schemaClosure();
  if(!$s->hasTable('physio_medical_entries')){
   $t=$s->createTable('physio_medical_entries');
   $t->addColumn('id','string',['length'=>32,'notnull'=>true]);
   $t->addColumn('patient_id','string',['length'=>32,'notnull'=>true]);
   $t->addColumn('owner','string',['length'=>64,'notnull'=>true]);
   $t->addColumn('payload','text',['notnull'=>true]);
   $t->addColumn('created_at','bigint',['notnull'=>true]);
   $t->addColumn('seq','integer',['notnull'=>true]);
   $t->setPrimaryKey(['id']);$t->addUniqueIndex(['patient_id','seq'],'physio_medical_seq');
   $t->addIndex(['owner','patient_id'],'physio_medical_owner');
  }
  return $s;
 }
}
