<?php
script('nextcloud_anatomy_atlas', 'gpu');
script('nextcloud_anatomy_atlas', 'systems');
script('nextcloud_anatomy_atlas', 'layers');
script('nextcloud_anatomy_atlas', 'models');
style('nextcloud_anatomy_atlas', 'models');
?>
<?php $parts = \OCA\NextcloudAnatomyAtlas\Service\MuscleLinks::MODELS;
$muscleNames = \OCA\NextcloudAnatomyAtlas\Service\MuscleLinks::LABELS;
$polish = \OCA\NextcloudAnatomyAtlas\Service\AnatomyCatalogue::polishLabels();
?>
<section data-physio="<?php p($_['optionalApps']['nextcloud_physiotherapy'] ?? ''); ?>" id="bp-view" data-muscle="<?php p($activeMuscle ?: ''); ?>" data-url="<?php p($_['modelUrl']); ?>">
 <h3>BodyParts3D · Atlas 3D</h3>
 <label>Wyszukaj model <input type="search" placeholder="Region, nazwa angielska, FMA lub FJ"></label>
 <select aria-label="Model anatomiczny">
 <?php foreach ($_['models'] as $id => $model): ?>
  <option data-polish="<?php p($polish[$muscleNames[$parts[$id] ?? ''] ?? ''] ?? ''); ?>" data-muscle="<?php p($parts[$id] ?? ''); ?>" data-exercises="<?php p($exerciseLinks[$parts[$id] ?? ''] ?? ''); ?>" value="<?php p($id); ?>"><?php p($model['label']); ?></option>
 <?php endforeach; ?>
 </select>
 <label>Układ anatomiczny <select data-system-filter><option value="">Wszystkie układy</option></select></label>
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
    <a data-mark-plan hidden>Dobierz ćwiczenia do zaznaczonych mięśni</a>
    <span data-mark-summary></span>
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
