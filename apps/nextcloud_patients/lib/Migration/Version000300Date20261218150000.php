<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Migration;
use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;
final class Version000300Date20261218150000 extends SimpleMigrationStep {
 public function changeSchema(IOutput $output,Closure $schemaClosure,array $options):?ISchemaWrapper {
  $s=$schemaClosure();
  if(!$s->hasTable('physio_patient_grants')){
   $t=$s->createTable('physio_patient_grants');
   $t->addColumn('patient_id','string',['length'=>32,'notnull'=>true]);
   $t->addColumn('grantee','string',['length'=>64,'notnull'=>true]);
   $t->addColumn('category','string',['length'=>32,'notnull'=>true]);
   $t->addColumn('permission','string',['length'=>16,'notnull'=>true]);
   $t->addColumn('granted_by','string',['length'=>64,'notnull'=>true]);
   $t->addColumn('expires_at','bigint',['notnull'=>true]);
   $t->setPrimaryKey(['patient_id','grantee','category']);
   $t->addIndex(['grantee','expires_at'],'physio_grant_expiry');
  }
  return $s;
 }
}
