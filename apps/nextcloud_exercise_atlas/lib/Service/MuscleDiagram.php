<?php
declare(strict_types=1);
namespace OCA\NextcloudExerciseAtlas\Service;

final class MuscleDiagram {
 /** Only unambiguous anatomical matches; broad muscle groups remain unmapped. */
 public static function catalogueId(string $group): ?string {
  $group=preg_replace('/_(LEFT|RIGHT)$/D','',$group);
  return ['LATS'=>'latissimus-dorsi','BICEPS'=>'biceps-brachii','TRICEPS'=>'triceps-brachii','TRAPEZIUS'=>'trapezius'][$group]??null;
 }
 public static function filterOptions(): array {
  return ['biceps-brachii'=>'Biceps brachii','latissimus-dorsi'=>'Latissimus dorsi','trapezius'=>'Trapezius','triceps-brachii'=>'Triceps brachii'];
 }
 /** Read only bundled geometry; never forward raw SVG markup. */
 public static function paths(string $sex='male', string $view='front'): array {
  $file=self::selection($sex,$view)['file'];
  $svg=file_get_contents(__DIR__.'/../../img/'.$file);
  if ($svg===false) return [];
  preg_match_all('/<path\b([^>]+)\/>/',$svg,$matches);
  $paths=[];
  foreach ($matches[1] as $attributes) {
   preg_match_all('/\b(d|data-group|fill)="([^"]*)"/',$attributes,$parts,PREG_SET_ORDER);
   $values=[];
   foreach ($parts as $part) $values[$part[1]]=$part[2];
   $d=$values['d']??'';
   if (!preg_match('/^[Mm][0-9MmZzLlHhVvCcSsQqTtAaEe.,+\s-]+$/D',$d)) continue;
   $group=$values['data-group']??'';
   $paths[]=['d'=>$d,'catalogueId'=>self::catalogueId($group),'fill'=>$group===''?'#d4d4d4':'#a56b67'];
  }
  return $paths;
 }
 public static function selection(string $sex='male', string $view='front'): array {
  $sex=in_array($sex,['male','female'],true)?$sex:'male';
  $view=in_array($view,['front','back'],true)?$view:'front';
  return ['sex'=>$sex,'view'=>$view,'file'=>$sex.'-'.$view.'.svg'];
 }
}
