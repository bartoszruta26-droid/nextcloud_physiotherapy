<?php
style('nextcloud_physiotherapy','catalogue');
script('nextcloud_physiotherapy','plan-player-core');
script('nextcloud_physiotherapy','plan-player');
script('nextcloud_physiotherapy','plan-grants');
?>
<div id="physio-app" data-grants-api="<?php p($_['grantsApi']); ?>">
 <h1>Moja rehabilitacja</h1>
 <nav aria-label="Atlasy edukacyjne">
 <?php foreach (['exercise'=>'Atlas ćwiczeń', 'anatomy'=>'Atlas anatomiczny'] as $key=>$label): ?>
  <?php if (!empty($_['atlasLinks'][$key])): ?>
   <a class="button" href="<?php p($_['atlasLinks'][$key]); ?>"><?php p($label); ?></a>
  <?php else: ?>
   <p><?php p($label); ?> jest niedostępny dla tego konta.</p>
  <?php endif; ?>
 <?php endforeach; ?>
 </nav>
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
</div>
