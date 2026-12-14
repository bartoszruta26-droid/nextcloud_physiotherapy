<?php
script('nextcloud_physiotherapy','catalogue-filter');
script('nextcloud_physiotherapy','catalogue');
style('nextcloud_physiotherapy','catalogue');
script('nextcloud_physiotherapy','exercise-import');
script('nextcloud_physiotherapy','import-ui');
script('nextcloud_physiotherapy','plan-player-core');
script('nextcloud_physiotherapy','plan-player');
script('nextcloud_physiotherapy','plans');
script('nextcloud_physiotherapy','plan-grants');
script('nextcloud_physiotherapy','session-timer');
?>
<div id="physio-app" data-api="<?php p($_['api']); ?>" data-plans-api="<?php p($_['plansApi']); ?>" data-grants-api="<?php p($_['grantsApi']); ?>">
 <h1>Fizjoterapia – katalog ćwiczeń</h1>
 <p id="physio-status" role="status" aria-live="polite"></p>
 <div class="physio-toolbar">
 <label>Szukaj <input id="physio-search" type="search"></label>
 <label>Kategoria <select id="physio-filter"><option value="">Wszystkie</option><option value="gymnastics">Gimnastyka</option><option value="fitness">Fitness</option><option value="rehabilitation">Rehabilitacja</option></select></label>
 <label>Obszar <select id="physio-region"><option value="">Wszystkie</option></select></label><label>Poziom <select id="physio-difficulty-filter"><option value="">Wszystkie</option><option value="beginner">Początkujący</option><option value="intermediate">Średni</option><option value="advanced">Zaawansowany</option></select></label><label>Źródło <select id="physio-scope"><option value="">Wszystkie</option><option value="own">Własne</option><option value="shared">Udostępnione</option></select></label><label><input id="physio-no-equipment" type="checkbox"> Brak wpisanego sprzętu</label><label>Sortowanie <select id="physio-sort"><option value="title">Nazwa</option><option value="recent">Najnowsza zmiana</option></select></label><button id="physio-catalogue-reset" type="button">Wyczyść filtry</button>
 </div>
 <details id="physio-editor"><summary>Dodaj lub edytuj ćwiczenie</summary>
 <form id="physio-form">
 <input type="hidden" name="id">
 <label>Nazwa<input name="title" required maxlength="160"></label>
 <label>Kategoria<select name="category"><option value="gymnastics">Gimnastyka</option><option value="fitness">Fitness</option><option value="rehabilitation">Rehabilitacja</option></select></label>
 <label>Opis<textarea name="description" maxlength="12000"></textarea></label>
 <label>Instrukcja<textarea name="instructions" maxlength="16000"></textarea></label>
 <label>Środki ostrożności<textarea name="precautions" maxlength="6000"></textarea></label>
 <label>Obszar ciała<input name="bodyRegion" maxlength="160"></label>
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
 <details><summary>Import z Free Exercise DB (JSON)</summary><p>Wybierz lokalny plik JSON z danymi ćwiczeń. Zdjęcia nie są importowane; zweryfikuj instrukcje przed użyciem.</p>
 <input id="physio-import-file" type="file" accept=".json,application/json"><p id="physio-import-status" role="status"></p><div id="physio-import-preview"></div><button id="physio-import-save" type="button" disabled>Importuj zaznaczone</button></details>
 <section id="physio-plans"><h2>Konspekty prywatne</h2><p id="physio-plan-status" role="status"></p>
 <form id="physio-plan-form"><input type="hidden" name="id"><label>Nazwa <input name="title" maxlength="160" required></label><label>Opis <textarea name="description" maxlength="6000"></textarea></label>
 <label>Ćwiczenie <select id="physio-plan-exercise"></select></label><div id="physio-plan-actions"></div><div id="physio-plan-items"></div><button type="submit" class="primary">Zapisz konspekt</button></form>
 <details><summary>Import prywatnego konspektu JSON</summary><p>Import tworzy nowy konspekt z zapisanymi migawkami; nie zmienia katalogu ćwiczeń. Nie importuj danych medycznych ani identyfikujących pacjenta. Sprawdź instrukcje i parametry.</p><input type="file" id="physio-plan-import-file" accept=".json,application/json"><div id="physio-plan-import-preview"></div><button type="button" id="physio-plan-import-save" disabled>Importuj jako nowy</button></details><div id="physio-plan-list"></div></section>
 <section id="physio-grants" hidden><h2>Udostępnianie konspektu</h2><p>Odbiorca musi zalogować się na wskazane konto Nextcloud. Nie umieszczaj danych pacjenta w konspekcie.</p><p id="physio-grant-status" role="status"></p><form id="physio-grant-form"><label>UID odbiorcy <input name="recipient" maxlength="64" required></label><label>Ważność (dni) <input name="days" type="number" min="1" max="30" value="7" required></label><label><input name="confirmed" type="checkbox" required> Sprawdziłem treść konspektu i odbiorcę</label><button type="submit">Utwórz link</button></form><div id="physio-grant-list"></div><button id="physio-grant-close" type="button">Zamknij</button></section>
 <section id="physio-inbox"><h2>Otrzymane konspekty</h2><p id="physio-inbox-status" role="status"></p><button id="physio-inbox-refresh" type="button">Odśwież</button><button id="physio-inbox-prev" type="button" disabled>Poprzednia</button><button id="physio-inbox-next" type="button" disabled>Następna</button><div id="physio-inbox-list"></div></section>
 <section id="physio-grant-received" hidden><h2>Otrzymany konspekt (tylko odczyt)</h2><p id="physio-grant-received-status" role="status"></p><div id="physio-grant-received-body"></div><button id="physio-grant-play" type="button" disabled>Odtwórz</button></section>
 <section id="physio-plan-player" hidden aria-label="Odtwarzacz konspektu">
 <h2>Odtwarzacz konspektu</h2><p>Przejścia między ćwiczeniami wymagają potwierdzenia. Wykonuj tylko wcześniej dobrany konspekt; w razie potrzeby przerwij.</p>
 <h3 id="physio-player-title" tabindex="-1"></h3><p id="physio-player-detail"></p><output id="physio-player-clock" role="timer"></output>
 <p id="physio-player-status" role="status"></p><label>Przebyte kroki <progress id="physio-player-progress" max="1" value="0"></progress></label><p id="physio-player-remaining"></p><p id="physio-player-voice-status" role="status"></p><label><input id="physio-player-voice" type="checkbox"> Czytaj nazwy lokalnym głosem (opcjonalnie)</label>
 <div><button type="button" id="physio-player-start">Start / Wznów</button><button type="button" id="physio-player-pause">Pauza</button><button type="button" id="physio-player-previous">Wstecz</button><button type="button" id="physio-player-restart">Powtórz krok</button><button type="button" id="physio-player-next">Dalej</button><button type="button" id="physio-player-reset">Od początku</button><button type="button" id="physio-player-close">Zamknij</button></div></section>
 <section id="physio-session-timer"><h2>Minutnik lokalny</h2><label>Czas (sekundy) <input type="number" min="1" max="86400" value="30"></label><output role="timer"></output>
 <button type="button" data-start>Start</button><button type="button" data-pause>Pauza</button><button type="button" data-reset>Reset</button></section>
</div>