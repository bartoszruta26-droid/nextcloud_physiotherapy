# Jak rozpoznać przerwany zapis zestawu paczek Nextcloud

Skrypt `scripts/package-nextcloud.sh` buduje i sprawdza pięć archiwów w katalogu tymczasowym. Następnie przenosi je do katalogu wynikowego pojedynczo. Weryfikacja wszystkich pięciu przed przenoszeniem nie oznacza, że cała podmiana jest jedną operacją.

## Potwierdzony scenariusz

W izolowanej próbie na bazie `9304928812ee5ac7a3d8d3822b7fceac6289169b` skrypt wygenerował pięć archiwów z fikcyjnych danych. Przy drugim przebiegu test pozwolił przenieść paczkę Physiotherapy, po czym podstawione polecenie `mv` odrzuciło przeniesienie paczki Patients (kod 74). W katalogu wynikowym znajdowała się nowa paczka Physiotherapy i cztery stare paczki. Skrypt nie wypisał komunikatu `Packages in …`, a katalog tymczasowy został posprzątany. Test nie korzystał z rzeczywistej instancji, instalatora ani danych pacjentów.

Kod pakowania: blob `ac5f60f5a7b65603d31d84aa85c4614ece8d469c`. Kod sprawdzający archiwum: blob `e36979b89cba43fa4dd292c5a591406e412f07ad`.

## Postępowanie po błędzie

1. Nie używaj istniejącego katalogu wynikowego jako zestawu do wdrożenia po niezerowym kodzie zakończenia. To, że wszystkie pliki istnieją lub dają się otworzyć, nie potwierdza wspólnej wersji źródłowej.
2. Po usunięciu przyczyny zbuduj komplet do nowego, pustego katalogu. Poczekaj na prawidłowe zakończenie.
3. Porównaj oczekiwane identyfikatory i sumy wszystkich pięciu archiwów z jednym przebiegiem z określonej rewizji. Zachowaj ostatni zweryfikowany zestaw oddzielnie. Weryfikacja paczek nie zastępuje testu instalacji.
