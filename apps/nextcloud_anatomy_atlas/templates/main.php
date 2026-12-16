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
</div>
