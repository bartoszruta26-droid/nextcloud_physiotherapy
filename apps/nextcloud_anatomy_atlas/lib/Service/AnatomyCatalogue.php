<?php
declare(strict_types=1);
namespace OCA\NextcloudAnatomyAtlas\Service;

final class AnatomyCatalogue {
 public static function groups(): array {
  return [
   'Body regions'=>['Head'=>'Caput','Neck'=>'Collum','Thorax'=>'Thorax','Abdomen'=>'Abdomen','Pelvis'=>'Pelvis','Back'=>'Dorsum','Upper limb'=>'Membrum superius','Lower limb'=>'Membrum inferius'],
   'Skeletal system'=>['Skull'=>'Cranium','Vertebral column'=>'Columna vertebralis','Ribs'=>'Costae','Sternum'=>'Sternum','Clavicle'=>'Clavicula','Scapula'=>'Scapula','Humerus'=>'Humerus','Radius'=>'Radius','Ulna'=>'Ulna','Femur'=>'Femur','Patella'=>'Patella','Tibia'=>'Tibia','Fibula'=>'Fibula'],
   'Muscular system'=>['Deltoid'=>'Musculus deltoideus','Biceps brachii'=>'Musculus biceps brachii','Triceps brachii'=>'Musculus triceps brachii','Trapezius'=>'Musculus trapezius','Gluteus maximus'=>'Musculus gluteus maximus','Rectus femoris'=>'Musculus rectus femoris','Gastrocnemius'=>'Musculus gastrocnemius'],
   'Joints'=>['Shoulder joint'=>'Articulatio humeri','Elbow joint'=>'Articulatio cubiti','Hip joint'=>'Articulatio coxae','Knee joint'=>'Articulatio genus','Wrist joint'=>'Articulatio radiocarpalis','Ankle joint'=>'Articulatio talocruralis'],
  ];
 }
}
