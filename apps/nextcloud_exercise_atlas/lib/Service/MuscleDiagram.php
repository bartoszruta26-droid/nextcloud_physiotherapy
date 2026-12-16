<?php
declare(strict_types=1);
namespace OCA\NextcloudExerciseAtlas\Service;

final class MuscleDiagram {
 /** Only unambiguous anatomical matches; broad muscle groups remain unmapped. */
 public static function catalogueId(string $group): ?string {
  $group=preg_replace('/_(LEFT|RIGHT)$/D','',$group);
  return ['BICEPS'=>'biceps-brachii','TRICEPS'=>'triceps-brachii','TRAPEZIUS'=>'trapezius'][$group]??null;
 }
 public static function filterOptions(): array {
  return ['biceps-brachii'=>'Biceps brachii','trapezius'=>'Trapezius','triceps-brachii'=>'Triceps brachii'];
 }
 public static function selection(string $sex='male', string $view='front'): array {
  $sex=in_array($sex,['male','female'],true)?$sex:'male';
  $view=in_array($view,['front','back'],true)?$view:'front';
  return ['sex'=>$sex,'view'=>$view,'file'=>$sex.'-'.$view.'.svg'];
 }
}
