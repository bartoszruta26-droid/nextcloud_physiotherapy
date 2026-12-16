<?php declare(strict_types=1); ?>
<div id="app-content">
<details><summary><?php p($l->t('Available companion apps')); ?></summary><ul><?php foreach ($_['optionalApps'] as $app => $url): ?><li><a href="<?php p($url); ?>"><?php p($app); ?></a></li><?php endforeach; ?></ul></details>
 <h2><?php p($l->t('Anatomy Atlas')); ?></h2>
 <p><?php p($l->t('Schematic body regions for educational use.')); ?></p>
 <img src="<?php p($_['diagram']); ?>" alt="<?php p($l->t('Schematic body regions')); ?>" width="320" height="540">
 <h3><?php p($l->t('Body regions')); ?></h3>
 <dl>
 <?php foreach (['Head'=>'Caput','Neck'=>'Collum','Thorax'=>'Thorax','Abdomen'=>'Abdomen','Pelvis'=>'Pelvis','Back'=>'Dorsum','Upper limb'=>'Membrum superius','Lower limb'=>'Membrum inferius'] as $region => $latin): ?>
 <dt><?php p($l->t($region)); ?></dt><dd lang="la"><?php p($latin); ?></dd>
 <?php endforeach; ?>
 </dl>
 <h3><?php p($l->t('Skeletal system')); ?></h3>
 <dl>
 <?php foreach (['Skull'=>'Cranium','Vertebral column'=>'Columna vertebralis','Ribs'=>'Costae','Sternum'=>'Sternum','Clavicle'=>'Clavicula','Scapula'=>'Scapula','Humerus'=>'Humerus','Radius'=>'Radius','Ulna'=>'Ulna','Femur'=>'Femur','Patella'=>'Patella','Tibia'=>'Tibia','Fibula'=>'Fibula'] as $name=>$latin): ?>
 <dt><?php p($l->t($name)); ?></dt><dd lang="la"><?php p($latin); ?></dd>
 <?php endforeach; ?>
 </dl>
 <h3><?php p($l->t('Muscular system')); ?></h3>
 <dl>
 <?php foreach (['Deltoid'=>'Musculus deltoideus','Biceps brachii'=>'Musculus biceps brachii','Triceps brachii'=>'Musculus triceps brachii','Trapezius'=>'Musculus trapezius','Gluteus maximus'=>'Musculus gluteus maximus','Rectus femoris'=>'Musculus rectus femoris','Gastrocnemius'=>'Musculus gastrocnemius'] as $name=>$latin): ?>
 <dt><?php p($l->t($name)); ?></dt><dd lang="la"><?php p($latin); ?></dd>
 <?php endforeach; ?>
 </dl>
 <h3><?php p($l->t('Joints')); ?></h3>
 <dl>
 <?php foreach (['Shoulder joint'=>'Articulatio humeri','Elbow joint'=>'Articulatio cubiti','Hip joint'=>'Articulatio coxae','Knee joint'=>'Articulatio genus','Wrist joint'=>'Articulatio radiocarpalis','Ankle joint'=>'Articulatio talocruralis'] as $name=>$latin): ?>
 <dt><?php p($l->t($name)); ?></dt><dd lang="la"><?php p($latin); ?></dd>
 <?php endforeach; ?>
 </dl>
</div>
