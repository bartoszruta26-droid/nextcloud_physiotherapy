<?php
declare(strict_types=1);
namespace OCA\NextcloudPhysiotherapy\Migration;
use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;
final class Version000500Date20261216110000 extends SimpleMigrationStep {
 public function changeSchema(IOutput $output,Closure $schemaClosure,array $options):?ISchemaWrapper {
  $s=$schemaClosure();
  if($s->hasTable('physio_public_plans'))return null;
  $t=$s->createTable('physio_public_plans');
  foreach(['id'=>32,'plan_id'=>32,'owner'=>64,'token_digest'=>64] as $k=>$len)$t->addColumn($k,'string',['length'=>$len,'notnull'=>true]);
  $t->addColumn('payload','text',['notnull'=>true]);
  $t->addColumn('revision','integer',['notnull'=>true]);
  $t->addColumn('created_at','bigint',['notnull'=>true]);
  $t->addColumn('expires_at','bigint',['notnull'=>true]);
  $t->addColumn('revoked_at','bigint',['notnull'=>false]);
  $t->addColumn('password_hash','string',['length'=>255,'notnull'=>false]);
  $t->setPrimaryKey(['id']);
  $t->addUniqueIndex(['token_digest'],'physio_public_token');
  $t->addIndex(['owner','plan_id'],'physio_public_owner');
  $t->addIndex(['expires_at'],'physio_public_expiry');
  return $s;
 }
}
