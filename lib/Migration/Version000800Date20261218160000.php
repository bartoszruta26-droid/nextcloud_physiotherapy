<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Migration;
use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;
use OCP\DB\Types;
class Version000800Date20261218160000 extends SimpleMigrationStep {
 public function changeSchema(IOutput $output, Closure $schemaClosure,array $options):?ISchemaWrapper {
  $schema=$schemaClosure();
  if($schema->hasTable('physio_sessions'))return null;
  $t=$schema->createTable('physio_sessions');
  foreach(['id'=>32,'plan_id'=>32,'owner'=>64,'request_id'=>32,'status'=>16] as $name=>$length)
   $t->addColumn($name,Types::STRING,['length'=>$length,'notnull'=>true]);
  $t->addColumn('revision',Types::INTEGER,['notnull'=>true]);
  $t->addColumn('created_at',Types::BIGINT,['notnull'=>true]);
  $t->addColumn('payload',Types::TEXT,['notnull'=>true]);
  $t->setPrimaryKey(['id']);
  $t->addUniqueIndex(['owner','request_id'],'physio_sess_req_uq');
  $t->addIndex(['owner','plan_id','created_at'],'physio_sess_plan_idx');
  return $schema;
 }
}
