<?php
declare(strict_types=1);
namespace OCA\NextcloudAnatomyAtlas\Service;

final class AnatomyCatalogue {
 public static function filter(string $query, string $group = ''): array {
  $query=mb_substr(trim($query),0,160,'UTF-8');
  $groups=self::groups();
  if ($group !== '') $groups = isset($groups[$group]) ? [$group => $groups[$group]] : [];
  if ($query==='') return $groups;
  foreach ($groups as $group=>$entries) {
   if (mb_stripos($group,$query,0,'UTF-8')!==false) continue;
   $groups[$group]=array_filter($entries,static fn(string $latin,string $name): bool =>
    mb_stripos($name,$query,0,'UTF-8')!==false || mb_stripos($latin,$query,0,'UTF-8')!==false,ARRAY_FILTER_USE_BOTH);
   if (!$groups[$group]) unset($groups[$group]);
  }
  return $groups;
 }
 /** Local identifiers are independent of translated display labels. */
 public static function records(): array {
  $records=[];
  foreach (self::groups() as $group=>$entries) {
   foreach ($entries as $name=>$latin) {
    $id=strtolower(str_replace(' ','-',$name));
    $records[$id]=['id'=>$id,'group'=>$group,'name'=>$name,'latin'=>$latin];
   }
  }
  return $records;
 }
 /** Resolve a local catalogue identifier without depending on display language. */
 public static function find(string $id): ?array {
  return self::records()[$id] ?? null;
 }
 public static function groups(): array {
  return [
   'Body regions'=>['Head'=>'Caput','Neck'=>'Collum','Thorax'=>'Thorax','Abdomen'=>'Abdomen','Pelvis'=>'Pelvis','Back'=>'Dorsum','Upper limb'=>'Membrum superius','Lower limb'=>'Membrum inferius'],
   'Skeletal system'=>['Skull'=>'Cranium','Vertebral column'=>'Columna vertebralis','Ribs'=>'Costae','Sternum'=>'Sternum','Clavicle'=>'Clavicula','Scapula'=>'Scapula','Humerus'=>'Humerus','Radius'=>'Radius','Ulna'=>'Ulna','Femur'=>'Femur','Patella'=>'Patella','Tibia'=>'Tibia','Fibula'=>'Fibula','Sacrum'=>'Os sacrum','Coccyx'=>'Os coccygis','Calcaneus'=>'Calcaneus','Talus'=>'Talus'],
   'Muscular system'=>['Deltoid'=>'Musculus deltoideus','Biceps brachii'=>'Musculus biceps brachii','Triceps brachii'=>'Musculus triceps brachii','Trapezius'=>'Musculus trapezius','Gluteus maximus'=>'Musculus gluteus maximus','Rectus femoris'=>'Musculus rectus femoris','Gastrocnemius'=>'Musculus gastrocnemius','Soleus'=>'Musculus soleus','Tibialis anterior'=>'Musculus tibialis anterior','Gluteus medius'=>'Musculus gluteus medius','Supraspinatus'=>'Musculus supraspinatus','Infraspinatus'=>'Musculus infraspinatus'],
   'Joints'=>['Shoulder joint'=>'Articulatio humeri','Elbow joint'=>'Articulatio cubiti','Hip joint'=>'Articulatio coxae','Knee joint'=>'Articulatio genus','Wrist joint'=>'Articulatio radiocarpalis','Ankle joint'=>'Articulatio talocruralis','Temporomandibular joint'=>'Articulatio temporomandibularis','Sacroiliac joint'=>'Articulatio sacroiliaca','Acromioclavicular joint'=>'Articulatio acromioclavicularis'],
   'Nervous system'=>['Brain'=>'Encephalon','Spinal cord'=>'Medulla spinalis','Sciatic nerve'=>'Nervus ischiadicus','Median nerve'=>'Nervus medianus','Ulnar nerve'=>'Nervus ulnaris','Radial nerve'=>'Nervus radialis','Femoral nerve'=>'Nervus femoralis','Tibial nerve'=>'Nervus tibialis','Obturator nerve'=>'Nervus obturatorius'],
   'Cardiovascular system'=>['Heart'=>'Cor','Aorta'=>'Aorta','Superior vena cava'=>'Vena cava superior','Inferior vena cava'=>'Vena cava inferior','Femoral artery'=>'Arteria femoralis','Radial artery'=>'Arteria radialis','Brachial artery'=>'Arteria brachialis','Popliteal artery'=>'Arteria poplitea'],
   'Respiratory system'=>['Nasal cavity'=>'Cavitas nasi','Larynx'=>'Larynx','Trachea'=>'Trachea','Lungs'=>'Pulmones','Diaphragm'=>'Diaphragma','Bronchi'=>'Bronchi','Pleura'=>'Pleura'],
   'Lymphatic system'=>['Thoracic duct'=>'Ductus thoracicus','Spleen'=>'Splen','Thymus'=>'Thymus','Lymph nodes'=>'Nodi lymphatici'],
   'Digestive system'=>['Esophagus'=>'Oesophagus','Stomach'=>'Gaster','Liver'=>'Hepar','Pancreas'=>'Pancreas','Small intestine'=>'Intestinum tenue','Large intestine'=>'Intestinum crassum','Duodenum'=>'Duodenum','Jejunum'=>'Jejunum','Ileum'=>'Ileum'],
   'Urinary system'=>['Kidney'=>'Ren','Ureter'=>'Ureter','Urinary bladder'=>'Vesica urinaria','Urethra'=>'Urethra'],
   'Endocrine system'=>['Pituitary gland'=>'Hypophysis','Thyroid gland'=>'Glandula thyroidea','Adrenal gland'=>'Glandula suprarenalis','Pineal gland'=>'Glandula pinealis','Parathyroid glands'=>'Glandulae parathyroideae'],
   'Sensory organs'=>['Eye'=>'Oculus','Cornea'=>'Cornea','Retina'=>'Retina','Cochlea'=>'Cochlea','Vestibule'=>'Vestibulum','Lens'=>'Lens','Tympanic membrane'=>'Membrana tympanica'],
   'Integumentary system'=>['Skin'=>'Cutis','Epidermis'=>'Epidermis','Dermis'=>'Dermis','Hair'=>'Pilus','Nail'=>'Unguis'],
   'Connective structures'=>['Achilles tendon'=>'Tendo calcaneus','Plantar aponeurosis'=>'Aponeurosis plantaris','Thoracolumbar fascia'=>'Fascia thoracolumbalis','Iliotibial tract'=>'Tractus iliotibialis','Patellar ligament'=>'Ligamentum patellae','Anterior cruciate ligament'=>'Ligamentum cruciatum anterius','Posterior cruciate ligament'=>'Ligamentum cruciatum posterius'],
  ];
 }
}
