<?php script('nextcloud_patients','lab-import');script('nextcloud_patients','lab-history');script('nextcloud_patients','visit-calendar');script('nextcloud_patients','chart-files');script('nextcloud_patients','motion-review');script('nextcloud_patients','consultations');script('nextcloud_patients','care-links');script('nextcloud_patients','body-map');script('nextcloud_patients','pain-surface');script('nextcloud_patients','pain-map');script('nextcloud_patients','measurement-sides');script('nextcloud_patients','neurology');script('nextcloud_patients','patients');style('nextcloud_patients','patients'); ?>
<main id="patient-app" data-role="<?php p($_['role']); ?>" data-api="<?php p($_['api']); ?>">
<h1>Kartoteka pacjentów</h1>
<details id="consult-inbox"><summary>Konsultacje udostępnione mi</summary>
<button type="button">Pobierz konsultacje</button><div data-list></div><div data-content></div></details><p>Prototyp — używaj wyłącznie danych testowych do czasu walidacji.</p>
<?php if ($_["role"]==="read"): ?><p>Tryb tylko do odczytu. Nie możesz zmieniać kartotek ani dopisywać dokumentacji.</p><?php elseif ($_["role"]==="append"): ?><p>Możesz dopisywać dokumentację bez zmiany danych pacjenta.</p><?php endif; ?>
<p id="patient-status" role="status"></p>
<form id="patient-form" <?php if ($_["role"]!=="manage") p("hidden"); ?> autocomplete="off" aria-describedby="patient-form-required">
 <p id="patient-form-required">Pola wymagane: imię i nazwisko.</p>
 <input type="hidden" name="id"><input type="hidden" name="revision">
 <label>Imię <input name="givenName" required maxlength="100"></label>
 <label>Nazwisko <input name="familyName" required maxlength="100"></label>
 <fieldset>
  <legend>Dane dodatkowe (opcjonalne)</legend>
  <label>Data urodzenia <input name="birthDate" type="date"></label>
  <label>Telefon <input name="phone" type="tel" maxlength="40"></label>
  <label>E-mail <input name="email" type="email" maxlength="254"></label>
 </fieldset>
 <fieldset>
  <legend>Preferencje (opcjonalne)</legend>
  <label>Preferowane imię <input name="preferredName" maxlength="100"></label>
  <label>Preferowany język <input name="preferredLanguage" maxlength="60"></label>
  <label>Preferowana forma kontaktu
   <select name="preferredContact" aria-describedby="patient-contact-note">
    <option value="">Nie podano</option>
    <option value="phone">Telefon</option>
    <option value="email">E-mail</option>
    <option value="in_person">Osobiście</option>
   </select>
  </label>
  <p id="patient-contact-note">Wybór formy kontaktu nie oznacza zgody na kontakt.</p>
 </fieldset>
 <button type="submit" class="primary">Zapisz</button><button type="reset">Nowy rekord</button>
</form>
<label>Szukaj na tej stronie <input id="patient-search" aria-controls="patient-list" type="search"></label>
<label><input id="patient-search-fold" aria-controls="patient-list" type="checkbox"> Uwzględnij pisownię bez znaków diakrytycznych</label>
<label>Stan rekordu <select id="patient-state" aria-controls="patient-list"><option value="all">Wszystkie</option><option value="active">Aktywne</option><option value="archived">Archiwalne</option></select></label>
<nav aria-label="Strony kartoteki pacjentów">
 <button id="patient-prev" type="button" aria-controls="patient-list" disabled>Poprzednia</button>
 <button id="patient-next" type="button" aria-controls="patient-list" disabled>Następna</button>
</nav>
<div id="patient-list"></div>
<section id="medical-panel" aria-labelledby="medical-section-label" hidden>
<h2><span id="medical-section-label">Dokumentacja medyczna</span> — <span id="medical-title"></span></h2>
<p>Prototyp wpisów chronologicznych. Nie używać rzeczywistych danych przed audytem i walidacją.</p>
<?php if ($_['role']==='manage'): ?>
<details id="consult-history"><summary>Dostęp konsultacyjny i historia odczytów</summary>
<button type="button">Odśwież uprawnienia</button><div data-list></div></details>
<?php endif; ?>
<button id="medical-close" type="button">Zamknij</button><p id="medical-status" role="status"></p>
<details id="visit-calendar" hidden>
<summary>Zarezerwuj termin w Nextcloud Calendar</summary>
<p>W wybranym kalendarzu powstanie prywatne wydarzenie „Rezerwacja” bez danych pacjenta i bez powiązania z kartoteką. Osoby ze współdzielonym dostępem mogą widzieć termin. Zmiany i odwołania wykonaj w Kalendarzu.</p>
<form>
<fieldset>
<button type="button">Pobierz kalendarze</button>
<label>Kalendarz <select required name="calendar"></select></label>
<label>Początek w strefie urządzenia <input type="datetime-local" required name="start"></label>
<label>Czas w minutach <input type="number" name="minutes" min="5" max="480" value="60" required></label>
<label><input type="checkbox" name="remind"> Przypomnij 15 minut wcześniej</label>
<button type="submit">Sprawdź termin i zarezerwuj</button>
</fieldset>
<p role="status"></p>
</form>
</details>
<details id="lab-history" hidden>
<summary>Laboratorium · historia i zmiany wyników</summary>
<p>Wykres i tabela obejmują wczytane wyniki o tej samej nazwie, kodzie i jednostce. Zakresy pochodzą z poszczególnych wpisów. Zmiana dotyczy poprzedniej daty i jest pomijana przy kilku wynikach z jednej z porównywanych dat.</p>
<button type="button">Pobierz od początku</button>
<button type="button" hidden>Wczytaj starsze wyniki</button>
<p role="status"></p>
<label>Badanie <select disabled></select></label>
<div></div>
</details>
<details id="lab-import" hidden>
<summary>Import wyników laboratoryjnych</summary>
<p>Wybierz plik TSV w UTF-8 z nagłówkiem i maksymalnie 100 wynikami (64 KiB). Rozdziel kolumny tabulatorem. Data ma format RRRR-MM-DD. Granice zakresu można zostawić puste, zachowując obie kolumny.</p>
<p>Sprawdź kod LOINC i jednostkę UCUM. Kontrola formatu nie sprawdza słowników. Jeśli data, kod, nazwa, jednostka, wynik i obie granice są identyczne z zapisanym badaniem, serwer odrzuci całą partię. Numeracja wierszy obejmuje nagłówek.</p>
<button type="button" data-template>Pobierz nagłówek TSV</button>
<label>Wyniki <input type="file" accept=".tsv,text/tab-separated-values"></label>
<p role="status"></p><div></div>
<label><input type="checkbox" disabled> Potwierdzam zgodność wyników z dokumentem i wybór właściwego pacjenta</label>
<button type="button" data-save disabled>Zapisz wyniki w kartotece</button>
<button type="button" data-clear>Wyczyść podgląd</button>
</details>
<details id="motion-review"><summary>Analiza postawy i ruchu na dwóch obrazach</summary>
<p>Zdjęcia i filmy pozostają w przeglądarce. Możesz dodać sprawdzony raport tekstowy do szkicu wizyty lub wyniku badania. Dopiero zapis wpisu utrwala tekst w kartotece. Po zmianie pomiarów wcześniejszy tekst w szkicu pozostaje bez zmian. Wybierz zdjęcie lub zatrzymaj film i pobierz klatkę. Nowa klatka usuwa pomiar i kalibrację.</p>
<p>Wskaż końce wzorca w płaszczyźnie pomiaru i podaj jego długość. Następnie zaznacz A, B i C w tej samej kolejności na obu obrazach. B jest wierzchołkiem kąta. Nachylenie liczone od poziomu w prawo, dodatnie ku górze. Pomiar 2D bez walidacji klinicznej.</p>
</details>
<form id="medical-form" autocomplete="off" aria-describedby="medical-form-required">
<p id="medical-form-required">Pola wymagane: data zdarzenia i treść.</p>
<label>Rodzaj <select name="kind"><option value="visit">Wizyta</option><option value="assessment">Ocena</option><option value="treatment">Postępowanie</option><option value="history">Wywiad</option><option value="neurology">Badanie neurologiczne</option><option value="examination">Badanie przedmiotowe</option><option value="diagnosis">Rozpoznanie (wpis specjalisty)</option><option value="recommendation">Zalecenia</option><option value="result">Wynik badania</option><option value="measurement">Pomiar</option><option value="functional_scale">Skala funkcjonalna (wynik ręczny)</option><option value="correction">Sprostowanie</option></select></label>
<?php if (!empty($_['links'])): ?>
<details id="care-links" data-plans="<?php p($_['links']['plans'] ?? ''); ?>">
 <summary>Atlasy i konspekty fizjoterapii</summary>
 <label>Mięsień <select data-muscle><option value="">Bez filtra</option></select></label>
 <?php foreach (['anatomy'=>'Anatomia 3D','exercise'=>'Ćwiczenia','physio'=>'Edytor konspektu'] as $key=>$label): ?>
 <?php if (!empty($_['links'][$key])): ?>
 <a target="_blank" rel="noopener noreferrer" data-app="<?php p($key); ?>" href="<?php p($_['links'][$key]); ?>"><?php p($label); ?></a>
 <?php endif; endforeach; ?>
 <div data-recommendations hidden>
  <p>Wybierz własny konspekt. Sprawdź zgodność z bieżącą kartoteką. Kopia nie aktualizuje się po zmianie konspektu.</p>
  <button type="button" data-load>Wczytaj konspekty</button>
  <select data-plan aria-label="Konspekt do zaleceń" hidden></select>
  <pre data-preview></pre>
  <button type="button" data-insert disabled>Dopisz do ćwiczeń domowych</button>
  <div data-sources hidden aria-label="Konspekty powiązane ze szkicem"></div>
  <button type="button" data-detach hidden>Odłącz konspekty i zachowaj tekst</button>
  <output aria-live="polite"></output>
 </div>
</details>
<?php endif; ?>
<label>Data zdarzenia <input name="eventDate" type="date" required></label>
<label>ID sprostowanego wpisu (tylko sprostowanie) <input name="corrects" readonly></label>
<?php script("nextcloud_patients","scale-presets"); ?>
<div id="scale-presets" hidden data-presets="<?php p(json_encode(\OCA\NextcloudPatients\Service\MedicalEntryData::SCALE_PRESETS)); ?>"></div>
<fieldset><legend>Pola uzupełniające (opcjonalne)</legend><div id="medical-details"></div></fieldset><label>Treść <textarea name="body" required maxlength="8000" rows="6"></textarea></label>
<button type="submit" class="primary">Dodaj wpis</button><button type="button" id="medical-new">Nowy wpis</button></form>
<nav aria-label="Strony dokumentacji medycznej">
<button type="button" id="medical-prev" aria-controls="medical-list" disabled>Poprzednie</button><button type="button" id="medical-next" aria-controls="medical-list" disabled>Następne</button>
</nav>
<?php if (!empty($_['links']['mesh'])) { script("nextcloud_anatomy_atlas","models"); script("nextcloud_patients","nrs-preview"); } ?>
<span hidden id="patient-mesh" data-directory="<?php p($_['links']['directory'] ?? ''); ?>" data-url="<?php p($_['links']['mesh'] ?? ''); ?>"></span>
<label>Rodzaj wpisu na stronie <select id="medical-filter" aria-controls="medical-list"><option value="">Wszystkie</option><option value="visit">Wizyta</option><option value="assessment">Ocena</option><option value="treatment">Postępowanie</option><option value="history">Wywiad</option><option value="neurology">Badanie neurologiczne</option><option value="examination">Badanie przedmiotowe</option><option value="diagnosis">Rozpoznanie</option><option value="recommendation">Zalecenia</option><option value="result">Wynik badania</option><option value="measurement">Pomiar</option><option value="functional_scale">Skala funkcjonalna (wynik ręczny)</option><option value="correction">Sprostowanie</option></select></label><details id="patient-programs"><summary>Zmiany zaleceń według konspektu źródłowego</summary>
<p>Porównanie obejmuje całe zalecenie, również gdy połączono kilka konspektów.</p>
<button type="button" id="patient-programs-load">Pobierz historię zaleceń</button>
<div id="patient-programs-list" aria-live="polite"></div></details><div id="medical-list"></div>
<?php if (!empty($_['links']['therapySessions'])): ?>
<?php if (!empty($_['links']['programs'])): ?>
<details id="chart-programs" data-manage="<?php p($_['role']==='manage'?'yes':'no'); ?>" data-api="<?php p($_['links']['programs']); ?>" data-page="<?php p($_['links']['physio']); ?>" data-plans="<?php p($_['links']['plans']); ?>">
<summary>Programy pacjenta i historia zmian</summary>
<button type="button" data-refresh>Odśwież historię</button>
<button type="button" data-back disabled>Poprzednie</button>
<button type="button" data-forward disabled>Następne</button>
<div data-history></div>
<button type="button" data-fetch <?php if ($_['role']!=='manage') p('hidden'); ?>>Wybierz własny konspekt</button>
<div data-editor hidden>
<label>Konspekt źródłowy <select></select></label>
<label>Nazwa nowego programu <input maxlength="160"></label>
<p>Sprawdź ćwiczenia i dawkowanie. Opis i notatki zostaną pominięte. Program pozostanie prywatny. Historia wersji zostanie w kartotece także po usunięciu programu.</p>
<div data-preview></div>
<button type="button" data-start>Utwórz program w kartotece</button>
</div>
<output aria-live="polite"></output>
</details>
<?php endif; ?>
<details id="therapy-history" data-url="<?php p($_['links']['therapySessions']); ?>">
<summary>Historia rehabilitacji domowej</summary>
<fieldset>
<legend>Raport z powiązanych programów według daty zapisu sesji</legend>
<label>Dzień w wybranym okresie <input type="date" data-period-date min="2000-01-01" max="2099-12-31"></label>
<button type="button" data-week>Raport tygodniowy</button>
<button type="button" data-month>Raport miesięczny</button>
</fieldset>
<button type="button" data-load>Pobierz sesje</button>
<button type="button" data-prev disabled>Poprzednie</button>
<button type="button" data-next disabled>Następne</button>
<output aria-live="polite"></output><div data-results></div>
</details>
<?php script('nextcloud_patients','therapy-history'); endif; ?>
<details id="patient-body-history">
<summary>Porównanie map ciała z dwóch dni</summary>
<p>Mapa orientacyjna. Strona lewa i prawa odnoszą się do pacjenta. Pomiary NRS i VAS zachowują własne jednostki. Kilka wpisów z jednego dnia jest widocznych razem.</p>
<button type="button" data-map-load>Pobierz historię map</button>
<div data-map-output></div>
</details>
<details id="neuro-history"><summary>Porównanie badań neurologicznych</summary>
<p>Wyniki są grupowane według rodzaju badania, okolicy, metody, struktury i sposobu zapisu stron. Sprostowane wpisy pominięto.</p>
<button type="button">Pobierz historię badań neurologicznych</button>
<div data-neuro-results></div></details>
<details><summary>Historia pomiarów i skal funkcjonalnych</summary><p>Porównywane są wyłącznie pomiary o identycznej nazwie, metodzie, jednostce, obszarze i stronie oraz skale o identycznej nazwie, wersji, metodzie, zakresie i kontekście. Sprostowane pomiary są pomijane, bez automatycznego zastępowania ich treścią sprostowania. Wykres nie stanowi oceny klinicznej.</p><button id="medical-history-load" type="button">Pobierz historię</button><p id="medical-history-status" role="status"></p><label>Grupa <select id="medical-history-group" disabled></select></label><div id="medical-history-body"></div></details><details><summary>Historia operacji na kartotece</summary><p>Widok ograniczony do własnych operacji na tym rekordzie; nie jest kompletnym audytem systemu.</p><button id="medical-audit-load" type="button">Pobierz audyt</button><button id="medical-audit-prev" type="button" disabled>Poprzednia</button><button id="medical-audit-next" type="button" disabled>Następna</button><p id="medical-audit-status" role="status"></p><div id="medical-audit-list"></div></details></section>
</main>
