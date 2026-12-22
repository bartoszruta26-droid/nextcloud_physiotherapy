<?php
script('nextcloud_physiotherapy','catalogue-filter');
script('nextcloud_physiotherapy','atlas-bridge');
script('nextcloud_physiotherapy','catalogue');
style('nextcloud_physiotherapy','catalogue');
script('nextcloud_physiotherapy','exercise-import');
script('nextcloud_physiotherapy','import-ui');
script('nextcloud_physiotherapy','plan-player-core');
script('nextcloud_physiotherapy','plan-player');
script('nextcloud_physiotherapy','plan-text');
script('nextcloud_physiotherapy','public-plan-print');
script('nextcloud_physiotherapy','public-plan-review');
script('nextcloud_physiotherapy','plan-section-templates');
script('nextcloud_physiotherapy','plan-copy');
script('nextcloud_physiotherapy','program-calendar-dates');
script('nextcloud_physiotherapy','program-calendar-preview');
script('nextcloud_physiotherapy','program-training-time');
script('nextcloud_physiotherapy','program-training-schedule');
script('nextcloud_physiotherapy','program-calendar-timezone');
script('nextcloud_physiotherapy','program-calendar-event');
script('nextcloud_physiotherapy','program-calendar-export');
script('nextcloud_physiotherapy','program-day-timing');
script('nextcloud_physiotherapy','program-planner');
script('nextcloud_physiotherapy','plans');
script('nextcloud_physiotherapy','program-template');
script('nextcloud_physiotherapy','qrcode-vendor');
script('nextcloud_physiotherapy','grant-qr');
script('nextcloud_physiotherapy','therapy-report');
script('nextcloud_physiotherapy','plan-grants');
script('nextcloud_physiotherapy','session-timer');
?>
<div id="physio-app" data-api="<?php p($_['api']); ?>" data-plans-api="<?php p($_['plansApi']); ?>" data-grants-api="<?php p($_['grantsApi']); ?>" data-public-preview-api="<?php p($_['publicPreviewApi']); ?>" data-plan-link-api="<?php p($_['planLinkApi'] ?? ''); ?>" data-public-file-api="<?php p($_['publicFileApi']); ?>">
 <h1>Fizjoterapia – katalog ćwiczeń</h1>
 <nav id="physio-links" aria-label="Atlasy" data-api="<?php p($_['atlasLinks']['api'] ?? ''); ?>">
 <?php foreach (['anatomy'=>'Atlas anatomii', 'exercise'=>'Atlas ćwiczeń'] as $key=>$label): ?>
 <?php if (!empty($_['atlasLinks'][$key])): ?>
 <a data-atlas="<?php p($key); ?>" href="<?php p($_['atlasLinks'][$key]); ?>" target="_blank" rel="noopener noreferrer"><?php p($label); ?></a>
 <?php endif; endforeach; ?>
 <?php if (!empty($_['atlasLinks']['api'])): ?>
 <button type="button" data-load>Wczytaj własne ćwiczenia z atlasu</button>
 <select aria-label="Ćwiczenie z atlasu" hidden></select>
 <button type="button" data-copy hidden>Skopiuj do formularza</button>
 <output aria-live="polite"></output>
 <?php endif; ?>
 </nav>
 <p id="physio-status" role="status" aria-live="polite"></p>
 <div class="physio-toolbar" role="group" aria-label="Filtry katalogu ćwiczeń">
 <label>Szukaj <input id="physio-search" type="search" aria-controls="physio-list"></label>
 <label>Kategoria <select id="physio-filter"><option value="">Wszystkie</option><option value="gymnastics">Gimnastyka</option><option value="fitness">Fitness</option><option value="rehabilitation">Rehabilitacja</option></select></label>
 <label>Obszar <select id="physio-region"><option value="">Wszystkie</option></select></label><label>Poziom <select id="physio-difficulty-filter"><option value="">Wszystkie</option><option value="beginner">Początkujący</option><option value="intermediate">Średni</option><option value="advanced">Zaawansowany</option></select></label><label>Źródło <select id="physio-scope"><option value="">Wszystkie</option><option value="own">Własne</option><option value="shared">Udostępnione</option></select></label><label><input id="physio-no-equipment" type="checkbox"> Brak wpisanego sprzętu</label><label>Sortowanie <select id="physio-sort"><option value="title">Nazwa</option><option value="recent">Najnowsza zmiana</option></select></label><button id="physio-catalogue-reset" type="button">Wyczyść filtry</button>
 </div>
 <details id="physio-atlas"><summary>Schemat obszarów ciała</summary>
 <p id="physio-atlas-help">Wybierz obszar, aby ograniczyć katalog według wpisanych nazw. Schemat nie identyfikuje mięśni ani schorzeń; ćwiczenia bez rozpoznanego pola pozostają widoczne po wyłączeniu filtra.</p>
 <div class="physio-atlas-layout"><svg viewBox="0 0 160 270" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
 <g data-area="head"><circle cx="80" cy="27" r="20"/><rect x="69" y="46" width="22" height="13" rx="4"/></g>
 <g data-area="shoulder"><circle cx="45" cy="67" r="16"/><circle cx="115" cy="67" r="16"/></g>
 <g data-area="arm"><path d="M37 78 L17 140 Q15 155 26 156 L47 88 Z"/><path d="M123 78 L143 140 Q145 155 134 156 L113 88 Z"/></g>
 <g data-area="torso"><path d="M57 56 H103 L108 119 H52 Z"/></g>
 <g data-area="hip"><path d="M52 121 H108 L105 151 H55 Z"/></g>
 <g data-area="leg"><path d="M56 153 H78 L74 238 H49 Z"/><path d="M82 153 H104 L111 238 H86 Z"/></g>
 <g data-area="foot"><path d="M49 240 H74 V256 H35 Q34 249 49 240 Z"/><path d="M86 240 H111 Q126 249 125 256 H86 Z"/></g>
 </svg><div class="physio-atlas-buttons" role="group" aria-label="Filtr obszaru ciała" aria-describedby="physio-atlas-help">
 <button type="button" data-area="" aria-pressed="true">Całe ciało / bez filtra</button><button type="button" data-area="head" aria-pressed="false">Głowa i szyja</button><button type="button" data-area="shoulder" aria-pressed="false">Barki</button><button type="button" data-area="arm" aria-pressed="false">Kończyny górne</button><button type="button" data-area="torso" aria-pressed="false">Tułów</button><button type="button" data-area="hip" aria-pressed="false">Biodra i miednica</button><button type="button" data-area="leg" aria-pressed="false">Uda, kolana i podudzia</button><button type="button" data-area="foot" aria-pressed="false">Stopy i stawy skokowe</button>
 </div></div></details><details id="physio-editor"><summary>Dodaj lub edytuj ćwiczenie</summary>
 <form id="physio-form">
 <input type="hidden" name="id">
 <label>Nazwa<input name="title" required maxlength="160"></label>
 <label>Kategoria<select name="category" required><option value="gymnastics">Gimnastyka</option><option value="fitness">Fitness</option><option value="rehabilitation">Rehabilitacja</option></select></label>
 <label>Opis<textarea name="description" maxlength="12000"></textarea></label>
 <label>Instrukcja<textarea name="instructions" maxlength="16000"></textarea></label>
 <label>Środki ostrożności<textarea name="precautions" maxlength="6000"></textarea></label>
 <label>Obszar ciała<input name="bodyRegion" maxlength="160"></label>
 <fieldset id="physio-muscles"><legend>Mięśnie powiązane z atlasami</legend>
 <label>Główne <select multiple size="4" name="primaryMuscles"></select></label>
 <label>Stawy, więzadła, ścięgna i troczki
 <select multiple size="6" name="structures">
 <?php foreach (\OCA\NextcloudPhysiotherapy\Service\ExerciseData::STRUCTURES as $key=>[$caption,$models]): ?>
 <option value="<?php p($key); ?>" data-models="<?php p($models); ?>"><?php p($caption); ?></option>
 <?php endforeach; ?>
 </select></label>
 <label>Pomocnicze <select multiple size="4" name="secondaryMuscles"></select></label>
 </fieldset>
 <label>Sprzęt<input name="equipment" maxlength="1000"></label>
 <label>Poziom<select name="difficulty"><option value="beginner">Początkujący</option><option value="intermediate">Średni</option><option value="advanced">Zaawansowany</option></select></label>
 <label>Serie<input type="number" name="sets" min="0" max="100" value="0" required></label>
 <label>Powtórzenia<input type="number" name="repetitions" min="0" max="1000" value="0" required></label>
 <label>Czas (s)<input type="number" name="durationSeconds" min="0" max="86400" value="0" required></label>
 <label>Przerwa (s)<input type="number" name="restSeconds" min="0" max="3600" value="0" required></label>
 <label>Odnośnik do materiału (tekst)<input name="mediaReference" maxlength="1000"></label>
 <div><button type="submit" class="primary">Zapisz</button><button type="reset">Wyczyść</button></div>
 </form></details>
 <p id="physio-catalogue-count" role="status"></p><nav aria-label="Strony katalogu ćwiczeń">
  <button id="physio-catalogue-prev" type="button" aria-controls="physio-list physio-catalogue-count" disabled>Poprzednia</button>
  <button id="physio-catalogue-next" type="button" aria-controls="physio-list physio-catalogue-count" disabled>Następna</button>
 </nav><section id="physio-list" aria-label="Ćwiczenia"></section>
 <details><summary>Import ćwiczeń (JSON lub CSV)</summary><p>JSON: Free Exercise DB. CSV: lokalny plik UTF-8, rozdzielany przecinkami, z nagłówkiem title,category; opcjonalnie description,instructions,precautions,equipment,bodyRegion,difficulty. Kategorie: gymnastics, fitness, rehabilitation. Licencję lokalnego CSV sprawdź samodzielnie. Zdjęcia i dawki ćwiczeń nie są importowane. Nie importuj danych pacjentów.</p>
 <input id="physio-import-file" type="file" accept=".json,.csv,application/json,text/csv"><p id="physio-import-status" role="status"></p><label>Szukaj w imporcie <input id="physio-import-search" type="search"></label><p id="physio-import-count"></p><button id="physio-import-prev" type="button" disabled>Poprzednia</button><button id="physio-import-next" type="button" disabled>Następna</button><button id="physio-import-select-page" type="button">Zaznacz stronę</button><button id="physio-import-clear" type="button">Odznacz wszystko</button><div id="physio-import-preview"></div><button id="physio-import-save" type="button" disabled>Importuj zaznaczone</button></details>
 <section id="physio-plans"><h2 id="physio-plans-title" tabindex="-1">Konspekty prywatne</h2><p id="physio-plan-status" role="status"></p>
 <form id="physio-plan-form"><input type="hidden" name="id"><label>Nazwa <input name="title" maxlength="160" required></label><label>Opis <textarea name="description" maxlength="6000"></textarea></label>
 <fieldset id="physio-plan-muscles"><legend>Dobierz ćwiczenie do struktur anatomicznych</legend>
 <label>Mięsień główny lub pomocniczy <select id="physio-plan-muscle"><option value="">Wszystkie mięśnie</option></select></label>
 <?php if (!empty($_['atlasLinks']['anatomy'])): ?>
 <button type="button" id="physio-pick-model">Wybierz w atlasie 3D</button>
 <?php endif; ?>
 <details><summary>Stawy i więzadła</summary>
 <p>Wybierz dowolną liczbę struktur. Jeśli wskażesz też mięśnie, ćwiczenie musi pasować do obu grup.</p>
 <label>Stawy i więzadła z podziałem na strony <select multiple size="6" data-plan-structures></select></label>
 <button type="button" data-clear-structures>Wyczyść wybór stawów i więzadeł</button>
 <a hidden data-view-structures target="_blank" rel="noopener noreferrer">Pokaż zaznaczone struktury w 3D</a>
 </details>
 <label>Szukaj ćwiczenia po nazwie <input type="search" data-plan-query maxlength="160"></label>
 <?php if (!empty($_['atlasLinks']['api'])): ?>
 <label>Źródło ćwiczeń <select data-plan-source>
  <option value="">Wszystkie źródła</option>
  <option value="local">Fizjoterapia</option>
  <option value="atlas">Atlas ćwiczeń</option>
 </select></label>
 <p>Własne ćwiczenia oznaczone [Atlas] możesz dodać bezpośrednio do konspektu bez tworzenia kopii w katalogu.</p>
 <?php endif; ?>
 <button type="button" data-plan-clear>Wyczyść wszystkie filtry ćwiczeń</button>
 <output aria-live="polite"></output>
 </fieldset>
 <label>Ćwiczenie <select id="physio-plan-exercise"></select></label><div id="physio-plan-actions"></div>
 <details><summary>Szablony sekcji — bieżąca sesja</summary>
 <p>Skopiuj sekcję z edytora. Szablony pozostają tylko w otwartej stronie; nie zapisuj danych pacjentów.</p>
 <p id="physio-template-info" role="status"></p>
 <label for="physio-template-select">Szablon</label> <select id="physio-template-select" disabled><option value="">Wybierz szablon</option></select>
 <label for="physio-template-name">Nowa nazwa</label> <input id="physio-template-name" maxlength="200">
 <div><button type="button" id="physio-template-save" disabled>Zapisz szablon</button><button type="button" id="physio-template-load" disabled>Wczytaj do schowka</button><button type="button" id="physio-template-rename" disabled>Zmień nazwę</button><button type="button" id="physio-template-delete" disabled>Usuń szablon</button><button type="button" id="physio-template-clear" disabled>Usuń wszystkie</button></div>
 <div><button type="button" id="physio-template-preview" disabled>Podgląd schowka</button><button type="button" id="physio-template-paste" disabled>Wklej sekcję</button><button type="button" id="physio-template-clipboard-clear" disabled>Wyczyść schowek</button></div>
 </details><div id="physio-plan-items"></div><button type="submit" class="primary">Zapisz konspekt</button></form>
 <details><summary>Import prywatnego konspektu JSON</summary><p>Import tworzy nowy konspekt z zapisanymi migawkami; nie zmienia katalogu ćwiczeń. Nie importuj danych medycznych ani identyfikujących pacjenta. Sprawdź instrukcje i parametry.</p><input type="file" id="physio-plan-import-file" accept=".json,application/json"><div id="physio-plan-import-preview"></div><button type="button" id="physio-plan-import-save" disabled>Importuj jako nowy</button></details><details id="physio-program"><summary>Program wielodniowy — bieżąca sesja</summary>
 <p>Ręcznie przypisz jeden zapisany konspekt do każdego wybranego dnia (1–31). Program nie jest zapisywany ani udostępniany pacjentom.</p>
 <label for="physio-program-day">Dzień</label> <input type="number" id="physio-program-day" min="1" max="31" step="1" value="1">
 <label for="physio-program-plan">Konspekt</label> <select id="physio-program-plan" disabled><option value="">Wybierz konspekt</option></select>
 <button type="button" id="physio-program-add" disabled>Przypisz do dnia</button><button type="button" id="physio-program-refresh" disabled>Odśwież konspekty</button><button type="button" id="physio-program-clear" disabled>Wyczyść program</button>
 <p id="physio-program-status" role="status"></p><p id="physio-program-summary" role="status" aria-live="polite" aria-atomic="true"></p><ol id="physio-program-list"></ol><details><summary>Podgląd kalendarza</summary><p>Podgląd lokalny, bez zapisu zdarzeń.</p><label for="physio-program-anchor">Data</label> <input type="date" id="physio-program-anchor"><label for="physio-program-mode">Zakres</label> <select id="physio-program-mode"><option value="week">Tydzień</option><option value="month">Miesiąc</option></select><p>Wspólne ustawienia godzin dla podglądu programu.</p><label for="physio-program-training-time">Godzina</label> <input type="time" id="physio-program-training-time" value="09:00" required><label for="physio-program-training-duration">Czas trwania (min)</label> <input type="number" id="physio-program-training-duration" min="1" max="1440" step="1" value="60"><label for="physio-program-training-mode">Rodzaj treningu</label> <select id="physio-program-training-mode"><option value="home">Domowy</option><option value="individual">Indywidualny</option><option value="group">Grupowy</option></select><p id="physio-program-calendar-status" role="status"></p><ol id="physio-program-calendar-list"></ol><button type="button" id="physio-program-calendar-export">Pobierz kalendarz ICS</button><p>Eksport roboczy do prywatnego kalendarza autora, bez przypisania pacjenta. Ponowny import może utworzyć duplikaty.</p><p id="physio-program-calendar-export-status" role="status"></p></details></details><div id="physio-plan-list"></div></section>
 <section id="physio-public-review" hidden aria-labelledby="physio-public-review-heading">
 <h2 id="physio-public-review-heading">Kopia konspektu dla pacjenta</h2>
 <p id="physio-public-review-status" role="status" tabindex="-1"></p>
 <pre id="physio-public-review-body"></pre>
 <label><input id="physio-public-review-confirm" type="checkbox" disabled> Sprawdziłem treść; nie zawiera danych identyfikujących pacjenta.</label>
 <button id="physio-public-review-save" type="button" disabled>Pobierz TXT</button><button id="physio-public-review-print" type="button" disabled>Drukuj / PDF</button><button id="physio-public-review-file" type="button" disabled>Zapisz w Plikach Nextcloud</button><p id="physio-public-review-file-status" role="status"></p><a id="physio-public-review-file-link" hidden>Otwórz plik w Nextcloud</a><div id="physio-link-check" hidden>
 <p>W Plikach wybierz udostępnianie kopii. Dla dostępu bez konta utwórz link tylko do odczytu, ustaw hasło i datę wygaśnięcia. Hasło przekaż osobno. Jeśli korzystasz z konta gościa, udostępnij plik temu kontu i sprawdź dostęp po zalogowaniu.</p>
 <button type="button" id="physio-check-links">Sprawdź moje linki publiczne do tej kopii</button>
 <p role="status" id="physio-link-result"></p>
 <p>Kontrola obejmuje bezpośrednie linki do pliku. Pomija udostępnienia folderów i kont. Otwórz link w prywatnym oknie bez logowania i sprawdź, czy treść jest dostępna dopiero po wpisaniu hasła.</p>
 </div><fieldset id="patient-access" hidden data-create="<?php p($_['patientLink'] ?? ''); ?>" data-revoke="<?php p($_['patientRevoke'] ?? ''); ?>">
 <legend>Pacjent bez konta i logowania</legend>
 <p>Powstanie osobna kopia TXT tylko do odczytu. Każdy, kto zna link i hasło, może ją pobrać. Hasło przekaż innym kanałem. Nie edytuj udostępnionej kopii w Plikach.</p>
 <label>Hasło (minimum 12 znaków) <input type="password" id="patient-password" autocomplete="new-password" minlength="12" maxlength="64"></label>
 <label>Wygaśnięcie o północy według serwera <select id="patient-days"><option value="1">jutro</option><option value="3" selected>za 3 dni</option><option value="7">za 7 dni</option></select></label>
 <button type="button" id="patient-create">Utwórz chroniony link</button>
 <input id="patient-url" aria-label="Link do skopiowania" readonly hidden>
 <button type="button" id="patient-revoke" hidden>Unieważnij link</button>
 <p role="status" id="patient-status"></p>
 <p>Po zamknięciu podglądu zarządzaj linkiem w Plikach. Jeśli chcesz zaprosić pacjenta do konta Guests, wybierz „Zapisz w Plikach Nextcloud” i użyj panelu udostępniania w Plikach.</p>
 </fieldset><button id="physio-public-review-close" type="button">Zamknij</button>
 </section>
 <details><summary>Szablon programu wielodniowego</summary>
 <p>Szkic zniknie po odświeżeniu strony. Sprawdzenie wysyła szkic na serwer bez zapisu. Nie wpisuj danych pacjenta.</p>
 <form id="physio-template"><label>Nazwa programu <input name="title" maxlength="240" required></label>
 <label>Własne ćwiczenie <select name="exercise"></select></label>
 <div data-days></div><button type="button" data-add-day>Dodaj dzień</button>
 <button type="submit">Sprawdź szkic</button><p role="status"></p></form></details>
 <section id="physio-grants" hidden><h2>Udostępnianie konspektu</h2><p>Odbiorca musi zalogować się na wskazane konto Nextcloud. Nie umieszczaj danych pacjenta w konspekcie.</p><p id="physio-grant-status" role="status"></p><form id="physio-grant-form"><label>UID odbiorcy <input name="recipient" maxlength="64" required></label><label>Ważność (dni) <input name="days" type="number" min="1" max="30" value="7" required></label><label><input name="confirmed" type="checkbox" required> Sprawdziłem treść konspektu i odbiorcę</label><button type="submit">Utwórz link</button></form><div id="physio-grant-list"></div><button id="physio-grant-close" type="button">Zamknij</button></section>
 <section id="physio-inbox"><h2>Otrzymane konspekty</h2><p id="physio-inbox-status" role="status"></p><button id="physio-inbox-refresh" type="button">Odśwież</button><button id="physio-inbox-prev" type="button" disabled>Poprzednia</button><button id="physio-inbox-next" type="button" disabled>Następna</button><div id="physio-inbox-list"></div></section>
 <section id="physio-grant-received" hidden><h2>Otrzymany konspekt (tylko odczyt)</h2><p id="physio-grant-received-status" role="status"></p><div id="physio-grant-received-body"></div><button id="physio-grant-play" type="button" disabled>Odtwórz</button></section>
 <section id="physio-plan-player" hidden aria-label="Odtwarzacz konspektu">
 <h2>Odtwarzacz konspektu</h2><p>Przejścia między ćwiczeniami wymagają potwierdzenia. Wykonuj tylko wcześniej dobrany konspekt; w razie potrzeby przerwij.</p>
 <h3 id="physio-player-title" tabindex="-1"></h3><p id="physio-player-detail"></p><output id="physio-player-clock" role="timer" aria-label="Czas pozostały w kroku"></output><p id="physio-player-upcoming"></p>
 <p id="physio-player-status" role="status"></p><label>Pozycja w konspekcie <progress id="physio-player-progress" max="1" value="0"></progress></label><p id="physio-player-remaining"></p><p id="physio-player-voice-status" role="status"></p><label><input id="physio-player-voice" type="checkbox"> Czytaj nazwy lokalnym głosem (opcjonalnie)</label>
 <button type="button" id="physio-player-repeat-voice" disabled>Powtórz nazwę głosem</button>
 <div><label for="physio-player-voice-rate">Tempo mowy</label> <select id="physio-player-voice-rate" disabled><option value="0.75">Wolniej</option><option value="1" selected>Normalnie</option><option value="1.25">Szybciej</option></select> <button type="button" id="physio-player-read-instruction" disabled>Odczytaj instrukcję</button> <button type="button" id="physio-player-stop-voice" disabled>Zatrzymaj głos</button></div>
 <div>
  <label for="physio-player-exercise">Ćwiczenie w konspekcie</label>
  <select id="physio-player-exercise"></select>
  <button type="button" id="physio-player-jump">Przejdź do pierwszej serii</button>
  <button type="button" id="physio-player-back-item">Poprzednie ćwiczenie</button>
  <button type="button" id="physio-player-forward-item">Następne ćwiczenie</button>
  <p>Przejście zatrzyma zegar i głos. Aby rozpocząć, wybierz Start. Postęp oznacza pozycję w konspekcie.</p>
 </div>
 <div><button type="button" id="physio-player-start">Start / Wznów</button><button type="button" id="physio-player-pause">Pauza</button><button type="button" id="physio-player-previous">Wstecz</button><button type="button" id="physio-player-restart">Powtórz krok</button><button type="button" id="physio-player-next">Dalej</button><button type="button" id="physio-player-reset">Od początku</button><button type="button" id="physio-player-close">Zamknij</button></div></section>
 <section id="physio-session-timer"><h2>Minutnik lokalny</h2><label>Czas (sekundy) <input type="number" min="1" max="86400" value="30"></label><output role="timer"></output>
 <button type="button" data-start>Start</button><button type="button" data-pause>Pauza</button><button type="button" data-reset>Reset</button></section>
</div>
