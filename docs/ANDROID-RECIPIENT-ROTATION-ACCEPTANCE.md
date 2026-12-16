# Android: wyszukiwanie konspektu po obrocie ekranu

Scenariusz C-06 dla wariantu `recipient`, na odizolowanym emulatorze
z fikcyjną biblioteką. Nie wymaga konta Nextcloud ani serwera.
Użyj jednej kompilacji testowej bez podpisu wydania i publikacji.

1. Dodaj do fikcyjnego pliku biblioteki dwa konspekty o odmiennych tytułach
   (np. „Próba R1” i „Próba R2”) oraz osobną pozycję w „Ćwiczeniach”.
   Otwórz **Konspekty** i wpisz `R2`. Zanotuj wybraną sekcję, tekst
   wyszukiwania, licznik dopasowań i tytuł jedynego wyniku.
2. Obróć ekran do poziomu. Jeżeli obrót jest zablokowany w emulatorze,
   zapisz „niewykonana”. W innym przypadku sprawdź cztery zapisane
   wartości. Kryterium odbioru: pozostają **Konspekty**, zapytanie
   `R2`, jedno dopasowanie oraz ten sam tytuł.
3. Otwórz szczegóły wyniku i zamknij je. Obróć ekran do pionu i ponów
   sprawdzenie z kroku 2. Jeżeli filtr wrócił do wartości domyślnej,
   wybierz ponownie „Konspekty” i sprawdź, czy oba konspekty istnieją.
   Oddziel utratę stanu widoku od utraty danych biblioteki.

**Przegląd źródła:** [MainActivity](../clients/android/app/src/main/kotlin/org/physiotherapy/MainActivity.kt)
tworzy wybór sekcji i pole zapytania w `onCreate`, bez jawnego zapisu
lub odtworzenia tego stanu i bez nadanych identyfikatorów tych dwóch
kontrolek. To wskazuje ryzyko powrotu do domyślnego widoku, nie zmierzony
wynik obrotu. Zobacz [Android Developers: zapis stanu widoku](https://developer.android.com/topic/libraries/architecture/views/saving-states-views).

**Próba emulatora: niewykonana.** Nie sprawdzano również TalkBack.
