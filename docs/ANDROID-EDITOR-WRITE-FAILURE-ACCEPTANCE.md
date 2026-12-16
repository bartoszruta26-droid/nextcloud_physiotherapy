# Android: próba ponownego zapisu po błędzie zapisu danych biblioteki

C-05, wariant `admin`. Użyj odrębnej kopii fikcyjnej biblioteki, bez konta
i połączenia sieciowego. Ten scenariusz dotyczy błędu zapisu gotowych
danych, nie błędu walidacji tytułu ani błędu otwarcia biblioteki.

1. Zacznij od dwóch zapisanych ćwiczeń i jednego konspektu. Wpisz poprawną,
   unikalną nazwę nowego ćwiczenia. Zapisz stan biblioteki i formularza
   jako punkt odniesienia.
2. W testowej wersji klienta zasymuluj jednorazowy wyjątek zapisu po
   rozpoczęciu zapisu atomowego, przed jego zakończeniem. Kliknij
   „Dodaj ćwiczenie”. Oczekuj komunikatu „Nie zapisano — sprawdź nazwę
   i kategorię” i pozostawienia wpisanej nazwy. Zanotuj, że komunikat
   nie rozróżnia obecnie awarii zapisu od błędnego tytułu. Sprawdź, czy
   w bieżącej bibliotece nadal są dwa wcześniejsze ćwiczenia i konspekt.
3. Wyłącz błąd testowy, nie zmieniaj szkicu i kliknij ponownie. Oczekuj
   „Zapisano”, pustego pola nazwy i dokładnie jednego nowego ćwiczenia.
   Otwórz bibliotekę ponownie i sprawdź, czy dołączenie nowej pozycji nie
   zmieniło wcześniej zapisanych pozycji ani konspektu.

Na `38f0580` sprawdzono statycznie dwie ścieżki:
[LocalLibrary.add](../clients/android/app/src/main/kotlin/org/physiotherapy/LocalLibrary.kt)
wywołuje `failWrite` przy wyjątku przed podmianą dokumentu w pamięci
i odświeżeniem indeksu, a
[formularz](../clients/android/app/src/main/kotlin/org/physiotherapy/MainActivity.kt)
czyści nazwę dopiero po powrocie z `add`. Sprawdzenie kolejności wykryło
kontrpróby z przedwczesnym czyszczeniem formularza i z pominięciem
`failWrite`. Nie uruchamiano emulatora, nie wstrzykiwano wyjątku do
Androida i nie potwierdzono działania `AtomicFile` na urządzeniu.
