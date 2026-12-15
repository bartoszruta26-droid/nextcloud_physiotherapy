# Prototyp Android: biblioteka lokalna

Są dwa warianty Gradle: `admin` i `recipient`. Oba używają natywnych widoków Kotlin i lokalnej biblioteki JSON. SQLite w pamięci jest indeksem lokalnym, nie połączeniem z serwerem.

## Co jest dostępne w prototypie

| Funkcja | Administrator | Odbiorca |
|---|---|---|
| Lista i wyszukiwanie lokalnych ćwiczeń oraz konspektów | Tak | Tak |
| Odczyt szczegółów wybranej pozycji | Tak | Tak |
| Dodanie lokalnego ćwiczenia | Tak | Nie |
| Pobieranie lub import konspektów z serwera, synchronizacja, odtwarzacz | Nie | Nie |

Brak przycisku edycji w wariancie odbiorcy dotyczy wyłącznie lokalnego interfejsu. Nie jest to autoryzacja Nextcloud. Prototyp nie przechowuje dokumentacji medycznej.

## Odbiór wariantu odbiorcy (do wykonania)

1. Na odizolowanym emulatorze otwórz wariant `recipient` z fikcyjną biblioteką przygotowaną przez zestaw testowy. Niczego nie pobieraj z prawdziwego serwera.
2. Przełącz między „Ćwiczenia” a „Konspekty”. Wyszukaj po jednym znanym tytule i otwórz jego szczegóły. Następnie użyj zapytania bez dopasowania i wyczyść je; pełna lista wybranego rodzaju ma wrócić.
3. Sprawdź, że nie ma pola „Nazwa nowego ćwiczenia” ani przycisku „Dodaj ćwiczenie”. Wariant `admin` sprawdź osobno, używając innego fikcyjnego zestawu.
4. Zapisz osobno wynik kompilacji, start aplikacji i przejście każdego kroku. Test kompilacji nie potwierdza wyszukiwania, odczytu ani działania na urządzeniu.

Budowanie z tego katalogu: JDK 17, Android SDK 35 i Gradle 8.9. Uruchom `gradle :app:assembleAdminDebug :app:assembleRecipientDebug`. Debug APK nie jest wydaniem produkcyjnym.
