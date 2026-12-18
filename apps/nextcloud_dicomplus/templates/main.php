<?php
style('nextcloud_dicomplus','viewer');
if(is_file(__DIR__.'/../js/vendor/dicomParser.min.js'))script('nextcloud_dicomplus','vendor/dicomParser.min');
script('nextcloud_dicomplus','preview-core');
script('nextcloud_dicomplus','view-transform');
script('nextcloud_dicomplus','series-index');
script('nextcloud_dicomplus','stack-navigation');
script('nextcloud_dicomplus','cine-core');
script('nextcloud_dicomplus','viewer');
script('nextcloud_dicomplus','reference-lines');
script('nextcloud_dicomplus','multiview-state');
script('nextcloud_dicomplus','volume-grid');
script('nextcloud_dicomplus','volume-gpu');
script('nextcloud_dicomplus','viewport-settings');
script('nextcloud_dicomplus','measurements');
script('nextcloud_dicomplus','roi-statistics');
script('nextcloud_dicomplus','multiview');
?>
<main id="dicom-app">
<h1>DICOM Viewer Plus</h1>
<p>Prototyp podglądu technicznego — nie do diagnozy ani pomiarów klinicznych. Na tym etapie używaj wyłącznie danych syntetycznych lub właściwie zanonimizowanych.</p>
<p>Pliki są przetwarzane w pamięci przeglądarki, bez wysyłania na serwer. Obsługiwany podzbiór: pojedyncze nieskompresowane monochromatyczne obrazy 8/16-bit Little Endian. Pozostałe pliki są odrzucane.</p>
<section id="dicom-multi" aria-label="Wielookienkowy podgląd DICOM">
<h2>Podgląd 1–4 płaszczyzn</h2>
<p>Wczytaj istniejące serie z różnymi płaszczyznami. Kliknij okno, aby je aktywować. Kółko myszy lub strzałki w aktywnym oknie zmieniają tylko jego obraz; żółta linia w pozostałych oknach oznacza przecięcie z aktywną płaszczyzną, o ile geometria jest zgodna.</p>
<div class="dv-controls"><label>Wybierz pliki <input id="dicom-multi-files" type="file" multiple></label>
<label>Liczba okien <select id="dicom-multi-layout"><option value="1">1</option><option value="2">2</option><option value="3" selected>3</option><option value="4">4</option></select></label>
<button id="dicom-multi-clear" type="button">Wyczyść</button><button id="dicom-multi-build" type="button" disabled>Trzy przekroje z aktywnej serii (techniczne)</button><button id="dicom-multi-expand" type="button" aria-pressed="false">Powiększ aktywne okno</button><label><input id="dicom-multi-references" type="checkbox" checked> Linie odniesienia</label><label><input id="dicom-multi-footprint" type="checkbox"> Ogranicz linię do pola obrazu</label><label><input id="dicom-multi-orientation" type="checkbox" checked> Oznaczenia orientacji</label><label><input id="dicom-multi-point-sync" type="checkbox"> Synchronizacja punktu (Ctrl + klik)</label><button id="dicom-multi-point-clear" type="button">Usuń punkt</button><strong id="dicom-multi-active">Aktywne okno: 1</strong>
<div role="group" aria-label="Przewijanie aktywnego okna"><button id="dicom-multi-first" type="button" disabled>Pierwszy</button><button id="dicom-multi-previous" type="button" disabled>Poprzedni</button><button id="dicom-multi-next" type="button" disabled>Następny</button><button id="dicom-multi-last" type="button" disabled>Ostatni</button></div></div>
<div class="dv-controls"><label>Poziom okna <input id="dicom-multi-wc" type="number" step="any" disabled></label><label>Szerokość <input id="dicom-multi-ww" type="number" step="any" min="1" disabled></label><button id="dicom-multi-window-apply" type="button" disabled>Zastosuj</button><button id="dicom-multi-window-auto" type="button" disabled>Okno domyślne</button><span id="dicom-multi-window-mode"></span><label><input id="dicom-multi-invert" type="checkbox" disabled> Negatyw</label><label>Powiększenie <input id="dicom-multi-zoom" type="range" min="1" max="4" step="0.05" value="1" disabled><output id="dicom-multi-zoom-label">100%</output></label><button id="dicom-multi-fit" type="button" disabled>Dopasuj</button></div><div class="dv-controls"><label>Tryb wolumenu <select id="dicom-multi-projection-mode" disabled><option value="slice">Pojedynczy przekrój</option><option value="mip">MIP (maksimum)</option><option value="minip">MinIP (minimum)</option></select></label><label>Warstwy po każdej stronie <input id="dicom-multi-projection-radius" type="number" min="1" max="10" step="1" value="2" disabled></label></div><p>Projekcje techniczne dostępne dla przekrojów utworzonego wolumenu. Przy krawędzi liczba warstw jest mniejsza. Projekcja nie wskazuje głębokości ekstremum, dlatego pomiary i linie odniesienia są wyłączone w takim oknie.</p><div class="dv-controls"><label>Pomiar techniczny (CT/MR) <select id="dicom-multi-measure-mode"><option value="none">Wyłączony</option><option value="distance">Odległość — dwa punkty</option><option value="angle">Kąt — trzy punkty (środkowy jest wierzchołkiem)</option><option value="rectangle">ROI prostokąt — dwa narożniki</option><option value="ellipse">ROI elipsa — dwa narożniki obwiedni</option></select></label><button id="dicom-multi-roi-stats" type="button" disabled>Statystyki ROI (techniczne)</button><button id="dicom-multi-measure-clear" type="button">Usuń pomiar aktywnego okna</button></div><p>Pomiar dotyczy jednej wyświetlonej warstwy i jej geometrii. Klikaj w aktywnym obrazie. Zmiana warstwy lub ponowne renderowanie usuwa pomiar. Nie stosować do decyzji klinicznych.</p><p id="dicom-multi-summary" role="status"></p><p id="dicom-multi-volume-status" role="status"></p><details id="dicom-multi-gpu-panel"><summary>Wizualizacja objętościowa GPU (techniczna)</summary><button type="button" id="dicom-multi-gpu-start" disabled>Utwórz widok GPU</button><label>Tryb <select id="dicom-multi-gpu-mode"><option value="0">Objętość</option><option value="1">MIP</option><option value="2">MinIP</option></select></label><label>Obrót <input id="dicom-multi-gpu-yaw" type="range" min="-180" max="180" value="0"></label><label>Pochylenie <input id="dicom-multi-gpu-pitch" type="range" min="-90" max="90" value="0"></label><label>Przezroczystość <input id="dicom-multi-gpu-opacity" type="range" min="0" max="30" value="8"></label><canvas id="dicom-multi-gpu-canvas" width="512" height="512" style="max-width:100%" hidden></canvas><p id="dicom-multi-gpu-status" role="status"></p><p>Wizualizacja 8-bitowa, nie do diagnostyki.</p></details><div id="dicom-multi-grid" data-count="3"></div>
<p>Opcjonalna synchronizacja punktu: Ctrl + klik w aktywnym oknie wybiera najbliższe zgodne warstwy w pozostałych oknach. Niebieski krzyż oznacza rzut wskazanego punktu, a nie dokładne przecięcie; odległość jest podana osobno. Zwykłe przewijanie nadal zmienia wyłącznie aktywne okno. Środkowy przycisk myszy i przeciągnięcie przesuwa powiększony obraz; +/− zmienia powiększenie. Przeciągnij żółtą linię w nieaktywnym oknie, aby zmienić warstwę aktywnego stosu bez zmiany aktywnego okna. Shift + kliknięcie obrazu w nieaktywnym oknie wybiera najbliższą warstwę aktywnej serii, jeśli geometria i zakres są zgodne. Domyślnie linie odnoszą się do nieskończonej płaszczyzny; opcjonalnie są ograniczane do wspólnego fragmentu obu pól obrazowania. Oznaczenia R/L/A/P/I/S wynikają z geometrii DICOM dla człowieka. Brak linii nie oznacza braku zmian anatomicznych. Opcjonalne przekroje z regularnej serii CT/MR są eksperymentalnym wycinaniem siatki bez interpolacji, nie klinicznym MPR.</p>
</section>
<details><summary>Widok pojedynczy — dodatkowe narzędzia obrazu</summary>
<label>Otwórz pliki DICOM <input id="dicom-files" type="file" multiple></label>
<button id="dicom-clear" type="button">Wyczyść</button><p id="dicom-status" role="status"></p>
<label>Badanie i seria <select id="dicom-series" disabled></select></label><p id="dicom-index-summary" role="status"></p><p id="dicom-series-note"></p>
<div id="dicom-toolbar">
<div role="group" aria-label="Przewijanie widoku pojedynczego"><button id="dicom-first" aria-controls="dicom-viewport" type="button" disabled>Pierwszy</button><button id="dicom-prev" aria-controls="dicom-viewport" type="button" disabled>Poprzedni</button><button id="dicom-next" aria-controls="dicom-viewport" type="button" disabled>Następny</button><button id="dicom-last" aria-controls="dicom-viewport" type="button" disabled>Ostatni</button></div>
<span><label for="dicom-slice">Numer pliku</label> <input id="dicom-slice" aria-controls="dicom-viewport" type="range" min="1" max="1" value="1" step="1" disabled> <output id="dicom-slice-label" for="dicom-slice">0 / 0</output></span>
<div role="group" aria-label="Odtwarzanie serii w widoku pojedynczym">
<button id="dicom-cine-start" type="button" aria-controls="dicom-viewport" disabled>Odtwórz serię</button><button id="dicom-cine-stop" type="button" aria-controls="dicom-viewport" disabled>Zatrzymaj</button>
<label>Tempo maks. <select id="dicom-cine-fps"><option value="1">1 kl./s</option><option value="2">2 kl./s</option><option value="5" selected>5 kl./s</option><option value="10">10 kl./s</option></select></label><label><input id="dicom-cine-loop" type="checkbox"> Powtarzaj</label>
</div>
<label>Źródło okna <select id="dicom-window-choice" disabled></select></label>
<label>Poziom okna <input id="dicom-center" type="number" step="any"></label>
<label>Szerokość okna <input id="dicom-width" type="number" min="1" step="any"></label>
<span><label for="dicom-zoom">Zoom</label> <input id="dicom-zoom" type="range" min="0.1" max="4" step="0.1" value="1"> <output id="dicom-zoom-label" for="dicom-zoom">100%</output></span>
<button id="dicom-negative" type="button">Negatyw</button><button id="dicom-rotate" type="button">Obróć 90°</button><button id="dicom-flip-x" aria-pressed="false" type="button">Odbicie poziome</button><button id="dicom-flip-y" aria-pressed="false" type="button">Odbicie pionowe</button><button id="dicom-fit" type="button">Dopasuj</button><button id="dicom-reset" type="button">Reset widoku</button>
</div>
<p id="dicom-viewport-help">Przejdź klawiszem Tab do obszaru obrazu. Strzałki, Page Up i Page Down zmieniają plik, Home i End przechodzą do pierwszego i ostatniego pliku, a + i − zmieniają powiększenie.</p>
<div id="dicom-viewport" role="group" tabindex="0" aria-label="Pojedynczy widok techniczny" aria-describedby="dicom-viewport-help"><div id="dicom-stage"><canvas id="dicom-canvas" width="1" height="1" aria-label="Podgląd obrazu DICOM"></canvas></div></div>
<p id="dicom-meta"></p></details></main>