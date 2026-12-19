<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Migration;
use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;
use OCP\DB\Types;
class Version000801Date20261218220000 extends SimpleMigrationStep {
 public function changeSchema(IOutput $output,Closure $schemaClosure,array $options):?ISchemaWrapper {
  $schema=$schemaClosure();
  if($schema->hasTable('physio_handoffs'))return null;
  $t=$schema->createTable('physio_handoffs');
  foreach(['digest'=>64,'sender'=>64,'recipient'=>64,'plan_id'=>32,'new_plan'=>32] as $name=>$length)
   $t->addColumn($name,Types::STRING,['length'=>$length,'notnull'=>true]);
  foreach(['expires_at','accepted_at','revision'] as $name)
   $t->addColumn($name,Types::BIGINT,['notnull'=>true]);
  $t->setPrimaryKey(['digest'],'physio_handoff_pk');
  $t->addIndex(['plan_id'],'physio_handoff_plan');
  return $schema;
 }
}
