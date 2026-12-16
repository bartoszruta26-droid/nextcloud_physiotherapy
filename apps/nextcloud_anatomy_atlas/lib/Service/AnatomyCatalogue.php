<?php
declare(strict_types=1);
namespace OCA\NextcloudAnatomyAtlas\Service;

final class AnatomyCatalogue {
 public static function polishLabels(): array {
  return [
   'Head'=>'Głowa',
   'Neck'=>'Szyja',
   'Thorax'=>'Klatka piersiowa',
   'Abdomen'=>'Brzuch',
   'Pelvis'=>'Miednica',
   'Back'=>'Grzbiet',
   'Upper limb'=>'Kończyna górna',
   'Lower limb'=>'Kończyna dolna',
   'Skull'=>'Czaszka',
   'Vertebral column'=>'Kręgosłup',
   'Ribs'=>'Żebra',
   'Sternum'=>'Mostek',
   'Clavicle'=>'Obojczyk',
   'Scapula'=>'Łopatka',
   'Humerus'=>'Kość ramienna',
   'Radius'=>'Kość promieniowa',
   'Ulna'=>'Kość łokciowa',
   'Femur'=>'Kość udowa',
   'Patella'=>'Rzepka',
   'Tibia'=>'Kość piszczelowa',
   'Fibula'=>'Kość strzałkowa',
   'Sacrum'=>'Kość krzyżowa',
   'Coccyx'=>'Kość guziczna',
   'Calcaneus'=>'Kość piętowa',
   'Talus'=>'Kość skokowa',
   'Latissimus dorsi'=>'Mięsień najszerszy grzbietu',
   'Pectoralis major'=>'Mięsień piersiowy większy',
   'Pectoralis minor'=>'Mięsień piersiowy mniejszy',
   'Brachialis'=>'Mięsień ramienny',
   'Brachioradialis'=>'Mięsień ramienno-promieniowy',
   'Rhomboid major'=>'Mięsień równoległoboczny większy',
   'Rhomboid minor'=>'Mięsień równoległoboczny mniejszy',
   'Teres major'=>'Mięsień obły większy',
   'Teres minor'=>'Mięsień obły mniejszy',
   'Subscapularis'=>'Mięsień podłopatkowy',
   'Deltoid'=>'Mięsień naramienny',
   'Biceps brachii'=>'Mięsień dwugłowy ramienia',
   'Triceps brachii'=>'Mięsień trójgłowy ramienia',
   'Trapezius'=>'Mięsień czworoboczny',
   'Gluteus maximus'=>'Mięsień pośladkowy wielki',
   'Rectus femoris'=>'Mięsień prosty uda',
   'Gastrocnemius'=>'Mięsień brzuchaty łydki',
   'Soleus'=>'Mięsień płaszczkowaty',
   'Tibialis anterior'=>'Mięsień piszczelowy przedni',
   'Gluteus medius'=>'Mięsień pośladkowy średni',
   'Supraspinatus'=>'Mięsień nadgrzebieniowy',
   'Infraspinatus'=>'Mięsień podgrzebieniowy',
   'Shoulder joint'=>'Staw ramienny',
   'Elbow joint'=>'Staw łokciowy',
   'Hip joint'=>'Staw biodrowy',
   'Knee joint'=>'Staw kolanowy',
   'Wrist joint'=>'Staw promieniowo-nadgarstkowy',
   'Ankle joint'=>'Staw skokowy górny',
   'Temporomandibular joint'=>'Staw skroniowo-żuchwowy',
   'Sacroiliac joint'=>'Staw krzyżowo-biodrowy',
   'Acromioclavicular joint'=>'Staw barkowo-obojczykowy',
   'Brain'=>'Mózgowie',
   'Spinal cord'=>'Rdzeń kręgowy',
   'Sciatic nerve'=>'Nerw kulszowy',
   'Median nerve'=>'Nerw pośrodkowy',
   'Ulnar nerve'=>'Nerw łokciowy',
   'Radial nerve'=>'Nerw promieniowy',
   'Femoral nerve'=>'Nerw udowy',
   'Tibial nerve'=>'Nerw piszczelowy',
   'Obturator nerve'=>'Nerw zasłonowy',
   'Heart'=>'Serce',
   'Aorta'=>'Aorta',
   'Superior vena cava'=>'Żyła główna górna',
   'Inferior vena cava'=>'Żyła główna dolna',
   'Femoral artery'=>'Tętnica udowa',
   'Radial artery'=>'Tętnica promieniowa',
   'Brachial artery'=>'Tętnica ramienna',
   'Popliteal artery'=>'Tętnica podkolanowa',
   'Nasal cavity'=>'Jama nosowa',
   'Larynx'=>'Krtań',
   'Trachea'=>'Tchawica',
   'Lungs'=>'Płuca',
   'Diaphragm'=>'Przepona',
   'Bronchi'=>'Oskrzela',
   'Pleura'=>'Opłucna',
   'Thoracic duct'=>'Przewód piersiowy',
   'Spleen'=>'Śledziona',
   'Thymus'=>'Grasica',
   'Lymph nodes'=>'Węzły chłonne',
   'Esophagus'=>'Przełyk',
   'Stomach'=>'Żołądek',
   'Liver'=>'Wątroba',
   'Pancreas'=>'Trzustka',
   'Small intestine'=>'Jelito cienkie',
   'Large intestine'=>'Jelito grube',
   'Duodenum'=>'Dwunastnica',
   'Jejunum'=>'Jelito czcze',
   'Ileum'=>'Jelito kręte',
   'Kidney'=>'Nerka',
   'Ureter'=>'Moczowód',
   'Urinary bladder'=>'Pęcherz moczowy',
   'Urethra'=>'Cewka moczowa',
   'Pituitary gland'=>'Przysadka mózgowa',
   'Thyroid gland'=>'Tarczyca',
   'Adrenal gland'=>'Nadnercze',
   'Pineal gland'=>'Szyszynka',
   'Parathyroid glands'=>'Przytarczyce',
   'Eye'=>'Oko',
   'Cornea'=>'Rogówka',
   'Retina'=>'Siatkówka',
   'Cochlea'=>'Ślimak',
   'Vestibule'=>'Przedsionek',
   'Lens'=>'Soczewka',
   'Tympanic membrane'=>'Błona bębenkowa',
   'Skin'=>'Skóra',
   'Epidermis'=>'Naskórek',
   'Dermis'=>'Skóra właściwa',
   'Hair'=>'Włos',
   'Nail'=>'Paznokieć',
   'Achilles tendon'=>'Ścięgno piętowe',
   'Plantar aponeurosis'=>'Rozcięgno podeszwowe',
   'Thoracolumbar fascia'=>'Powięź piersiowo-lędźwiowa',
   'Iliotibial tract'=>'Pasmo biodrowo-piszczelowe',
   'Patellar ligament'=>'Więzadło rzepki',
   'Anterior cruciate ligament'=>'Więzadło krzyżowe przednie',
   'Posterior cruciate ligament'=>'Więzadło krzyżowe tylne',
   'Body regions'=>'Okolice ciała',
   'Skeletal system'=>'Układ kostny',
   'Muscular system'=>'Układ mięśniowy',
   'Joints'=>'Stawy',
   'Nervous system'=>'Układ nerwowy',
   'Cardiovascular system'=>'Układ sercowo-naczyniowy',
   'Respiratory system'=>'Układ oddechowy',
   'Lymphatic system'=>'Układ limfatyczny',
   'Digestive system'=>'Układ pokarmowy',
   'Urinary system'=>'Układ moczowy',
   'Endocrine system'=>'Układ dokrewny',
   'Sensory organs'=>'Narządy zmysłów',
   'Integumentary system'=>'Powłoka wspólna',
   'Connective structures'=>'Struktury łącznotkankowe',
  ];
 }
 public static function synonyms(): array {
  return ['Scapula'=>['shoulder blade'],'Patella'=>['kneecap'],'Clavicle'=>['collarbone'],'Vertebral column'=>['spine','backbone'],'Achilles tendon'=>['calcaneal tendon','ścięgno Achillesa'],'Tibia'=>['shinbone'],'Femur'=>['thigh bone']];
 }
 public static function normalize(string $value): string {
  return strtr(mb_strtolower($value,'UTF-8'),['ą'=>'a','ć'=>'c','ę'=>'e','ł'=>'l','ń'=>'n','ó'=>'o','ś'=>'s','ź'=>'z','ż'=>'z']);
 }
 public static function filter(string $query, string $group = ''): array {
  $query=mb_substr(trim($query),0,160,'UTF-8');
  $query=self::normalize($query);
  $labels=self::polishLabels();
  $groups=self::groups();
  if ($group !== '') $groups = isset($groups[$group]) ? [$group => $groups[$group]] : [];
  if ($query==='') return $groups;
  foreach ($groups as $group=>$entries) {
   if (str_contains(self::normalize($group.' '.($labels[$group]??'')),$query)) continue;
   $groups[$group]=array_filter($entries,static fn(string $latin,string $name): bool =>
    str_contains(self::normalize($name.' '.$latin.' '.($labels[$name]??'').' '.implode(' ',self::synonyms()[$name]??[])),$query),ARRAY_FILTER_USE_BOTH);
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
    $records[$id]=['id'=>$id,'group'=>$group,'name'=>$name,'latin'=>$latin,'polish'=>self::polishLabels()[$name]??$name,'synonyms'=>self::synonyms()[$name]??[]];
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
   'Muscular system'=>['Latissimus dorsi'=>'Musculus latissimus dorsi','Pectoralis major'=>'Musculus pectoralis major','Pectoralis minor'=>'Musculus pectoralis minor','Brachialis'=>'Musculus brachialis','Brachioradialis'=>'Musculus brachioradialis','Rhomboid major'=>'Musculus rhomboideus major','Rhomboid minor'=>'Musculus rhomboideus minor','Teres major'=>'Musculus teres major','Teres minor'=>'Musculus teres minor','Subscapularis'=>'Musculus subscapularis','Deltoid'=>'Musculus deltoideus','Biceps brachii'=>'Musculus biceps brachii','Triceps brachii'=>'Musculus triceps brachii','Trapezius'=>'Musculus trapezius','Gluteus maximus'=>'Musculus gluteus maximus','Rectus femoris'=>'Musculus rectus femoris','Gastrocnemius'=>'Musculus gastrocnemius','Soleus'=>'Musculus soleus','Tibialis anterior'=>'Musculus tibialis anterior','Gluteus medius'=>'Musculus gluteus medius','Supraspinatus'=>'Musculus supraspinatus','Infraspinatus'=>'Musculus infraspinatus'],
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
