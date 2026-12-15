<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Migration;
use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;
final class Version000100Date20261214010000 extends SimpleMigrationStep {
 public function changeSchema(IOutput $output,Closure $schemaClosure,array $options): ?ISchemaWrapper {
  $s=$schemaClosure();
  if(!$s->hasTable('physio_patients')){
   $t=$s->createTable('physio_patients');
   $t->addColumn('id','string',['length'=>32,'notnull'=>true]);
   $t->addColumn('owner','string',['length'=>64,'notnull'=>true]);
   $t->addColumn('payload','text',['notnull'=>true]);
   $t->addColumn('revision','integer',['notnull'=>true,'default'=>1]);
   // Nextcloud's portable schema rules reject NOT NULL boolean columns.
   // Store explicit 0/1 integers and expose a boolean through PatientStore.
   $t->addColumn('archived','integer',['notnull'=>true,'default'=>0]);
   $t->addColumn('updated_at','bigint',['notnull'=>true]);
   $t->setPrimaryKey(['id']);$t->addIndex(['owner','archived'],'physio_pt_owner_idx');
  }
  if(!$s->hasTable('physio_patient_audit')){
   $t=$s->createTable('physio_patient_audit');
   $t->addColumn('id','string',['length'=>32,'notnull'=>true]);
   $t->addColumn('actor','string',['length'=>64,'notnull'=>true]);
   $t->addColumn('record_id','string',['length'=>32,'notnull'=>false]);
   $t->addColumn('action','string',['length'=>32,'notnull'=>true]);
   $t->addColumn('occurred_at','bigint',['notnull'=>true]);
   $t->setPrimaryKey(['id']);$t->addIndex(['actor','occurred_at'],'physio_pt_audit_idx');
  }
  return $s;
 }
}