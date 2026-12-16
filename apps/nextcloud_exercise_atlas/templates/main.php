<?php declare(strict_types=1); ?>
<div id="app-content">
<details><summary><?php p($l->t('Available companion apps')); ?></summary><ul><?php foreach ($_['optionalApps'] as $app => $url): ?><li><a href="<?php p($url); ?>"><?php p($app); ?></a></li><?php endforeach; ?></ul></details>
<h2><?php p($l->t('Exercise Atlas')); ?></h2>
<?php if (!$_['exercises']): ?><p><?php p($l->t('No exercises available.')); ?></p><?php endif; ?>
<?php foreach ($_['exercises'] as $exercise): ?>
<article><h3><?php p($exercise['title'] ?? ''); ?></h3>
<p><?php p($exercise['category'] ?? ''); ?> — <?php p($exercise['bodyRegion'] ?? ''); ?></p>
<p><?php p($exercise['description'] ?? ''); ?></p>
<p><?php p($exercise['instructions'] ?? ''); ?></p>
<p><?php p($exercise['precautions'] ?? ''); ?></p>
<dl>
<?php foreach (['difficulty'=>'Difficulty','equipment'=>'Equipment','sets'=>'Sets','repetitions'=>'Repetitions','durationSeconds'=>'Duration (seconds)','restSeconds'=>'Rest (seconds)'] as $key => $label): ?>
<?php if (isset($exercise[$key]) && $exercise[$key] !== '' && $exercise[$key] !== 0): ?>
<dt><?php p($l->t($label)); ?></dt><dd><?php p((string)$exercise[$key]); ?></dd>
<?php endif; ?>
<?php endforeach; ?>
</dl></article>
<?php endforeach; ?>
</div>
