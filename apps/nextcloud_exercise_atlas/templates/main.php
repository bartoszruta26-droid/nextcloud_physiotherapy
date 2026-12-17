<?php declare(strict_types=1);
use OCA\NextcloudExerciseAtlas\Service\MuscleLinks;
$atlas = $_['optionalApps']['nextcloud_anatomy_atlas'] ?? null;
$anatomyLink = static function (string $id) use ($atlas, $_): ?string {
    if (!$atlas || !isset(MuscleLinks::LABELS[$id])) {
        return null;
    }
    $base = explode('#', $atlas, 2)[0];
    return $base . (str_contains($base, '?') ? '&' : '?') . http_build_query([
        'q' => MuscleLinks::LABELS[$id],
        'sex' => $_['diagram']['sex'],
        'view' => $_['diagram']['view'],
    ]);
};
?>
<div id="app-content">
<details><summary><?php p($l->t('Available companion apps')); ?></summary><ul><?php foreach ($_['optionalApps'] as $app => $url): ?><li><a href="<?php p($url); ?>"><?php p($app); ?></a></li><?php endforeach; ?></ul></details>
<h2><?php p($l->t('Exercise Atlas')); ?></h2>
<p><?php p($l->t('Beta: educational catalogue, not a clinically validated treatment system.')); ?></p>
<form method="get">
<fieldset>
<legend><?php p($l->t('Muscle diagram')); ?></legend>
<label for="atlas-sex"><?php p($l->t('Body model')); ?></label>
<select id="atlas-sex" name="sex">
<?php foreach (['male'=>'Male','female'=>'Female'] as $value=>$label): ?>
<option value="<?php p($value); ?>" <?php if ($value===$_['diagram']['sex']): ?>selected<?php endif; ?>><?php p($l->t($label)); ?></option>
<?php endforeach; ?>
</select>
<label for="atlas-view"><?php p($l->t('Body view')); ?></label>
<select id="atlas-view" name="view">
<?php foreach (['front'=>'Front','back'=>'Back'] as $value=>$label): ?>
<option value="<?php p($value); ?>" <?php if ($value===$_['diagram']['view']): ?>selected<?php endif; ?>><?php p($l->t($label)); ?></option>
<?php endforeach; ?>
</select>
<?php $diagramParams=['q'=>$_['query'],'category'=>$_['category'],'difficulty'=>$_['difficulty'],'equipment'=>$_['equipment'],'ordering'=>$_['ordering'],'limit'=>$_['page']['limit'],'sex'=>$_['diagram']['sex'],'view'=>$_['diagram']['view']]; ?>
<?php if (!empty($_['diagram']['paths'])): ?>
<figure><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1536" width="240" height="360" aria-label="<?php p($l->t('Educational muscle diagram')); ?>">
<?php foreach ($_['diagram']['paths'] as $shape): $id=$shape['catalogueId']; $selected=$id!==null && $id===$_['muscle']; ?>
<?php if ($id!==null): ?><a href="<?php p('?'.http_build_query($diagramParams+['muscle'=>$id])); ?>" aria-label="<?php p($l->t($_['mappedMuscles'][$id]).' ('.($_['muscleCounts'][$id]??0).')'); ?>" <?php if ($selected): ?>aria-current="true"<?php endif; ?>><?php endif; ?>
<path d="<?php p($shape['d']); ?>" fill="<?php p($selected?'#e8b44d':$shape['fill']); ?>" stroke="<?php p($selected?'#222':'#555'); ?>" stroke-width="<?php p($selected?'5':'1'); ?>"/>
<?php if ($id!==null): ?></a><?php endif; ?>
<?php endforeach; ?>
</svg></figure>
<?php else: ?>
<figure><img src="<?php p($_['diagram']['url']); ?>" alt="<?php p($l->t('Educational muscle diagram')); ?>" width="240" height="360"></figure>
<?php endif; ?>
<nav aria-label="<?php p($l->t('Muscle')); ?>">

<?php foreach ($_['mappedMuscles'] as $id=>$label): ?>
<a href="<?php p('?'.http_build_query($diagramParams+['muscle'=>$id])); ?>" <?php if ($id===$_['muscle']): ?>aria-current="true"<?php endif; ?>><?php p($l->t($label).' ('.($_['muscleCounts'][$id]??0).')'); ?></a>
<?php endforeach; ?>
<a href="<?php p('?'.http_build_query($diagramParams+['muscle'=>''])); ?>"><?php p($l->t('All muscles')); ?></a>
</nav>
</fieldset>
<label for="atlas-query"><?php p($l->t('Search exercises')); ?></label>
<input id="atlas-query" name="q" type="search" maxlength="160" value="<?php p($_['query'] ?? ''); ?>">
<label for="atlas-category"><?php p($l->t('Category')); ?></label>
<select id="atlas-category" name="category">
<option value=""><?php p($l->t('All categories')); ?></option>
<?php foreach (($_['categories'] ?? []) as $category): ?>
<option value="<?php p($category); ?>" <?php if ($category === ($_['category'] ?? '')): ?>selected<?php endif; ?>><?php p($l->t($category)); ?></option>
<?php endforeach; ?>
</select>
<label for="atlas-muscle"><?php p($l->t('Muscle')); ?></label>
<select id="atlas-muscle" name="muscle">
<option value=""><?php p($l->t('All muscles')); ?></option>
<?php foreach (array_unique(array_merge(array_keys($_['mappedMuscles']??[]),$_['muscles']??[],empty($_['muscle'])?[]:[$_['muscle']])) as $muscle): ?>
<option value="<?php p($muscle); ?>" <?php if ($muscle === ($_['muscle']??'')): ?>selected<?php endif; ?>><?php p((isset($_['mappedMuscles'][$muscle])?$l->t($_['mappedMuscles'][$muscle]):str_replace('-',' ',$muscle)).' ('.($_['muscleCounts'][$muscle]??0).')'); ?></option>
<?php endforeach; ?>
</select>
<label for="atlas-difficulty"><?php p($l->t('Difficulty')); ?></label>
<select id="atlas-difficulty" name="difficulty"><option value=""><?php p($l->t('All difficulties')); ?></option>
<?php foreach (['beginner','intermediate','advanced'] as $level): ?><option value="<?php p($level); ?>" <?php if ($level === ($_['difficulty']??'')): ?>selected<?php endif; ?>><?php p($l->t($level)); ?></option><?php endforeach; ?>
</select>
<label for="atlas-equipment"><?php p($l->t('Equipment')); ?></label>
<input id="atlas-equipment" name="equipment" type="search" maxlength="100" value="<?php p($_['equipment']??''); ?>">
<label for="atlas-ordering"><?php p($l->t('Sort by')); ?></label>
<select id="atlas-ordering" name="ordering">
<?php foreach ([''=>'Recently updated','title'=>'Title ascending','-title'=>'Title descending','difficulty'=>'Difficulty ascending','-difficulty'=>'Difficulty descending'] as $value=>$label): ?>
<option value="<?php p($value); ?>" <?php if ($value===($_['ordering']??'')): ?>selected<?php endif; ?>><?php p($l->t($label)); ?></option>
<?php endforeach; ?>
</select>
<button type="submit"><?php p($l->t('Filter')); ?></button>
<input type="hidden" name="limit" value="<?php p((string)$_['page']['limit']); ?>">
</form>
<?php if (!empty($_['optionalApps']['nextcloud_physiotherapy']) && isset(MuscleLinks::LABELS[$_['muscle']])): ?>
<a href="<?php p(explode('#', $_['optionalApps']['nextcloud_physiotherapy'], 2)[0].'#plan-muscle-'.$_['muscle']); ?>"><?php p($l->t('Choose exercises for plan')); ?></a>
<?php endif; ?>
 <?php if ($url = $anatomyLink($_['muscle'] ?? '')): ?>
<p><a href="<?php p($url); ?>"><?php p($l->t('Open in Anatomy Atlas')); ?></a></p>
<?php endif; ?>
<p><?php p($l->t('Exercises available')); ?>: <?php p((string)($_['page']['total'] ?? count($_['exercises']))); ?></p>
<?php if (!$_['exercises']): ?><p><?php p(($_['query'] ?? '') !== '' || ($_['category'] ?? '') !== '' || ($_['muscle'] ?? '') !== '' || ($_['difficulty'] ?? '') !== '' || ($_['equipment'] ?? '') !== '' ? $l->t('No matching exercises.') : $l->t('No exercises available.')); ?></p><?php endif; ?>
<?php foreach ($_['exercises'] as $exercise): ?>
<article><p><?php p(!empty($exercise['editable']) ? $l->t('Own exercise') : $l->t('Shared exercise (read only)')); ?></p><h3><?php p($exercise['title'] ?? ''); ?></h3>
<?php if (!empty($exercise['editable']) && !empty($_['optionalApps']['nextcloud_physiotherapy']) && preg_match('/^[a-f0-9]{32}$/D', $exercise['id'] ?? '')): ?>
<a href="<?php p(explode('#', $_['optionalApps']['nextcloud_physiotherapy'], 2)[0].'#atlas-copy-'.$exercise['id']); ?>"><?php p($l->t('Copy to Physiotherapy')); ?></a>
<?php endif; ?>
<p><?php p($l->t($exercise['category'] ?? '')); ?> — <?php p($exercise['bodyRegion'] ?? ''); ?></p>
<p><?php p($exercise['description'] ?? ''); ?></p>
<?php if (!empty($exercise['instructions'])): ?>
<h4><?php p($l->t('Instructions')); ?></h4>
<p><?php p($exercise['instructions']); ?></p>
<?php endif; ?>
<?php if (!empty($exercise['precautions'])): ?>
<h4><?php p($l->t('Precautions')); ?></h4>
<p><?php p($exercise['precautions']); ?></p>
<?php endif; ?>
<dl>
<?php foreach (['difficulty'=>'Difficulty','equipment'=>'Equipment','sets'=>'Sets','repetitions'=>'Repetitions','durationSeconds'=>'Duration (seconds)','restSeconds'=>'Rest (seconds)'] as $key => $label): ?>
<?php if (isset($exercise[$key]) && $exercise[$key] !== '' && $exercise[$key] !== 0): ?>
<dt><?php p($l->t($label)); ?></dt><dd><?php p($key === 'difficulty' ? $l->t((string)$exercise[$key]) : (string)$exercise[$key]); ?></dd>
<?php endif; ?>
<?php endforeach; ?>
<?php foreach (['primaryMuscles'=>'Primary muscles','secondaryMuscles'=>'Secondary muscles'] as $field=>$label): ?>
<?php if (!empty($exercise[$field])): ?>
<dt><?php p($l->t($label)); ?></dt>
<dd>
<?php foreach ($exercise[$field] as $i => $id): ?>
<?php if ($i > 0) p(', '); ?>
<?php $url = $anatomyLink($id); ?>
<?php if ($url): ?><a href="<?php p($url); ?>"><?php endif; ?>
<?php p(isset(MuscleLinks::LABELS[$id]) ? $l->t(MuscleLinks::LABELS[$id]) : str_replace('-', ' ', $id)); ?>
<?php if ($url): ?></a><?php endif; ?>
<?php endforeach; ?>
</dd>
<?php endif; ?>
<?php endforeach; ?>
</dl></article>
<?php endforeach; ?>
<?php $page=$_['page']; $params=['q'=>$_['query'],'category'=>$_['category'],'muscle'=>$_['muscle'],'difficulty'=>$_['difficulty'],'equipment'=>$_['equipment'],'ordering'=>$_['ordering'],'limit'=>$page['limit'],'sex'=>$_['diagram']['sex'],'view'=>$_['diagram']['view']]; ?>
<?php if ($page['previous']!==null || $page['next']!==null): ?>
<nav aria-label="<?php p($l->t('Catalogue pages')); ?>">
<?php if ($page['previous']!==null): ?><a rel="prev" href="<?php p('?'.http_build_query($params+['offset'=>$page['previous']])); ?>"><?php p($l->t('Previous page')); ?></a><?php endif; ?>
<span><?php p((string)($page['offset']+1)); ?>–<?php p((string)min($page['total'],$page['offset']+$page['limit'])); ?> / <?php p((string)$page['total']); ?></span>
<?php if ($page['next']!==null): ?><a rel="next" href="<?php p('?'.http_build_query($params+['offset'=>$page['next']])); ?>"><?php p($l->t('Next page')); ?></a><?php endif; ?>
</nav>
<?php endif; ?>
</div>
