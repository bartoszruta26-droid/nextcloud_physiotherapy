<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Migration;
use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\DB\Types;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;

class Version000500Date20261219094500 extends SimpleMigrationStep {
 public function changeSchema(IOutput $output,Closure $schemaClosure,array $options):?ISchemaWrapper {
  $schema=$schemaClosure();
  if(!$schema->hasTable('physio_consults')){
   $t=$schema->createTable('physio_consults');
   foreach(['id'=>32,'owner'=>64,'recipient'=>64,'patient_id'=>32,'entry_id'=>32,'kind'=>32,'event_date'=>10] as $key=>$size)
    $t->addColumn($key,Types::STRING,['length'=>$size,'notnull'=>true]);
   foreach(['revision','created_at','expires_at','revoked_at'] as $key)$t->addColumn($key,Types::BIGINT,['notnull'=>true]);
   $t->setPrimaryKey(['id'],'ph_cons_pk');
   $t->addIndex(['recipient','expires_at'],'ph_cons_in');
   $t->addIndex(['owner','patient_id'],'ph_cons_out');
  }
  if(!$schema->hasTable('physio_consult_reads')){
   $t=$schema->createTable('physio_consult_reads');
   foreach(['id','consult_id'] as $key)$t->addColumn($key,Types::STRING,['length'=>32,'notnull'=>true]);
   $t->addColumn('read_at',Types::BIGINT,['notnull'=>true]);
   $t->setPrimaryKey(['id'],'ph_read_pk');
   $t->addIndex(['consult_id','read_at'],'ph_read_cons');
  }
  return $schema;
 }
}
