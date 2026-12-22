<?php declare(strict_types=1);
script('nextcloud_anatomy_atlas', 'atlas-media');
script('nextcloud_anatomy_atlas', 'media-audit');
script('nextcloud_anatomy_atlas', 'exercise-selection');
use OCA\NextcloudAnatomyAtlas\Service\MuscleLinks;
$exerciseAtlas = $_['optionalApps']['nextcloud_exercise_atlas'] ?? null;
$exerciseLinks = [];
$structureFilters=[
 'Shoulder joint'=>'shoulder','Elbow joint'=>'elbow','Hip joint'=>'hip','Knee joint'=>'knee',
 'Wrist joint'=>'radiocarpal','Ankle joint'=>'ankle','Temporomandibular joint'=>'temporomandibular',
 'Sacroiliac joint'=>'sacroiliac','Acromioclavicular joint'=>'acromioclavicular',
 'Achilles tendon'=>'achilles','Anterior cruciate ligament'=>'acl','Posterior cruciate ligament'=>'pcl',
 'Patellar ligament'=>'patellar-ligament',
];
if ($exerciseAtlas) {
    $base = explode('#', $exerciseAtlas, 2)[0];
    foreach (MuscleLinks::LABELS as $slug => $muscleName) {
        $exerciseLinks[$slug] = $base . (str_contains($base, '?') ? '&' : '?') . http_build_query([
            'muscle' => $slug,
            'sex' => $_['muscleSelection']['sex'],
            'view' => $_['muscleSelection']['view'],
        ]);
    }
}
$activeMuscle = array_search($_['query'], MuscleLinks::LABELS, true);
?>
<div id="app-content">
<details><summary><?php p($l->t('Available companion apps')); ?></summary><ul><?php foreach ($_['optionalApps'] as $app => $url): ?><li><a href="<?php p($url); ?>"><?php p($app); ?></a></li><?php endforeach; ?></ul></details>
 <h2><?php p($l->t('Anatomy Atlas')); ?></h2>
 <p><a href="<?php p($_['viewerUrl'].'#atlas=arm'); ?>" target="_blank" rel="noopener noreferrer"><?php p($l->t('BodyParts3D – right upper limb')); ?></a></p>
 <p><?php p($l->t('Selected structures for education only. Not clinically validated.')); ?></p>
 <p>BodyParts3D, © The Database Center for Life Science · <a href="https://creativecommons.org/licenses/by-sa/2.1/jp/" rel="noreferrer">CC BY-SA 2.1 JP</a>
 · <a href="<?php p($_['viewerUrl'].'#atlas=demo'); ?>" target="_blank" rel="noopener noreferrer"><?php p($l->t('3D anatomy demonstration')); ?></a></p>
 <?php if ($activeMuscle && isset($exerciseLinks[$activeMuscle])): ?>
 <p><a href="<?php p($exerciseLinks[$activeMuscle]); ?>"><?php p($l->t('Find exercises')); ?> · <?php p($l->t($_['query'])); ?></a></p>
 <?php endif; ?>
 <?php require __DIR__ . "/models.php"; ?>
 <p><?php p($l->t('Schematic body regions for educational use.')); ?></p>
 <img src="<?php p($_['diagram']); ?>" alt="<?php p($l->t('Schematic body regions')); ?>" width="320" height="540">
 <details><summary><?php p($l->t('Muscle illustrations')); ?></summary>
 <p><?php p($l->t('Educational illustrations, not clinically validated.')); ?></p>
 <?php foreach (['Male front','Male back','Female front','Female back'] as $index=>$label): ?>
 <figure><img src="<?php p($_['muscleDiagrams'][$index]); ?>" alt="<?php p($l->t($label)); ?>" width="240" height="360" loading="lazy"><figcaption><?php p($l->t($label)); ?></figcaption></figure>
 <?php endforeach; ?>
 <p><?php p($l->t('Illustrations derived from MuscleMap (MIT).')); ?></p>
 </details>
 <form method="get">
 <fieldset><legend><?php p($l->t('Muscle illustrations')); ?></legend>
 <?php foreach (['sex'=>['male'=>'Male','female'=>'Female'],'view'=>['front'=>'Front','back'=>'Back']] as $key=>$options): ?>
 <label for="anatomy-<?php p($key); ?>"><?php p($l->t($key==='sex'?'Body model':'Body view')); ?></label>
 <select id="anatomy-<?php p($key); ?>" name="<?php p($key); ?>">
 <?php foreach ($options as $value=>$label): ?><option value="<?php p($value); ?>" <?php if ($value===$_['muscleSelection'][$key]): ?>selected<?php endif; ?>><?php p($l->t($label)); ?></option><?php endforeach; ?>
 </select>
 <?php endforeach; ?>
 <?php $labels=\OCA\NextcloudAnatomyAtlas\Service\MuscleDiagram::filterOptions(); ?>
 <?php if (!empty($_['musclePaths'])): ?>
 <figure><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1536" width="240" height="360" aria-label="<?php p($l->t('Muscle illustrations')); ?>">
 <?php foreach ($_['musclePaths'] as $shape): $id=$shape['catalogueId']; $label=$labels[$id??'']??null; $selected=$label!==null && $_['query']===$label; ?>
 <?php if ($label!==null): ?><a href="<?php p('?'.http_build_query(['q'=>$label,'sex'=>$_['muscleSelection']['sex'],'view'=>$_['muscleSelection']['view']])); ?>" aria-label="<?php p($l->t($label)); ?>" <?php if ($selected): ?>aria-current="true"<?php endif; ?>><?php endif; ?>
 <path d="<?php p($shape['d']); ?>" fill="<?php p($selected?'#e8b44d':$shape['fill']); ?>" stroke="<?php p($selected?'#222':'#555'); ?>" stroke-width="<?php p($selected?'5':'1'); ?>"/>
 <?php if ($label!==null): ?></a><?php endif; ?>
 <?php endforeach; ?></svg></figure>
 <?php else: ?>
 <figure><img src="<?php p($_['muscleDiagrams'][($_['muscleSelection']['sex']==='female'?2:0)+($_['muscleSelection']['view']==='back'?1:0)]); ?>" alt="<?php p($l->t('Muscle illustrations')); ?>" width="240" height="360"></figure>
 <?php endif; ?>
 <nav aria-label="<?php p($l->t('Muscle illustrations')); ?>">
 <?php foreach ($labels as $id=>$label): ?>
 <a href="<?php p('?'.http_build_query(['q'=>$label,'sex'=>$_['muscleSelection']['sex'],'view'=>$_['muscleSelection']['view']])); ?>" <?php if ($_['query']===$label): ?>aria-current="true"<?php endif; ?>><?php p($l->t($label)); ?></a>
 <?php endforeach; ?>
 <a href="<?php p('?'.http_build_query(['sex'=>$_['muscleSelection']['sex'],'view'=>$_['muscleSelection']['view']])); ?>"><?php p($l->t('All groups')); ?></a>
 </nav>
<?php
$linkedId = array_search($_['query'], $labels, true);
$region = match ($linkedId) {
 'biceps-brachii', 'triceps-brachii' => 'arm',
 'latissimus-dorsi', 'trapezius' => 'torso',
 default => null,
};
$peer = $_['optionalApps']['nextcloud_exercise_atlas'] ?? '';
$physio = $_['optionalApps']['nextcloud_physiotherapy'] ?? '';
if ($region !== null && ($peer || $physio)):
?>
<p>
 <?php if ($peer):
  $baseUrl = explode('#', $peer, 2)[0];
  $params = ['muscle' => $linkedId, 'sex' => $_['muscleSelection']['sex'], 'view' => $_['muscleSelection']['view']];
 ?>
 <a href="<?php p($baseUrl.(str_contains($baseUrl, '?') ? '&' : '?').http_build_query($params)); ?>"><?php p($l->t('Find exercises for this muscle')); ?></a>
 <?php endif; ?>
 <?php if ($physio): ?>
 <a href="<?php p(explode('#', $physio, 2)[0].'#physio-area-'.$region); ?>"><?php p($region === 'arm' ? $l->t('Physiotherapy: upper limb region') : $l->t('Physiotherapy: torso region')); ?></a>
 <?php endif; ?>
</p>
<?php endif; ?>
 </fieldset>
 <label for="anatomy-query"><?php p($l->t('Search anatomy')); ?></label>
 <input id="anatomy-query" type="search" name="q" maxlength="160" value="<?php p($_['query']); ?>">
 <label for="anatomy-group"><?php p($l->t('Anatomical group')); ?></label>
 <select id="anatomy-group" name="group">
 <option value=""><?php p($l->t('All groups')); ?></option>
 <?php foreach ($_['groupNames'] as $name): ?>
 <option value="<?php p($name); ?>" <?php if ($name === $_['group']): ?>selected<?php endif; ?>><?php p($l->t($name)); ?></option>
 <?php endforeach; ?>
 </select>
 <button type="submit"><?php p($l->t('Search')); ?></button>
 </form>
 <p><?php p($l->t('Matching structures')); ?>: <?php p((string)array_sum(array_map('count',$_['groups']))); ?></p>
 <?php if (!$_['groups']): ?><p><?php p($l->t('No matching structures.')); ?></p><?php endif; ?>
 <details data-nextcloud_anatomy_atlas-audit>
 <summary>Kontrola materiałów z Nextcloud</summary>
 <p>Kontrola obejmuje widoczne pozycje z identyfikatorem materiałów i odnosi się do uprawnień bieżącego konta.</p>
 <button type="button">Sprawdź widoczne pozycje</button>
 <label><input type="checkbox" checked> Ukryj pozycje z dostępnymi materiałami bez błędów</label>
 <output aria-live="polite"></output>
 <ol></ol>
</details>
 <?php if ($exerciseAtlas): ?>
 <fieldset id="exercise-selection" hidden>
 <legend>Dobierz ćwiczenia według anatomii</legend>
 <p>Zaznacz pozycje w katalogu poniżej. Jeśli wybierzesz obie grupy, ćwiczenie musi spełniać warunki obu grup.</p>
 <label>Mięśnie <select name="matchMode"><option value="any">Dowolny</option><option value="all">Wszystkie</option></select></label>
 <label>Stawy, więzadła i ścięgna <select name="structureMode"><option value="all">Wszystkie</option><option value="any">Dowolna struktura</option></select></label>
 <p role="status"></p><ul></ul>
 <button type="button">Wyczyść wybór</button>
 <a data-base="<?php p($base); ?>" data-sex="<?php p($_['muscleSelection']['sex']); ?>" data-view="<?php p($_['muscleSelection']['view']); ?>" hidden>Znajdź ćwiczenia</a>
 </fieldset>
 <?php endif; ?>
 <?php foreach ($_['groups'] as $group => $entries): ?>
 <h3><?php p($l->t($group)); ?></h3>
 <dl>
 <?php foreach ($entries as $name => $latin): ?>
 <dt><?php p($l->t($name)); ?></dt><dd><span lang="la"><?php p($latin); ?></span> · <a href="<?php p('https://pl.wikipedia.org/wiki/Specjalna:Szukaj?search='.rawurlencode(\OCA\NextcloudAnatomyAtlas\Service\AnatomyCatalogue::polishLabels()[$name]??$name)); ?>" rel="noreferrer noopener"><?php p($l->t('Wikipedia')); ?></a>
 <?php $slug = array_search($name, MuscleLinks::LABELS, true); ?>
<?php if (!empty($slug)): ?>
<div class="atlas-media">
 <button type="button" data-nextcloud_anatomy_atlas-media value="<?php p($slug); ?>">Materiały z Nextcloud</button>
 <button type="button" data-anatomy-audit>Sprawdź zestaw materiałów</button>
 <output data-media-summary aria-live="polite"></output>
 <span role="status"></span><ul></ul>
</div>
<?php endif; ?>
 <?php if ($exerciseAtlas && isset($structureFilters[$name])): ?>
 <?php foreach (['left'=>'lewa strona','right'=>'prawa strona'] as $side=>$sideLabel): ?>
 <label hidden><input type="checkbox" data-exercise-key="extraStructures" value="<?php p($structureFilters[$name].'-'.$side); ?>"> Dodaj do wyboru · <span><?php p($l->t($name).' · '.$sideLabel); ?></span></label>
 · <a href="<?php p($base.(str_contains($base,'?')?'&':'?').http_build_query(['structure'=>$structureFilters[$name].'-'.$side])); ?>">Ćwiczenia – <?php p($sideLabel); ?></a>
 <?php endforeach; endif; ?>
 <?php if ($slug && isset($exerciseLinks[$slug])): ?>
 <label hidden><input type="checkbox" data-exercise-key="selectedMuscles" value="<?php p($slug); ?>"> Dodaj do wyboru · <span><?php p($l->t($name)); ?></span></label>
 · <a href="<?php p($exerciseLinks[$slug]); ?>"><?php p($l->t('Find exercises')); ?></a>
 <?php endif; ?>
 <?php if (!empty($_['optionalApps']['nextcloud_physiotherapy']) && isset(MuscleLinks::LABELS[$slug])): ?>
<a href="<?php p(explode('#', $_['optionalApps']['nextcloud_physiotherapy'], 2)[0].'#plan-muscle-'.$slug); ?>"><?php p($l->t('Choose exercises for plan')); ?></a>
<?php endif; ?>
 <?php if ($slug && in_array($slug, MuscleLinks::MODELS, true)): ?>
 · <a href="<?php p('?'.http_build_query(['q'=>$name, 'sex'=>$_['muscleSelection']['sex'], 'view'=>$_['muscleSelection']['view']]).'#bp-view'); ?>">3D</a>
 <?php endif; ?></dd>
 <?php endforeach; ?>
 </dl>
 <?php endforeach; ?>
</div>
