<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Migration;
use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;
final class Version000300Date20261214020000 extends SimpleMigrationStep {
 public function changeSchema(IOutput $output,Closure $schemaClosure,array $options): ?ISchemaWrapper {
  $s=$schemaClosure();$t=$s->getTable('physio_plans');
  if(!$t->hasColumn('revision'))$t->addColumn('revision','integer',['notnull'=>true,'default'=>1]);
  return $s;
 }
}
