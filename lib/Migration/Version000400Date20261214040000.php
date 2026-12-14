<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Migration;
use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;
final class Version000400Date20261214040000 extends SimpleMigrationStep {
 public function changeSchema(IOutput $output,Closure $schemaClosure,array $options):?ISchemaWrapper {
  $s=$schemaClosure();
  if(!$s->hasTable('physio_plan_grants')){
   $t=$s->createTable('physio_plan_grants');
   foreach(['id'=>32,'plan_id'=>32,'owner'=>64,'recipient'=>64] as $k=>$len)$t->addColumn($k,'string',['length'=>$len,'notnull'=>true]);
   $t->addColumn('payload','text',['notnull'=>true]);$t->addColumn('revision','integer',['notnull'=>true]);$t->addColumn('expires_at','bigint',['notnull'=>true]);$t->setPrimaryKey(['id']);
   $t->addIndex(['owner','plan_id'],'physio_grant_owner');$t->addIndex(['recipient','expires_at'],'physio_grant_recipient');
  }
  return $s;
 }
}
