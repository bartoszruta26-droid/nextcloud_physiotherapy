<?php script('nextcloud_patients','patients');style('nextcloud_patients','patients'); ?>
<main id="patient-app" data-api="<?php p($_['api']); ?>">
<h1>Kartoteka pacjentów</h1><p>Prototyp — używaj wyłącznie danych testowych do czasu walidacji.</p>
<p id="patient-status" role="status"></p>
<form id="patient-form" autocomplete="off">
 <input type="hidden" name="id"><input type="hidden" name="revision">
 <label>Imię <input name="givenName" required maxlength="100"></label>
 <label>Nazwisko <input name="familyName" required maxlength="100"></label>
 <label>Data urodzenia <input name="birthDate" type="date"></label>
 <label>Telefon <input name="phone" type="tel" maxlength="40"></label>
 <label>E-mail <input name="email" type="email" maxlength="254"></label>
 <button type="submit" class="primary">Zapisz</button><button type="reset">Nowy rekord</button>
</form>
<label>Szukaj na tej stronie <input id="patient-search" type="search"></label>
<label>Stan rekordu <select id="patient-state"><option value="all">Wszystkie</option><option value="active">Aktywne</option><option value="archived">Archiwalne</option></select></label>
<button id="patient-prev" type="button">Poprzednia</button><button id="patient-next" type="button">Następna</button>
<div id="patient-list"></div>
</main>