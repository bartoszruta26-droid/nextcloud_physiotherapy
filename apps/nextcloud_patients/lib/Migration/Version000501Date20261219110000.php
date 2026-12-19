<?php
declare(strict_types=1);
namespace OCA\NextcloudPatients\Migration;
use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\DB\Types;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;

class Version000501Date20261219110000 extends SimpleMigrationStep {
 public function changeSchema(IOutput $output,Closure $schemaClosure,array $options):?ISchemaWrapper {
  $schema=$schemaClosure();
  $table=$schema->getTable('physio_consults');
  foreach(['allow_reply','answered_at'] as $name){
   if(!$table->hasColumn($name))$table->addColumn($name,Types::BIGINT,['notnull'=>true,'default'=>0]);
  }
  return $schema;
 }
}
