<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Migration;
use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;
final class Version000200Date20261214000000 extends SimpleMigrationStep {
 public function changeSchema(IOutput $output, Closure $schemaClosure, array $options): ?ISchemaWrapper {
  $schema=$schemaClosure();
  if (!$schema->hasTable('physio_plans')) {
   $t=$schema->createTable('physio_plans');
   $t->addColumn('id','string',['length'=>32,'notnull'=>true]);
   $t->addColumn('owner','string',['length'=>64,'notnull'=>true]);
   $t->addColumn('payload','text',['notnull'=>true]);
   $t->addColumn('updated_at','bigint',['notnull'=>true]);
   $t->setPrimaryKey(['id']);
   $t->addIndex(['owner'],'physio_plan_owner_idx');
  }
  return $schema;
 }
}