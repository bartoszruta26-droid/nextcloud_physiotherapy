<?php declare(strict_types=1);
script('nextcloud_exercise_atlas', 'atlas-media');
script('nextcloud_exercise_atlas', 'pin-catalogue');
script('nextcloud_exercise_atlas', 'pin-review');
script('nextcloud_exercise_atlas', 'media-audit');
use OCA\NextcloudExerciseAtlas\Service\MuscleLinks;
$extra=$_['extraStructures']??[];
$structureMode=$_['structureMode']??'all';
$gap=$_['gap']??'';
$structure=$_['structure']??'';
$structures=\OCA\NextcloudExerciseAtlas\Service\ExerciseData::STRUCTURES;
$chosen=$_['selectedMuscles']??(empty($_['muscle'])?[]:[$_['muscle']]);
$mode=$_['matchMode']??'any';
$toggle=static fn(string $id)=>['selectedMuscles'=>in_array($id,$chosen,true)?array_values(array_diff($chosen,[$id])):array_merge($chosen,[$id]),'matchMode'=>$mode];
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
<?php $activeTargets=array_unique(array_filter([$structure,...$extra])); ?>
<?php if ($chosen || $activeTargets): ?>
<section aria-label="Aktywne filtry anatomiczne">
<h3>Aktywne filtry anatomiczne</h3>
<?php if ($chosen): ?>
<p>Mięśnie · <?php p($mode==='all'?'wszystkie':'dowolny'); ?></p>
<ul>
<?php foreach ($chosen as $targetId): ?>
<li><?php $targetUrl=$anatomyLink($targetId); ?>
<?php if ($targetUrl): ?><a href="<?php p($targetUrl); ?>"><?php p($l->t(MuscleLinks::LABELS[$targetId])); ?></a>
<?php else: ?><?php p(str_replace('-', ' ', $targetId)); ?><?php endif; ?></li>
<?php endforeach; ?>
</ul>
<?php endif; ?>
<?php if ($activeTargets): ?>
<p>Struktury · <?php p($structureMode==='any'?'dowolna':'wszystkie'); ?></p>
<ul><?php foreach ($activeTargets as $targetId): ?>
<li><?php p($structures[$targetId][0]??$targetId); ?></li>
<?php endforeach; ?></ul>
<?php endif; ?>
</section>
<?php endif; ?>
<?php $boards=\OCA\NextcloudExerciseAtlas\Service\PinBoards::GROUPS; ?>
<details>
<summary>Ustawienia atlasu – aktualizacja z Pinterest</summary>
<p><a href="https://www.pinterest.com/bp_tyt_dr/" target="_blank" rel="noopener noreferrer">Profil źródłowy</a>
<?php foreach($boards as $slug=>$groups): ?>
<a target="_blank" rel="noopener noreferrer" href="<?php p(\OCA\NextcloudExerciseAtlas\Service\PinBoards::BASE.$slug.'/'); ?>"><?php p($groups[0]); ?></a>
<?php endforeach; ?></p>
<p>Kanał RSS może zawierać tylko ostatnie piny. Zweryfikuj ruch i wpisz własny opis. Wyszukasz zapisane ćwiczenia po nazwie grupy lub podgrupy.</p>
<form id="pin-review" method="post" data-groups="<?php p(json_encode($boards)); ?>">
<fieldset>
<label>Grupa <select name="board"><?php foreach($boards as $slug=>$groups): ?><option value="<?php p($slug); ?>"><?php p($groups[0]); ?></option><?php endforeach; ?></select></label>
<button name="refresh" type="button">Pobierz aktualizację</button>
<label><span>Archiwum JSON (lokalny podgląd)</span> <input type="file" name="archive" accept=".json,application/json"></label>
<p>Nazwy na podstawie miniatur są robocze. Otwórz pin przed zatwierdzeniem.</p>
<label>Katalog i nowe piny <select name="recent"></select></label>
<a data-preview target="_blank" rel="noopener noreferrer">Sprawdź pin</a>
<label>Adres pinu <input type="url" required name="pin"></label>
<label>Nazwa ćwiczenia <input required maxlength="160" name="title"></label>
<label>Podgrupa <select required name="section"></select></label>
<label>Kategoria <select name="category"><?php foreach(\OCA\NextcloudExerciseAtlas\Service\ExerciseData::CATEGORIES as $cat): ?><option value="<?php p($cat); ?>"><?php p($l->t($cat)); ?></option><?php endforeach; ?></select></label>
<label>Poziom <select name="difficulty" required><option value="">Wybierz</option><option value="beginner">Podstawowy</option><option value="intermediate">Średni</option><option value="advanced">Zaawansowany</option></select></label>
<label>Instrukcja <textarea name="instructions" required maxlength="16000"></textarea></label>
<button type="submit">Zatwierdź i dodaj ćwiczenie</button>
</fieldset><output role="status"></output>
</form>
</details>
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
<?php $diagramParams=['extraStructures'=>$extra,'structureMode'=>$structureMode,'gap'=>$gap,'structure'=>$structure,'q'=>$_['query'],'category'=>$_['category'],'difficulty'=>$_['difficulty'],'equipment'=>$_['equipment'],'ordering'=>$_['ordering'],'limit'=>$_['page']['limit'],'sex'=>$_['diagram']['sex'],'view'=>$_['diagram']['view']]; ?>
<?php if (!empty($_['diagram']['paths'])): ?>
<figure><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1536" width="240" height="360" aria-label="<?php p($l->t('Educational muscle diagram')); ?>">
<?php foreach ($_['diagram']['paths'] as $shape): $id=$shape['catalogueId']; $selected=$id!==null && in_array($id,$chosen,true); ?>
<?php if ($id!==null): ?><a href="<?php p('?'.http_build_query($diagramParams+$toggle($id))); ?>" aria-label="<?php p($l->t($_['mappedMuscles'][$id]).' ('.($_['muscleCounts'][$id]??0).')'); ?>" <?php if ($selected): ?>aria-current="true"<?php endif; ?>><?php endif; ?>
<path d="<?php p($shape['d']); ?>" fill="<?php p($selected?'#e8b44d':$shape['fill']); ?>" stroke="<?php p($selected?'#222':'#555'); ?>" stroke-width="<?php p($selected?'5':'1'); ?>"/>
<?php if ($id!==null): ?></a><?php endif; ?>
<?php endforeach; ?>
</svg></figure>
<?php else: ?>
<figure><img src="<?php p($_['diagram']['url']); ?>" alt="<?php p($l->t('Educational muscle diagram')); ?>" width="240" height="360"></figure>
<?php endif; ?>
<nav aria-label="<?php p($l->t('Muscle')); ?>">

<?php foreach ($_['mappedMuscles'] as $id=>$label): ?>
<a href="<?php p('?'.http_build_query($diagramParams+$toggle($id))); ?>" <?php if (in_array($id,$chosen,true)): ?>aria-current="true"<?php endif; ?>><?php p($l->t($label).' ('.($_['muscleCounts'][$id]??0).')'); ?></a>
<?php endforeach; ?>
<a href="<?php p('?'.http_build_query($diagramParams+['muscle'=>''])); ?>"><?php p($l->t('All muscles')); ?></a>
</nav>
<?php
$linkedId = $_['muscle'] ?? '';
$region = match ($linkedId) {
 'biceps-brachii', 'triceps-brachii' => 'arm',
 'latissimus-dorsi', 'trapezius' => 'torso',
 default => null,
};
$peer = $_['optionalApps']['nextcloud_anatomy_atlas'] ?? '';
$physio = $_['optionalApps']['nextcloud_physiotherapy'] ?? '';
if ($region !== null && ($peer || $physio)):
?>
<p>
 <?php if ($peer):
  $baseUrl = explode('#', $peer, 2)[0];
  $params = ['q' => $_['mappedMuscles'][$linkedId], 'sex' => $_['diagram']['sex'], 'view' => $_['diagram']['view']];
 ?>
 <a href="<?php p($baseUrl.(str_contains($baseUrl, '?') ? '&' : '?').http_build_query($params)); ?>"><?php p($l->t('View this muscle in Anatomy Atlas')); ?></a>
 <?php endif; ?>
 <?php if ($physio): ?>
 <a href="<?php p(explode('#', $physio, 2)[0].'#physio-area-'.$region); ?>"><?php p($region === 'arm' ? $l->t('Physiotherapy: upper limb region') : $l->t('Physiotherapy: torso region')); ?></a>
 <?php endif; ?>
</p>
<?php endif; ?>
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
<details<?php if ($chosen): ?> open<?php endif; ?>>
<summary>Mięśnie główne i pomocnicze (<?php p((string)count($chosen)); ?>)</summary>
<label>Dopasowanie
<select name="matchMode">
<option value="any">Dowolny zaznaczony mięsień</option>
<option value="all"<?php if ($mode==='all'): ?> selected<?php endif; ?>>Wszystkie zaznaczone mięśnie</option>
</select></label>
<p><a href="<?php p('?'.http_build_query($diagramParams)); ?>">Wyczyść wybór mięśni</a></p>
<div style="max-height:18rem;overflow:auto">
<?php foreach (array_unique(array_merge(array_keys(MuscleLinks::LABELS),$_['muscles']??[],$chosen)) as $muscle): ?>
<div><label><input type="checkbox" name="selectedMuscles[]" value="<?php p($muscle); ?>"<?php if (in_array($muscle,$chosen,true)): ?> checked<?php endif; ?>>
<?php p((MuscleLinks::POLISH[$muscle]??str_replace('-',' ',$muscle)).' ('.($_['muscleCounts'][$muscle]??0).')'); ?></label></div>
<?php endforeach; ?>
</div>
</details>

<label>Staw, więzadło, ścięgno lub troczek
<select name="structure">
<option value="">Wszystkie struktury</option>
<?php foreach ($structures as $key=>[$caption,$models]): ?>
<option value="<?php p($key); ?>"<?php if ($structure===$key): ?> selected<?php endif; ?>><?php p($caption); ?></option>
<?php endforeach; ?>
</select></label>
<details<?php if ($extra): ?> open<?php endif; ?>><summary>Dodatkowe struktury anatomiczne</summary>
<label>Łącz z powyższą strukturą
<select name="structureMode"><option value="all">Wszystkie wybrane</option>
<option value="any"<?php if ($structureMode==='any'): ?> selected<?php endif; ?>>Dowolna wybrana</option></select></label>
<?php foreach ($structures as $key=>[$caption]): ?>
<div><label><input type="checkbox" name="extraStructures[]" value="<?php p($key); ?>"<?php if (in_array($key,$extra,true)): ?> checked<?php endif; ?>> <?php p($caption); ?></label></div>
<?php endforeach; ?>
</details>
<label>Braki powiązań
<select name="gap"><option value="">Bez ograniczeń</option>
<option value="structure"<?php if ($gap==='structure'): ?> selected<?php endif; ?>>Bez rozpoznanej struktury</option>
<option value="primary"<?php if ($gap==='primary'): ?> selected<?php endif; ?>>Bez mięśnia głównego</option>
</select></label>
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
<?php if (isset($_['coverage'])): $coverage=$_['coverage']; ?>
<details><summary>Powiązania anatomiczne we wszystkich wynikach (<?php p((string)$coverage['total']); ?>)</summary>
<p>Bez rozpoznanej struktury — <?php p((string)$coverage['unlinked']); ?>.
Bez mięśnia głównego — <?php p((string)$coverage['noPrimary']); ?>. Jedno ćwiczenie może wystąpić w kilku wierszach.</p>
<table><caption>Struktury katalogowe</caption><thead><tr><th>Struktura</th><th>Ćwiczenia</th></tr></thead><tbody>
<?php foreach ($coverage['counts'] as $sid=>$amount): ?>
<tr><th scope="row"><?php p($structures[$sid][0]); ?>
<?php if ($atlas && $structures[$sid][1]!==''): ?>
<a href="<?php p(explode('#',$atlas,2)[0].'#structures='.$structures[$sid][1]); ?>">Pokaż w 3D</a>
<?php endif; ?></th><td><?php p((string)$amount); ?></td></tr>
<?php endforeach; ?>
</tbody></table>
<table><caption>Mięśnie w wynikach i słowniku</caption>
<thead><tr><th>Mięsień</th><th>Główny</th><th>Pomocniczy</th></tr></thead><tbody>
<?php foreach (array_keys(MuscleLinks::LABELS+$coverage['primary']+$coverage['secondary']) as $mid): ?>
<tr><th scope="row"><?php p(MuscleLinks::POLISH[$mid]??str_replace('-',' ',$mid)); ?></th>
<td><?php p((string)($coverage['primary'][$mid]??0)); ?></td>
<td><?php p((string)($coverage['secondary'][$mid]??0)); ?></td></tr>
<?php endforeach; ?>
</tbody></table>
</details>
<?php endif; ?>
<?php if ($atlas && isset($structures[$structure])): ?><p><a href="<?php p(explode("#",$atlas,2)[0]."#structures=".$structures[$structure][1]); ?>">Pokaż w 3D – <?php p($structures[$structure][0]); ?></a></p><?php endif; ?>
<?php if ($atlas && count($chosen)>1): ?>
<p><a href="<?php p(explode('#',$atlas,2)[0].'#muscles='.implode(',',$chosen)); ?>">Pokaż zaznaczone mięśnie razem w atlasie 3D</a></p>
<?php endif; ?>
<?php if (!empty($_['optionalApps']['nextcloud_physiotherapy']) && isset(MuscleLinks::LABELS[$_['muscle']])): ?>
<a href="<?php p(explode('#', $_['optionalApps']['nextcloud_physiotherapy'], 2)[0].'#plan-muscle-'.$_['muscle']); ?>"><?php p($l->t('Choose exercises for plan')); ?></a>
<?php endif; ?>
 <?php if ($url = $anatomyLink($_['muscle'] ?? '')): ?>
<p><a href="<?php p($url); ?>"><?php p($l->t('Open in Anatomy Atlas')); ?></a></p>
<?php endif; ?>
<p><?php p($l->t('Exercises available')); ?>: <?php p((string)($_['page']['total'] ?? count($_['exercises']))); ?></p>
<?php if (!$_['exercises']): ?><p><?php p(($_['query'] ?? '') !== '' || ($_['category'] ?? '') !== '' || $structure!=='' || $extra || $gap!=='' || !empty($chosen) || ($_['difficulty'] ?? '') !== '' || ($_['equipment'] ?? '') !== '' ? $l->t('No matching exercises.') : $l->t('No exercises available.')); ?></p><?php endif; ?>
<details data-nextcloud_exercise_atlas-audit>
 <summary>Kontrola materiałów z Nextcloud</summary>
 <p>Kontrola obejmuje widoczne pozycje z identyfikatorem materiałów i odnosi się do uprawnień bieżącego konta.</p>
 <button type="button">Sprawdź widoczne pozycje</button>
 <label><input type="checkbox" checked> Ukryj pozycje z dostępnymi materiałami bez błędów</label>
 <output aria-live="polite"></output>
 <ol></ol>
</details>
<?php foreach ($_['exercises'] as $exercise): ?>
<article><p><?php p(!empty($exercise['editable']) ? $l->t('Own exercise') : $l->t('Shared exercise (read only)')); ?></p><h3><?php p($exercise['title'] ?? ''); ?></h3>
<?php if (!empty($exercise['id'])): ?>
<div class="atlas-media">
 <button type="button" data-nextcloud_exercise_atlas-media value="<?php p($exercise['id']); ?>">Materiały z Nextcloud</button>
 <button type="button" data-exercise-audit>Sprawdź zestaw materiałów</button>
 <output data-media-summary aria-live="polite"></output>
 <span role="status"></span><ul></ul>
</div>
<?php endif; ?>
<?php if (!empty($exercise['editable']) && !empty($_['optionalApps']['nextcloud_physiotherapy']) && preg_match('/^[a-f0-9]{32}$/D', $exercise['id'] ?? '')): ?>
<a data-atlas-plan href="<?php p(explode('#', $_['optionalApps']['nextcloud_physiotherapy'], 2)[0].'#atlas-plan-'.substr(hash('sha256','nextcloud_exercise_atlas:'.$exercise['id']),0,32)); ?>">Dodaj do konspektu</a>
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
<?php foreach ($exercise['structures']??[] as $key): ?>
<?php if (isset($structures[$key])): [$caption,$models]=$structures[$key]; ?>
<dt>Struktura anatomiczna</dt><dd><?php p($caption); ?>
<?php if ($atlas): ?><a href="<?php p(explode('#',$atlas,2)[0].'#structures='.$models); ?>">Pokaż w 3D</a><?php endif; ?>
</dd>
<?php endif; endforeach; ?>
</dl></article>
<?php endforeach; ?>
<?php $page=$_['page']; $params=['extraStructures'=>$extra,'structureMode'=>$structureMode,'gap'=>$gap,'structure'=>$structure,'q'=>$_['query'],'category'=>$_['category'],'selectedMuscles'=>$chosen,'matchMode'=>$mode,'difficulty'=>$_['difficulty'],'equipment'=>$_['equipment'],'ordering'=>$_['ordering'],'limit'=>$page['limit'],'sex'=>$_['diagram']['sex'],'view'=>$_['diagram']['view']]; ?>
<?php if ($page['previous']!==null || $page['next']!==null): ?>
<nav aria-label="<?php p($l->t('Catalogue pages')); ?>">
<?php if ($page['previous']!==null): ?><a rel="prev" href="<?php p('?'.http_build_query($params+['offset'=>$page['previous']])); ?>"><?php p($l->t('Previous page')); ?></a><?php endif; ?>
<span><?php p((string)($page['offset']+1)); ?>–<?php p((string)min($page['total'],$page['offset']+$page['limit'])); ?> / <?php p((string)$page['total']); ?></span>
<?php if ($page['next']!==null): ?><a rel="next" href="<?php p('?'.http_build_query($params+['offset'=>$page['next']])); ?>"><?php p($l->t('Next page')); ?></a><?php endif; ?>
</nav>
<?php endif; ?>
</div>
