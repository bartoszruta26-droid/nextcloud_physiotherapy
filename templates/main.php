<?php
script('nextcloud_physiotherapy','catalogue');
style('nextcloud_physiotherapy','catalogue');
?>
<div id="physio-app" data-api="<?php p($_['api']); ?>">
 <h1>Fizjoterapia – katalog ćwiczeń</h1>
 <p id="physio-status" role="status" aria-live="polite"></p>
 <div class="physio-toolbar">
 <label>Szukaj <input id="physio-search" type="search"></label>
 <label>Kategoria <select id="physio-filter"><option value="">Wszystkie</option><option value="gymnastics">Gimnastyka</option><option value="fitness">Fitness</option><option value="rehabilitation">Rehabilitacja</option></select></label>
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
 <section id="physio-list" aria-label="Ćwiczenia"></section>
</div>