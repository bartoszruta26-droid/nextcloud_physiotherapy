<?php
style('nextcloud_dicomplus','viewer');
if(is_file(__DIR__.'/../js/vendor/dicomParser.min.js'))script('nextcloud_dicomplus','vendor/dicomParser.min');
script('nextcloud_dicomplus','preview-core');
script('nextcloud_dicomplus','view-transform');
script('nextcloud_dicomplus','series-index');
script('nextcloud_dicomplus','viewer');
?>
<main id="dicom-app">
<h1>DICOM Viewer Plus</h1>
<p>Prototyp podglądu technicznego — nie do diagnozy ani pomiarów klinicznych. Na tym etapie używaj wyłącznie danych syntetycznych lub właściwie zanonimizowanych.</p>
<p>Pliki są przetwarzane w pamięci przeglądarki, bez wysyłania na serwer. Obsługiwany podzbiór: pojedyncze nieskompresowane monochromatyczne obrazy 8/16-bit Little Endian. Pozostałe pliki są odrzucane.</p>
<label>Otwórz pliki DICOM <input id="dicom-files" type="file" multiple></label>
<button id="dicom-clear" type="button">Wyczyść</button><p id="dicom-status" role="status"></p>
<label>Badanie i seria <select id="dicom-series" disabled></select></label><p id="dicom-index-summary" role="status"></p><p id="dicom-series-note"></p>
<div id="dicom-toolbar">
<button id="dicom-prev" type="button">Poprzedni</button><button id="dicom-next" type="button">Następny</button>
<label>Poziom okna <input id="dicom-center" type="number" step="any"></label>
<label>Szerokość okna <input id="dicom-width" type="number" min="1" step="any"></label>
<label>Zoom <input id="dicom-zoom" type="range" min="0.1" max="4" step="0.1" value="1"> <output id="dicom-zoom-label">100%</output></label>
<button id="dicom-negative" type="button">Negatyw</button><button id="dicom-rotate" type="button">Obróć 90°</button><button id="dicom-flip-x" aria-pressed="false" type="button">Odbicie poziome</button><button id="dicom-flip-y" aria-pressed="false" type="button">Odbicie pionowe</button><button id="dicom-fit" type="button">Dopasuj</button><button id="dicom-reset" type="button">Reset widoku</button>
</div><div id="dicom-viewport" tabindex="0" aria-label="Widok techniczny; strzałki zmieniają plik, plus i minus powiększenie"><div id="dicom-stage"><canvas id="dicom-canvas" width="1" height="1" aria-label="Podgląd obrazu DICOM"></canvas></div></div>
<p id="dicom-meta"></p></main>