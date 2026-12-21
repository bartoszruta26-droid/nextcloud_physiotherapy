<?php
script('nextcloud_anatomy_atlas', 'model-cache');
script('nextcloud_anatomy_atlas', 'gpu');
script('nextcloud_anatomy_atlas', 'systems');
script('nextcloud_anatomy_atlas', 'layers');
script('nextcloud_anatomy_atlas', 'models');
style('nextcloud_anatomy_atlas', 'models');
?>
<?php if (is_file(__DIR__.'/../js/z-view.js')): ?>
<?php script('nextcloud_anatomy_atlas', 'z-view'); ?>
<section id="z-view">
 <h3>Z-Anatomy 3D</h3>
 <p>Warstwy Z-Anatomy są niezależne od katalogu BodyParts3D. Tryb oszczędny zachowuje geometrię. Liczba trójkątów obejmuje wszystkie zaznaczone siatki.</p>
 <label>Układ anatomiczny
 <select>
  <option value="skeletal">Kości</option>
  <option value="muscular">Mięśnie</option>
  <option value="joints">Stawy</option>
  <option value="visceral">Narządy wewnętrzne</option>
  <option value="cardiovascular">Układ krążenia</option>
  <option value="lymphatic">Układ limfatyczny</option>
  <option value="nervous">Układ nerwowy</option>
 </select></label>
 <button type="button">Wczytaj model</button>
 <button type="button" data-clear>Zamknij model</button>
 <output aria-live="polite"></output>
 <canvas hidden aria-label="Model Z-Anatomy 3D"></canvas>
 <p>Z-Anatomy · <a href="https://www.z-anatomy.com/" rel="noreferrer">Źródło i autorzy</a></p>
</section>
<?php endif; ?>
<?php $parts = \OCA\NextcloudAnatomyAtlas\Service\MuscleLinks::MODELS;
$muscleNames = \OCA\NextcloudAnatomyAtlas\Service\MuscleLinks::LABELS;
$polish = \OCA\NextcloudAnatomyAtlas\Service\AnatomyCatalogue::polishLabels();
?>
<?php // Local copy for independent installation. Checked against ExerciseData::STRUCTURES.
$planModels = [
    'shoulder-left' => 'FJ3262,FJ3279',
    'shoulder-right' => 'FJ3368,FJ3384',
    'acromioclavicular-left' => 'FJ3237,FJ3279',
    'acromioclavicular-right' => 'FJ3362,FJ3384',
    'elbow-left' => 'FJ3262,FJ3277,FJ3286',
    'elbow-right' => 'FJ3368,FJ3349,FJ3391',
    'radiocarpal-left' => 'FJ3277,FJ3278,FJ3268,FJ3285',
    'radiocarpal-right' => 'FJ3349,FJ3383,FJ3374,FJ3390',
    'hip-left' => 'FJ3288,FJ3259',
    'hip-right' => 'FJ3152,FJ3365',
    'knee-left' => 'FJ3259,FJ3282,FJ3275',
    'knee-right' => 'FJ3365,FJ3387,FJ3381',
    'acl-left' => 'FJ3259,FJ3282',
    'acl-right' => 'FJ3365,FJ3387',
    'pcl-left' => 'FJ3259,FJ3282',
    'pcl-right' => 'FJ3365,FJ3387',
    'patellar-ligament-left' => 'FJ3275,FJ3282',
    'patellar-ligament-right' => 'FJ3381,FJ3387',
    'ankle-left' => 'FJ3282,FJ3260,FJ3280',
    'ankle-right' => 'FJ3387,FJ3366,FJ3385',
    'subtalar-left' => 'FJ3280,FJ3256',
    'subtalar-right' => 'FJ3385,FJ3360',
    'temporomandibular-left' => 'FJ6391,FJ6399',
    'temporomandibular-right' => 'FJ6478,FJ6399',
    'sacroiliac-left' => 'FJ3288,FJ6484',
    'sacroiliac-right' => 'FJ3152,FJ6484',
    'achilles-left' => 'FJ1405M',
    'achilles-right' => 'FJ1405',
    'long-plantar-left' => 'FJ1424M',
    'long-plantar-right' => 'FJ1424',
    'flexor-retinaculum-left' => 'FJ1471M',
    'flexor-retinaculum-right' => 'FJ1471',
    'inguinal-left' => 'FJ7211',
    'inguinal-right' => 'FJ7307',
    'stylomandibular-left' => 'FJ7248',
    'stylomandibular-right' => 'FJ7347',
    'stylohyoid-left' => 'FJ2763',
    'stylohyoid-right' => 'FJ2764',
];
?>
<details id="atlas-model-storage">
 <summary>Pamięć modeli 3D na urządzeniu</summary>
 <p>Opcjonalny zapis plików atlasu z sumą kontrolną. Limit 64 MiB obejmuje dane modeli. Pliki pozostają w tej przeglądarce po wylogowaniu i są wspólne dla kont tej witryny.</p>
 <label><input type="checkbox" autocomplete="off"> Korzystaj z pamięci modeli podczas tej wizyty</label>
 <button type="button" data-erase>Usuń zapisane modele</button>
 <output></output>
</details>
<section data-plan-models="<?php p(json_encode($planModels)); ?>" data-physio="<?php p($_['optionalApps']['nextcloud_physiotherapy'] ?? ''); ?>" id="bp-view" data-muscle="<?php p($activeMuscle ?: ''); ?>" data-url="<?php p($_['modelUrl']); ?>">
 <h3>BodyParts3D · Atlas 3D</h3>
 <p>Wpisz kod FMA, aby znaleźć powiązane modele, albo kod FJ, aby wybrać konkretny plik. Ten sam kod FMA może obejmować różne części struktury. Liczba trójkątów opisuje złożoność siatki, a nie dokładność anatomiczną.</p>
 <label>Wyszukaj model <input type="search" placeholder="Region, nazwa angielska, FMA lub FJ"></label>
 <select aria-label="Model anatomiczny">
 <?php foreach ($_['models'] as $id => $model): ?>
  <option data-digest="<?php p($model['sha256'] ?? ''); ?>" data-bytes="<?php p($model['size'] ?? 0); ?>" data-triangles="<?php p($model['triangles'] ?? 0); ?>" data-polish="<?php p($polish[$muscleNames[$parts[$id] ?? ''] ?? ''] ?? ''); ?>" data-muscle="<?php p($parts[$id] ?? ''); ?>" data-exercises="<?php p($exerciseLinks[$parts[$id] ?? ''] ?? ''); ?>" value="<?php p($id); ?>"><?php p($model['label']); ?></option>
 <?php endforeach; ?>
 </select>
 <label>Układ anatomiczny <select data-system-filter><option value="">Wszystkie układy</option></select></label>
 <button type="button" data-same-fma hidden>Pokaż modele z tym samym FMA</button>
 <div data-fma-compare hidden role="group" aria-label="Wybór modelu według liczby trójkątów"></div>
 <label>Weryfikacja klasyfikacji <select data-review>
  <option value="">Wszystkie źródła</option>
  <option value="other">Dawna kategoria „Pozostałe”</option>
  <option value="mesh">Identyczna geometria pod różnymi identyfikatorami FJ</option>
  <option value="repeat">Powtarzające się nazwy w „Pozostałych”</option>
 </select></label>
 <small>Wspólna nazwa nie oznacza identycznej geometrii. Porównaj identyfikatory FJ i modele w warstwach.</small>
 <button type="button" data-all hidden><?php p($l->t('All models')); ?></button>
 <a data-plan-muscle hidden>Dobierz ćwiczenie do konspektu</a>
 <button type="button" data-choose-structure hidden>Użyj struktury w pomiarze</button>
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
<details id="bp-layers">
 <summary>Warstwy 3D · odsłanianie struktur</summary>
 <p>Wczytaj przykład tułowia lub dodaj model wybrany powyżej. Dotknij struktury na obrazie albo wybierz ją z listy. Przeciągnięcie obraca widok.</p>
 <button type="button" data-trunk>Wczytaj tułów</button>
 <button type="button" data-skeleton>Wczytaj szkielet całego ciała</button>
 <button type="button" data-body>Doładuj całe ciało</button>
 <button type="button" data-system-add>Dodaj układ wybrany powyżej</button>
 <button type="button" data-stop disabled>Zatrzymaj ładowanie</button>
 <small>Całe ciało obejmuje wszystkie modele, także warianty nakładające się na siebie. Pobranie wymaga kilkuset MB. Ponowne kliknięcie uzupełni brakujące modele.</small>
 <button type="button" data-compare>Dodaj z wyników modele o tej samej nazwie lub geometrii</button>
 <button type="button" data-batch>Dodaj do 12 kolejnych wyników wyszukiwania</button>
 <span data-engine></span>
 <label><input type="checkbox" data-motion-lod data-worker="<?php p($_['lodWorker'] ?? ''); ?>" checked> Uprość modele podczas ruchu</label>
 <small>Podgląd może pomijać drobne elementy. Zatrzymaj ruch, aby zobaczyć pełny model.</small>
 <span data-lod-status></span>
 <button type="button" data-add>Dodaj wybrany model</button>
 <button type="button" data-empty>Wyczyść scenę</button>
 <output aria-live="polite"></output>
 <fieldset><legend>Układy w scenie</legend><div data-groups></div></fieldset>
 <canvas width="440" height="440" tabindex="0" aria-label="Warstwy 3D, strzałki obracają widok"></canvas>
 <label>Powiększenie <input type="range" min="50" max="350" value="100" data-scale></label>
 <button type="button" data-home>Wyzeruj obrót i skalę</button>
 <fieldset data-edit disabled>
  <legend>Wybrana struktura</legend>
  <select aria-label="Struktura w scenie"></select>
  <label>Przezroczystość <input type="range" min="0" max="100" value="0" data-alpha></label>
  <span data-percent></span>
  <label><input type="checkbox" data-through> Pomijaj półprzezroczyste struktury przy wyborze</label>
  <small>Przytrzymaj Shift podczas kliknięcia, aby jednorazowo pominąć półprzezroczyste warstwy.</small>
  <button type="button" data-hide>Ukryj</button>
  <button type="button" data-solo>Pokaż tylko tę strukturę</button>
  <button type="button" data-solo-system>Pokaż tylko ten układ</button>
  <button type="button" data-group-alpha>Zastosuj przezroczystość do układu</button>
  <a data-plan-muscle hidden>Dobierz ćwiczenie do konspektu</a>
 <button type="button" data-choose-structure hidden>Użyj struktury w pomiarze</button>
  <fieldset>
   <legend>Wybór wielu struktur</legend>
   <label><input type="checkbox" data-multi> Kliknięcie na modelu dodaje lub usuwa strukturę z wyboru</label>
   <button type="button" data-mark-system>Dodaj cały wczytany układ do wyboru</button>
   <button type="button" data-mark>Dodaj do wyboru</button>
   <span role="status" data-mark-count></span>
   <fieldset data-mark-actions disabled>
    <legend>Zaznaczone struktury</legend>
    <a data-mark-plan hidden>Dobierz ćwiczenia do zaznaczonych struktur</a>
    <span data-mark-summary></span>
    <?php if (!empty($_['optionalApps']['nextcloud_exercise_atlas'])): ?>
    <div data-mesh-search hidden>
     <label>Mięśnie <select data-mesh-muscles><option value="any">Dowolny</option><option value="all">Wszystkie</option></select></label>
     <label>Pozostałe struktury <select data-mesh-structures><option value="all">Wszystkie</option><option value="any">Dowolna</option></select></label>
     <p>Jeśli wybrano obie grupy, ćwiczenie musi spełniać warunki obu grup. Mięśnie są grupowane bez rozróżnienia strony.</p>
     <details data-mesh-audit hidden>
      <summary>Sprawdź pominięte modele i niepełne zestawy</summary>
      <p>Filtr stawu wymaga zaznaczenia całego zestawu modeli. Jedna kość może należeć do kilku zestawów.</p>
      <ul data-mesh-issues></ul>
     </details>
     <p role="status" data-mesh-status></p>
     <a data-mesh-link data-base="<?php p($_['optionalApps']['nextcloud_exercise_atlas']); ?>" hidden>Wyszukaj w atlasie ćwiczeń</a>
    </div>
    <?php endif; ?>
    <button type="button" data-mark-solo>Pokaż tylko zaznaczone</button>
    <button type="button" data-mark-hide>Ukryj zaznaczone</button>
    <button type="button" data-mark-show>Przywróć zaznaczone</button>
    <label>Przezroczystość zaznaczonych <input type="range" min="0" max="100" value="0" data-mark-alpha></label>
    <span data-mark-percent></span>
    <button type="button" data-unmark>Wyczyść wybór</button>
   </fieldset>
  </fieldset>
  <p data-about></p>
  <a data-pl target="_blank" rel="noopener noreferrer">Wikipedia PL</a> ·
  <a data-en target="_blank" rel="noopener noreferrer">Wikipedia EN</a>
 </fieldset>
 <button type="button" data-layer-undo disabled>Cofnij zmianę widoczności</button>
 <button type="button" data-restore>Pokaż wszystkie struktury</button>
 <small>Wybrane modele edukacyjne. Ukrywanie jest odwracalne. Układy są niepełne. BodyParts3D © DBCLS, CC BY-SA 2.1 JP.</small>
</details>
