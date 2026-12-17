<?php
script('nextcloud_anatomy_atlas', 'models');
style('nextcloud_anatomy_atlas', 'models');
?>
<?php $parts = \OCA\NextcloudAnatomyAtlas\Service\MuscleLinks::MODELS; ?>
<section id="bp-view" data-muscle="<?php p($activeMuscle ?: ''); ?>" data-url="<?php p($_['modelUrl']); ?>">
 <h3>BodyParts3D · Atlas 3D</h3>
 <label>Wyszukaj model <input type="search" placeholder="Region, nazwa angielska, FMA lub FJ"></label>
 <select aria-label="Model anatomiczny">
 <?php foreach ($_['models'] as $id => $model): ?>
  <option data-muscle="<?php p($parts[$id] ?? ''); ?>" data-exercises="<?php p($exerciseLinks[$parts[$id] ?? ''] ?? ''); ?>" value="<?php p($id); ?>"><?php p($model['label']); ?></option>
 <?php endforeach; ?>
 </select>
 <button type="button" data-all hidden><?php p($l->t('All models')); ?></button>
 <a data-exercises hidden><?php p($l->t('Find exercises')); ?></a>
 <button type="button" data-load>Otwórz model</button>
 <output aria-live="polite"></output>
 <canvas width="640" height="640" tabindex="0" hidden aria-label="Obracaj przeciągnięciem lub klawiszami strzałek"></canvas>
 <div hidden data-controls>
  <label>Powiększenie <input type="range" min="50" max="300" value="100"></label>
  <button type="button" data-reset>Przywróć widok</button>
  <a download>Pobierz plik źródłowy</a>
 </div>
 <small>Przeciągnij lub użyj strzałek. M po numerze FJ oznacza odbicie lustrzane. Plik GLB może zawierać kilka modeli.
 Materiał edukacyjny. BodyParts3D, © Database Center for Life Science (DBCLS).
 <a href="https://creativecommons.org/licenses/by-sa/2.1/jp/">CC BY-SA 2.1 JP</a> ·
 <a href="https://github.com/olivercase/body_parts_3d_api/tree/fd527e6f4daf732fd814314d9257df5877b844bc">Źródło OBJ</a>. GLB przekonwertowano z OBJ.</small>
</section>
