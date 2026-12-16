# C-05: dwa ćwiczenia z tym samym tytułem w lokalnym edytorze

## Próba do wykonania w izolowanym emulatorze

1. W wariancie `admin` otwórz nową bibliotekę testową, bez konta i serwera.
   W sekcji „Ćwiczenia” dodaj `PRÓBA-RÓWNY-TYTUŁ` z kategorią `fitness`.
2. Dodaj drugi wpis o tym samym tytule z kategorią `gymnastics`.
   Po obu zapisach oczekuj komunikatu „Zapisano”, pustego pola nazwy
   i dwóch osobnych wierszy, a nie podmiany pierwszego wpisu.
3. Wyszukaj wspólny tytuł. Oba wiersze powinny pozostać na liście.
   Przełącz na „Konspekty”: sam zapis ćwiczeń nie dodaje konspektu.
4. Uruchom ponownie ten sam wariant bez czyszczenia danych. Zweryfikuj dwa
   wyniki w „Ćwiczeniach”. W kopii fikcyjnej biblioteki z debugowego emulatora
   sprawdź różne identyfikatory i obie kategorie. Nie odróżniaj zapisów po
   identycznych etykietach interfejsu: ta wersja listy pokazuje tylko tytuły.
   Zapisz wersję emulatora, SHA i wynik każdego kroku.

## Co sprawdzono lokalnie

Przegląd źródła: `add` dopisuje ćwiczenie z nowym identyfikatorem; indeks
ma klucz `(kind,id)`, nie tytuł. W oddzielnym modelu SQLite, z fikcyjnym
JSON po odczycie i schematem indeksu z kodu, potwierdzono cztery właściwości:
dwa wyniki wyszukiwania jednego tytułu, różne identyfikatory, zachowanie obu
kategorii i brak wyników w „Konspektach”. Kontrpróba z unikalnością tytułu
odrzuciła drugi rekord. Nie uruchamiano Androida, TalkBack ani `AtomicFile`;
kroki emulatora pozostają do wykonania.
