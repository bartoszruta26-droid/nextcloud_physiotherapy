<?php
declare(strict_types=1);
namespace OCA\NextcloudExerciseAtlas\Migration;
use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;
final class Version000100Date20261214000000 extends SimpleMigrationStep {
 public function changeSchema(IOutput $output, Closure $schemaClosure, array $options): ?ISchemaWrapper {
  $schema = $schemaClosure();
  if (!$schema->hasTable('exatlas_exercises')) {
   $t=$schema->createTable('exatlas_exercises');
   $t->addColumn('id','string',['length'=>32,'notnull'=>true]);
   $t->addColumn('owner','string',['length'=>64,'notnull'=>true]);
   $t->addColumn('payload','text',['notnull'=>true]);
   $t->addColumn('updated_at','bigint',['notnull'=>true]);
   $t->setPrimaryKey(['id']);
   $t->addIndex(['owner'],'exatlas_owner_idx');
  }
  if (!$schema->hasTable('exatlas_shares')) {
   $t=$schema->createTable('exatlas_shares');
   $t->addColumn('exercise_id','string',['length'=>32,'notnull'=>true]);
   $t->addColumn('recipient','string',['length'=>64,'notnull'=>true]);
   $t->setPrimaryKey(['exercise_id','recipient']);
   $t->addIndex(['recipient'],'exatlas_recipient_idx');
  }
  return $schema;
 }
}