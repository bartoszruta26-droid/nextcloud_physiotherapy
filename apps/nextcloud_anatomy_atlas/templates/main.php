<?php declare(strict_types=1); ?>
<div id="app-content">
<details><summary><?php p($l->t('Available companion apps')); ?></summary><ul><?php foreach ($_['optionalApps'] as $app => $url): ?><li><a href="<?php p($url); ?>"><?php p($app); ?></a></li><?php endforeach; ?></ul></details>
 <h2><?php p($l->t('Anatomy Atlas')); ?></h2>
 <p><?php p($l->t('Schematic body regions for educational use.')); ?></p>
 <img src="<?php p($_['diagram']); ?>" alt="<?php p($l->t('Schematic body regions')); ?>" width="320" height="540">
 <form method="get">
 <label for="anatomy-query"><?php p($l->t('Search anatomy')); ?></label>
 <input id="anatomy-query" name="q" maxlength="160" value="<?php p($_['query']); ?>">
 <button type="submit"><?php p($l->t('Search')); ?></button>
 </form>
 <?php if (!$_['groups']): ?><p><?php p($l->t('No matching structures.')); ?></p><?php endif; ?>
 <?php foreach ($_['groups'] as $group => $entries): ?>
 <h3><?php p($l->t($group)); ?></h3>
 <dl>
 <?php foreach ($entries as $name => $latin): ?>
 <dt><?php p($l->t($name)); ?></dt><dd lang="la"><?php p($latin); ?></dd>
 <?php endforeach; ?>
 </dl>
 <?php endforeach; ?>
</div>
