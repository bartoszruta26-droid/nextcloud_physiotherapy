# Patients 0.1.0
Podstawowy rejestr demograficzny, nie pełna dokumentacja medyczna. PHP 8.1, NC27.1.11 jako cel. Zainstalować jako osobną aplikację nextcloud_patients. Administrator tworzy grupę physio-clinicians i świadomie przydziela dostęp. Członkowie grupy widzą wyłącznie własne rekordy. Nie używać rzeczywistych danych przed testami ACL, audytem i oceną bezpieczeństwa środowiska; NC27 jest niewspierany standardowo. Brak publicznego udostępniania, offline, integracji DICOM i eksportu. Dane w bazie Nextcloud, nie w lokalnym JSON. Audyt podstawowy, nie pełny system zgodności.
## 0.2.0 — wpisy medyczne (prototyp)
Chronologiczne wpisy wizyty, oceny, postępowania i sprostowania; wpisy nie mają endpointu edycji ani usunięcia. Sprostowanie wskazuje wcześniejszy wpis tego samego pacjenta. Autor operacji pochodzi z sesji i jest rejestrowany w audycie, a czas zapisu z serwera. Dostęp tylko dla właściciela kartoteki w grupie physio-clinicians; archiwalne rekordy tylko do odczytu. Dodawanie zwiększa rewizję kartoteki, konflikt HTTP 409. Brak integracji publicznej, lokalnego cache i eksportu. Nie jest to kompletna dokumentacja zgodna z wymogami prawa: przed wdrożeniem wymagane są walidacja, testy izolacji, retencja, uprawnienia zespołowe, kopie i procedury korekt. Używać danych syntetycznych.

Rozszerzone rodzaje wpisów: wywiad, badanie przedmiotowe, rozpoznanie wpisane przez specjalistę, zalecenia i wynik badania. Filtr dotyczy bieżącej strony, nie całej historii. API zwraca konto autora na podstawie serwerowo zapisanego właściciela wpisu (w obecnym modelu autor jest właścicielem kartoteki); nie stanowi to potwierdzenia tożsamości zawodowej. Brak automatycznego rozpoznawania i brak zmian w uprawnieniach. Dane testowe do czasu walidacji.

## 0.3.0 — wpisy strukturalne
Opcjonalne pola właściwe dla rodzaju wpisu: wywiad (dolegliwość, początek, choroby, leki, alergie, funkcja), badanie (obserwacja, palpacja, ruch, siła, testy), rozpoznanie (ręcznie podany system i kod oraz uzasadnienie), zalecenia, wynik i postępowanie. Serwer odrzuca obce pola, błędne typy i przekroczenia limitów; zachowuje zgodność ze starszymi wpisami bez details. Kod rozpoznania nie jest automatycznie weryfikowany ani generowany. Dane pozostają w prywatnym, chronologicznym wpisie. Do czasu walidacji wyłącznie dane syntetyczne. Zmiana rodzaju niezapisanego wpisu resetuje pola uzupełniające.

Nowy chronologiczny wpis „Pomiar”: nazwa, liczba dziesiętna, jednostka, metoda i opcjonalnie obszar/strona ciała. Zapis zachowuje wartość jako tekst dziesiętny (przecinek normalizowany do kropki), bez automatycznej konwersji jednostek ani interpretacji. Wpisy można filtrować na bieżącej stronie i sprostować jak pozostałe wpisy. Porównywanie trendów wymaga zgodności metody i jednostki; wykresy pełnej historii nie zostały jeszcze wdrożone. Dane syntetyczne do czasu walidacji.

Historia pomiarów: jawny odczyt właściciela z audytem, grupowanie według identycznych parametrów pomiaru, wykres dat i tabela wartości. Wszystkie wpisy są sprawdzane do limitu 1000; po jego przekroczeniu zwracany jest komunikat zamiast niepełnego wykresu. Sprostowane pomiary są konserwatywnie wyłączane, bez automatycznej interpretacji sprostowań. Dane nie są eksportowane ani zapisywane lokalnie. Odbiór integracyjny i kliniczny nadal wymagany.

Przywracanie archiwalnej kartoteki wymaga aktualnej rewizji, właściciela, członkostwa w grupie i jawnego potwierdzenia. Nie zmienia wcześniejszych wpisów. Podgląd własnych operacji dla wybranej kartoteki (50 na stronę), bez treści medycznej w audycie; sam odczyt audytu jest rejestrowany, lecz nie wyświetlany w tym widoku, aby odświeżanie nie przesuwało wyników. Nie jest to pełny audyt bezpieczeństwa. Testy izolacji na rzeczywistej instancji nadal wymagane.

Nowy wpis „Skala funkcjonalna”: ręcznie wprowadzana nazwa i wersja narzędzia, wynik, deklarowane minimum i maksimum, metoda oraz opcjonalny kontekst. Walidacja liczb i zakresu; brak automatycznego naliczania punktów, progów klinicznych lub interpretacji. Nie zawiera licencjonowanych kwestionariuszy. Wersja i zakres wymagają potwierdzenia przez specjalistę. Wpis pozostaje chronologiczny, prywatny i możliwy do sprostowania. Dane syntetyczne do czasu walidacji.

Historia skal funkcjonalnych wykorzystuje istniejący kod grupowania MeasurementHistory, audyt, ochronę dostępu i renderer wykresu. Osobne grupy dla identycznych nazw, wersji, metod, deklarowanych zakresów i kontekstów. Wykres skali używa pełnego zadeklarowanego zakresu, bez interpretacji i bez łączenia różnych wersji. Sprostowane i nieprawidłowe wpisy są pomijane. Limit 1000 wpisów obejmuje oba rodzaje historii.

Historia pomiarów i skal: statystyki opisowe wyłącznie w porównywalnej grupie (liczba, pierwszy i ostatni zapis, różnica, minimum, maksimum, średnia, mediana, odchylenie standardowe próbki). Dla jednego zapisu różnica i odchylenie próbki są nieokreślone. Algorytm aktualizacji średniej i wariancji Welforda; bez progów, interpretacji klinicznej i automatycznych zaleceń.

## Kartoteki 0.4.0

Opcjonalne pola obejmują preferowane imię (100 znaków), język (60 znaków) i kanał kontaktu (telefon, e-mail lub osobiście). Preferencja nie stanowi zgody na kontakt. Filtr na bieżącej stronie rozpoznaje imię formalne i preferowane w obu kolejnościach z nazwiskiem. Dotychczasowe kartoteki pozostają czytelne. Przy aktualizacji przez PUT klient powinien zachować komplet pól, ponieważ brakujące preferencje są zapisywane jako puste.

Historia sprawdza poprawność grup, dat, jednostek, kolejności, zakresów skal i statystyk przed wyświetleniem. Niepełna albo niespójna odpowiedź nie powinna służyć do interpretacji wyników.

## Ograniczenia uprawnień użytkowników

Wymagane są aktywne konto i grupa Nextcloud `physio-clinicians`. Dodatkowe
grupy ograniczają dostęp do własnych kartotek. Nie nadają dostępu do cudzych.

| Dodatkowe grupy | Odczyt | Dopisywanie wpisów i sprostowań | Tworzenie, edycja, archiwizacja i przywracanie kartotek |
|---|---|---|---|
| Brak | Tak | Tak | Tak |
| `physio-patients-documentation` | Tak | Tak | Nie |
| `physio-patients-readonly` lub obie | Tak | Nie | Nie |

Usunięcie grupy ograniczającej może rozszerzyć uprawnienia. Aby odebrać dostęp
do modułu, usuń członkostwo w grupie podstawowej. Przy nadawaniu ograniczonego
dostępu dodaj grupę ograniczającą przed podstawową. API sprawdza uprawnienia
przy każdym żądaniu. Po zmianie grup odśwież stronę, aby uaktualnić formularze.
