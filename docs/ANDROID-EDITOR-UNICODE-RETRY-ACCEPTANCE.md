# Android: ponowny zapis tytułu po przekroczeniu limitu Unicode

Próba C-05 dla wariantu `admin`, w świeżym emulatorze bez konta i serwera.
Używaj wyłącznie fikcyjnej biblioteki. Nie podpisuj ani nie publikuj APK.
To scenariusz uzupełniający [ogólny odbiór edytora](../clients/android/EDITOR-ACCEPTANCE.md).

## Dane próby

Zbuduj dwa teksty w lokalnym edytorze. Pierwszy to 80 powtórzeń pary
`z + U+0307` (litera i znak łączący), drugi to ten sam tekst plus
pojedyncze `x`. Poniższy przykład JS pozwala je wygenerować offline:

```js
const poprawny = "z\u0307".repeat(80);
const zaDlugi = poprawny + "x";
```

Dają odpowiednio 160 i 161 punktów kodowych. Nie zamieniaj pierwszego
ciągu na 80 gotowych liter `ż`; wygląda podobnie, ale ma inną długość.

1. Wybierz kategorię `fitness`, wklej dłuższy wariant i spróbuj zapisać.
   Oczekuj komunikatu „Nie zapisano — sprawdź nazwę i kategorię”.
   Sprawdź, czy formularz nadal zawiera cały szkic i wybraną kategorię,
   a lista nie ma nowego wpisu.
2. Usuń wyłącznie ostatnie `x` i zapisz ponownie, nie wybierając na nowo
   kategorii. Oczekuj „Zapisano”, pustego pola tytułu i dokładnie jednego
   nowego wpisu. Otwórz szczegóły i odnotuj kategorię.
3. Otwórz bibliotekę ponownie bez czyszczenia danych. Zweryfikuj, że
   istnieje jeden nowy wpis, a zapisany tytuł zachował postać z użytym
   znakiem łączącym. Sam wygląd tekstu tego nie potwierdza; porównaj
   znaki z fikcyjnego pliku emulatora, jeśli masz do niego dostęp.

**Sprawdzone lokalnie:** liczba punktów kodowych danych próby i kolejność
wywołań w [walidatorze](../clients/android/app/src/main/kotlin/org/physiotherapy/LibraryTitle.kt)
oraz [obsłudze formularza](../clients/android/app/src/main/kotlin/org/physiotherapy/MainActivity.kt).
Nie uruchamiano emulatora, klawiatury systemowej ani budowy APK.
