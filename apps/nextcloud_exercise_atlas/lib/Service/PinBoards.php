<?php
declare(strict_types=1);
namespace OCA\NextcloudExerciseAtlas\Service;

final class PinBoards {
 public const BASE='https://www.pinterest.com/bp_tyt_dr/';
 public const GROUPS=[
  'joga'=>['Joga','Pozycje stojące','Pozycje siedzące','Równowaga','Sekwencje','Oddech','Wykroki','Podpory','Odwrócone','Klęk','Wygięcia','Leżenie'],
  'functional-training'=>['Trening funkcjonalny','Przysiad','Wykrok','Pchanie','Przyciąganie','Rotacja','Stabilizacja','Podpory','Zwisy','Mobilność','Piłka','Taśmy','Sporty walki','Równowaga','Teren','Skoki','Siła','Siad','Do weryfikacji'],
  'pilates'=>['Pilates','Reformer','Ring 2','Pad slider','BOSU','Klocek','No','Roller','Kij','Taśma','Ring','Duża piłka','Hantle','Mata','Barre','Mała piłka','HIIT','Skrzynia'],
  'qigong'=>['QiGong','Oddech','Ruchy ramion','Przenoszenie ciężaru','Sekwencje','Wygięcia','Siad','Rotacja','Skłony','Automasaż','Postawa','Równowaga','Klęk','Do weryfikacji'],
 ];
}
