# Przegląd miniatur z 22 grudnia 2026

Pozycje 1–100 pochodzą z RSS. Pozycje 101–193 pochodzą z podglądów 14 sekcji Pilates. Pozycje 194–197 pochodzą z okładek tablic. Pozycja 194 to wyposażenie. Pozycje 198–343 pochodzą z widżetów czterech tablic. Pozycje 326 i 327 mają różne identyfikatory i identyczne miniatury. Sekcja źródłowa nie gwarantuje obecności sprzętu w kadrze. Nazwy i podgrupy są propozycjami na podstawie pojedynczych ujęć. Nie potwierdzają przebiegu ruchu, liczby ćwiczeń w zestawie ani przydatności terapeutycznej.

## Import lokalny z pliku pinów

Po rozpakowaniu kopii konta wybierz tylko pliki z pinami. Pracuj poza repozytorium. Nie publikuj kopii konta ani plików roboczych.

```sh
python3 /sciezka/do/tools/pin-export.py pins.csv > selected.json
```

Obsługiwane są CSV UTF-8 z nagłówkiem oraz JSON w postaci listy lub obiektu z listą `pins` (opcjonalnie pod `data`). Domyślnie wymagany jest identyfikator jednej z czterech tablic w `board_id` lub `board.id`. Opcja `--names` dopuszcza też nazwy tablic. Opcje `--board "Board ID" --pin "Pin ID" --image "Image URL"` wskazują własne nagłówki. Zachowaj pełne cyfry ID. W wyniku pozostają tylko tablica, ID, zweryfikowany składniowo adres miniatury i puste pola tytułu oraz sekcji.

Kod 1 oznacza błąd lub brak dopasowań. Kod 2 wskazuje na różnice względem historycznych liczebności, brak obrazu lub błędne ID. Sprawdź liczniki, w tym pominięte rekordy excluded. Częściowy wynik można przejrzeć poleceniem `python3 /sciezka/do/tools/pin-sheets.py selected.json review-02`. Zgodność liczebności sama nie dowodzi kompletności.

Próba z czterema widżetami Pinterest objęła 200 rekordów. Pobrano 200 miniatur, w tym 199 różnych obrazów. Wszystkie sumy SHA-256 zgadzały się z katalogiem. 169 identyfikatorów pasowało bezpośrednio, a 31 przez possiblePinId. Zgodność obrazu nie rozstrzyga tożsamości pinu. Format rzeczywistej kopii SendSafely pozostaje do sprawdzenia.

## Kolejka przeglądu historii

Po utworzeniu arkuszy uruchom w katalogu aplikacji:

```sh
python3 tools/pin-queue.py history.json review-01/review.csv kolejka-01
```

Wskaż ten sam plik wejściowy co przy tworzeniu arkuszy. Narzędzie sprawdza kolejność, identyfikatory i nazwy arkuszy. Tworzy nowy katalog lokalny i zapisuje tylko niepuste grupy. Każdy rekord zachowuje numer i nazwę arkusza. Nie dodawaj tych plików do Git.

* new — obejrzyj ilustrację i określ podgrupę.
* unclear — istniejąca pozycja czeka na weryfikację.
* changed — ID jest znane, ale obraz wymaga porównania, np. po zmianie rozdzielczości.
* alias, alias-conflict — możliwe powiązanie z RSS przy zgodnym lub odmiennym obrazie.
* same-image — inne ID z identycznym obrazem. Zachowaj osobny wpis do sprawdzenia.
* known — zgodne ID i obraz, poza grupą „Do weryfikacji”.
* retry — brak poprawnej miniatury (kod zakończenia 2). Uzupełnij brakujące adresy i uruchom `python3 tools/pin-sheets.py kolejka-01/retry.json review-retry`.

W próbie 200 pinów z widżetów rozdzielono 166 znanych, 31 możliwych powiązań RSS oraz 3 wymagające weryfikacji. Nie scalono żadnych identyfikatorów.

## Kontrola importu z czterech tablic

22 grudnia 2026 ponownie pobrano miniatury pozycji 198–343. Wszystkie 146 plików dało się odczytać i miało identyczne SHA-256 jak w pierwszym pobraniu. W całym katalogu są 342 różne obrazy na 343 wpisy. Liczba unikalnych pinów wymaga porównania identyfikatorów RSS z historią API.

W katalogu aplikacji, z ustawioną lokalnie zmienną PINTEREST_ACCESS_TOKEN, użyj Node 18+, Pythona 3 z Pillow oraz curl. Wybierz nowy katalog wynikowy.

```sh
node tools/pinterest-history.mjs > history.json &&
python3 tools/pin-sheets.py history.json review-01
```

Pierwszy etap zwraca kod 2 przy niezgodnych licznikach tablic. Drugi zwraca kod 2 przy brakujących lub nieczytelnych obrazach. Plik review.csv łączy numery na arkuszach JPG z odnośnikami do pinów. Kolumna same_image_as wskazuje wcześniejszy numer identycznego obrazu, a catalogue_image_matches podaje wpisy z tools/pin-images.tsv. Różne rozdzielczości mogą dawać różne sumy. Porównaj oryginały przed połączeniem wpisów. Zachowaj eksport i arkusze lokalnie.

| Nr | Tablica | Podgrupa | Obserwacja i źródło |
|---|---|---|---|
|1|functional-training|Podpory|[Leżenie przodem w poprzek drewnianych belek z nogami uniesionymi nad podłożem](https://www.pinterest.com/pin/e1_AfqPShz_5pPaht_AVoWllXVNcE_QkSytC0OMe75PZPd-GhPlNe1M/)|
|2|functional-training|Podpory|[Podpór przodem z dłońmi na cegłach ułożonych na ziemi](https://www.pinterest.com/pin/e1_AfqPShxT-EwpfQEX76XSY9mX4x8jpkPlAKdSGHajEk8ckUzgMjrl/)|
|3|functional-training|Zwisy|[Zwis oburącz na belce](https://www.pinterest.com/pin/e1_AfqPShycZNGLnDlCUMVpRNlxap_3pv8s-CSli3qXMMY16uPVj5z2/)|
|4|functional-training|Mobilność|[Siad z ugiętymi kolanami i dłońmi opartymi za tułowiem](https://www.pinterest.com/pin/e1_AfqPShzNp81XAvOHtO4qpOavlJ0FrAAeh0fJy3yuaNRB2B3_I6cY/)|
|5|functional-training|Piłka|[Podpór na dłoniach z biodrami wysoko i prostymi nogami opartymi na dużej piłce](https://www.pinterest.com/pin/e1_AfqPShxSrHceUcw9FxcougGFjaRQhzC_sI7osemQ44B-O0UKTSM8/)|
|6|functional-training|Mobilność|[Stanie przodem do ściany z dłońmi przy ścianie na wysokości barków](https://www.pinterest.com/pin/e1_AfqPShzpbpmQXwesytoRAinWG05nRRW1_yzcaKKYdzbr9isCOtyM/)|
|7|functional-training|Piłka|[Podpór na dłoniach z ugiętymi łokciami i biodrami na dużej piłce](https://www.pinterest.com/pin/e1_AfqPShzFT8U6BdE1ENUmPlMW7bG3l6wPIfEaAjyVzPePtjp5w07k/)|
|8|functional-training|Mobilność|[Siad boczny z podparciem na przedramieniu i dłonią na biodrze](https://www.pinterest.com/pin/e1_AfqPShw9px-lgH-a4AvWn4EamXnwPKlCx_Ry0pKcVsKgS12b-Tzd/)|
|9|functional-training|Taśmy|[Podpór na dłoniach z biodrami wysoko i stopami w uchwytach taśm podwieszanych](https://www.pinterest.com/pin/e1_AfqPShzFqImY_Qb7EKC26JRUUbpRDq8nDSOxK7KLrZSbESMW2P7v/)|
|10|functional-training|Piłka|[Leżenie przodem na dużej piłce z dłońmi przy głowie](https://www.pinterest.com/pin/e1_AfqPShz1g-V0OAyNH8BaAoj3KPKjHgpNkMrp_HmXQLj9qjHndZye/)|
|11|functional-training|Sporty walki|[Cios prosty w parach](https://www.pinterest.com/pin/e1_AfqPShxmy4Ww9XNW_P9-8JyVWonl_dSz93igBqZEGB7O6JgBJLQR/)|
|12|functional-training|Sporty walki|[Zapasy z kijem](https://www.pinterest.com/pin/e1_AfqPShzXU3252DgCR4lhoRdZlVJikot4VsLCZqLgyAi_keH129dY/)|
|13|functional-training|Przysiad|[Przysiad z piłką między plecami a ścianą i ramionami w przód](https://www.pinterest.com/pin/e1_AfqPShxNZYZCf2tsUeasVp2qt45Lfq4Wh7d_A71dI8PtHKeAmwI9/)|
|14|functional-training|Piłka|[Spięcie brzucha w leżeniu tyłem z podudziami na piłce i ramionami w przód](https://www.pinterest.com/pin/e1_AfqPShyM2HpMR8kRRkEgMgzjr_0dqvyduOP-FFP4srRjjvFnz7ge/)|
|15|functional-training|Równowaga|[Stanie jednonóż na półkuli z drugą nogą wyprostowaną w przód](https://www.pinterest.com/pin/e1_AfqPShwLlAfroDslNsgCFVkYvVTIZuIn3iCthNHuJS5mMpG4UpYa/)|
|16|functional-training|Teren|[Dwie osoby w przysiadzie z długą belką trzymaną przed sobą](https://www.pinterest.com/pin/e1_AfqPShy_oUPZPkmit8MiezZqa4by2KwiDnvHavwm01TAoCzLzKOf/)|
|17|functional-training|Skoki|[Skok nad drewnianą przeszkodą z kolanami podciągniętymi do tułowia](https://www.pinterest.com/pin/e1_AfqPShxhdokE-T3uS9m271eppilzppA3R770kq_I_tyvoUFhjO4e/)|
|18|functional-training|Stabilizacja|[Leżenie bokiem z uniesionymi prostymi nogami i dłonią przy głowie](https://www.pinterest.com/pin/e1_AfqPShzB-lJ1C1zB1CnWpYpFPbKk7TzYxPhO4GBxLxVkEPASJcJt/)|
|19|functional-training|Sporty walki|[Trening w strojach do sztuk walki przy oponach zamocowanych na ścianie](https://www.pinterest.com/pin/e1_AfqPShw08WIWlyku-ijw1nN3RYu3mmtJrrCHWViSBtihRjslC5RG/)|
|20|functional-training|Piłka|[Deska z podudziami na piłce](https://www.pinterest.com/pin/e1_AfqPShwMgTfQrhYTybIehMzzBbpQ93mlftGWMyO_O8GexquWoLKp/)|
|21|functional-training|Piłka|[Deska na przedramionach na dużej piłce z jednym kolanem przyciągniętym do tułowia](https://www.pinterest.com/pin/e1_AfqPShxFFKJ5Da-I4utG4uqAcvS-xPNW5OtTzFEbRQ6paNZsSOdC/)|
|22|functional-training|Siad|[Siad na małej piłce ze złączonymi stopami i kolanami rozstawionymi na boki](https://www.pinterest.com/pin/e1_AfqPShx5EtbvrXUCLcsI48UX-PwJzKlA_yRsU9pC8hGhHRXwrglR/)|
|23|functional-training|Piłka|[Leżenie tyłem z uniesionymi biodrami i stopami na piłce przy ścianie](https://www.pinterest.com/pin/e1_AfqPShxtsg-JRggyJ3Wf94f7agM9WoHC5CyMF3yYSmz_k3nUinW0/)|
|24|functional-training|Taśmy|[Głęboki przysiad w rozkroku z jedną ręką na uchwycie taśmy podwieszanej](https://www.pinterest.com/pin/e1_AfqPShxUmJDI-Wxmgo1LKVI-rjKA2SXFqTTtJL4NkPXyonq2vsip/)|
|25|functional-training|Podpory|[Deska na hantlach ze stopami na dwóch podkładkach ślizgowych](https://www.pinterest.com/pin/e1_AfqPShwBMH7gHJp_G3znxo1-cjhNJh4VkZeDvisDoZ8naePefz6Q/)|
|26|joga|Wykroki|[Niski wykrok z odchyleniem tułowia i dłońmi na podłożu za biodrami](https://www.pinterest.com/pin/e1_AfqPShziYSIi2JEWi-fZhis9134t0r8JLupeDe8cXlVDpIFhEoys/)|
|27|joga|Podpory|[Podpór bokiem na dłoni i kolanie z przeciwnym ramieniem nad głową](https://www.pinterest.com/pin/e1_AfqPShxAddGqqKbRi66uROfDVVkC3FlgeyDPZwMA8npqea3uxXFF/)|
|28|joga|Odwrócone|[Podparcie na barkach z biodrami nad podłożem i nogami uniesionymi po skosie](https://www.pinterest.com/pin/e1_AfqPShzW3J7f9MS3ndRVVKsGFOSQm2R04fbXL_R-h7E21CFt6B4o/)|
|29|joga|Klęk|[Sięganie w przód w klęku](https://www.pinterest.com/pin/e1_AfqPShwQCt9XhNa_1tbLPlktjr_Y-Jfo9Rx3EeaVpbcayfw3aZYp/)|
|30|joga|Pozycje stojące|[Szeroki przysiad przy ścianie](https://www.pinterest.com/pin/e1_AfqPShyYBVUVJ1H65EpctIgQiLBTfQ1ziHS4G6XHHAvPXcBwY9KF/)|
|31|joga|Pozycje siedzące|[Siad na piętach z dłońmi opartymi na udach](https://www.pinterest.com/pin/e1_AfqPShwpJE7G_B-ua8wq224jTzeUWMEX2g4eCKJHTArFlu1emOqr/)|
|32|joga|Równowaga|[Balans na palcach stóp z głęboko ugiętymi kolanami i ramionami w przód](https://www.pinterest.com/pin/e1_AfqPShz2MViK99_fnYUpDh-be9AFdNyD7pnhQc95wyvXiBnPmuCP/)|
|33|joga|Równowaga|[Stanie jednonóż w pochyleniu z hantlami w dłoniach i piłką pod kolanem uniesionej nogi](https://www.pinterest.com/pin/e1_AfqPShwQMERke1lZ-7KSxoCSdlx6UeZagVDFs3H3YEj02aQdFBFE/)|
|34|joga|Pozycje siedzące|[Szeroki rozkrok w siadzie](https://www.pinterest.com/pin/e1_AfqPShyh85n8TiGJPZhUqA6fucQBkFRMQ5xsTdR4bAKrxSzIwPnG/)|
|35|joga|Wygięcia|[Wyprost tułowia z podporu na dłoniach](https://www.pinterest.com/pin/e1_AfqPShxFp2aaL507VkF9M7TmJE41sH9Rtmt2fe9GMCmv7K1aGFZB/)|
|36|joga|Podpory|[Pies z głową w dół z uniesioną nogą](https://www.pinterest.com/pin/e1_AfqPShxh_ZxZFk-ioo8mtEFmeLp3Slqk3mf8gphXYbtQJu3pQRa7/)|
|37|joga|Podpory|[Pies z głową w dół](https://www.pinterest.com/pin/e1_AfqPShzIcIM-Yu7sQJqG7bGxB5sEsBA5D2rcC9V2oPbTSvPJj10w/)|
|38|joga|Równowaga|[Siad z jedną stopą na podłodze i chwytem drugiej, uniesionej stopy](https://www.pinterest.com/pin/e1_AfqPShxqThCmn9TC2sEr9ptkUmKPXS30Kgna4TcMvHvthRggMAnd/)|
|39|joga|Pozycje stojące|[Skłon w przód ze stopami na podwyższeniu i dłońmi na macie](https://www.pinterest.com/pin/e1_AfqPShxJU2D1RHQfx24SoPOq_QjkXzC_Y40ZwqdwQqx0g2UZSDZz/)|
|40|joga|Leżenie|[Leżenie przodem z ugiętymi kolanami i chwytem stopy nad głową](https://www.pinterest.com/pin/e1_AfqPShw9FE3X3DKp_IUnRtequPq36RHuE3QCyPDkSOhAAifu3bdd/)|
|41|joga|Równowaga|[Głęboki przysiad ze skrętem, jedną dłonią na podłożu i drugą ręką w górze](https://www.pinterest.com/pin/e1_AfqPShx2ojO-_0Uw3QnhCTw0g2GOWVwRFm8qVIyRiGOm6vLa5uYT/)|
|42|joga|Leżenie|[Dwa warianty leżenia przodem z nogami uniesionymi pionowo lub po skosie](https://www.pinterest.com/pin/e1_AfqPShyvTTyfLfQkybw86HqQHqsb6OoMvBtmq_ugshd9N-QFcKR6/)|
|43|joga|Pozycje stojące|[Skłon w przód z dłońmi na macie i stopami na klocku](https://www.pinterest.com/pin/e1_AfqPShz9httDe7FLAqkLJ91_ue3natOVIsxr495Fye8Q_uRMr9CZ/)|
|44|joga|Klęk|[Siad na piętach ze skrzyżowanymi przedramionami przed klatką piersiową](https://www.pinterest.com/pin/e1_AfqPShx_iDiYDfG1Olz8FGYPijYjvSsAXKSgdAcCwRWfPDjWHAM9/)|
|45|joga|Pozycje siedzące|[Siad skrzyżny na trawie z dłońmi na kolanach](https://www.pinterest.com/pin/e1_AfqPShzHwoUm3t4EB0ENoKqzugDkj8kuZNwr-O56K4hv0ZFYC4d1/)|
|46|joga|Wygięcia|[Pozycja wielbłąda – wygięcie w klęku z dłońmi na piętach](https://www.pinterest.com/pin/e1_AfqPShwpj6zCdf35jdQXMGS3phFTQHzldn1_hVGQ57EFkoDeG_E9/)|
|47|joga|Podpory|[Podpór boczny na dłoni i kolanie z chwytem uniesionej stopy za głową](https://www.pinterest.com/pin/e1_AfqPShzpAGF_kRTIJGcXSDICb4HBZXrftXRoMMNZ_Gdf3-CH_LO9/)|
|48|joga|Równowaga|[Stanie na ugiętej nodze z drugą nogą opartą na balustradzie i dłonią na biodrze](https://www.pinterest.com/pin/e1_AfqPShz2brsvNIk0HF55NZ2i7Jk9xgc7u2QzlrhHwh9bARvXNyoP/)|
|49|joga|Wykroki|[Wykrok z rotacją tułowia](https://www.pinterest.com/pin/e1_AfqPShytHay-HWEec9c1M2tofgR9LuW7pabKamscdCSpHGXYDllK/)|
|50|joga|Odwrócone|[Pług z szeroko rozstawionymi nogami i dłońmi przy stopach](https://www.pinterest.com/pin/e1_AfqPShxmpjC8HSTe1UqWj98Y0UTmvRggw6ni501tvAre2D9AASUq/)|
|51|pilates|Mata|[Leżenie tyłem z wałkiem pod miednicą i nogami uniesionymi po skosie](https://www.pinterest.com/pin/e1_AfqPShyjDn_h6sTqYb147hQ6l9W8jX_iSwcQJsVrYdj3U5uEEQMt/)|
|52|pilates|Mata|[Podpór przodem na dłoniach i palcach stóp z piłką między kolanami](https://www.pinterest.com/pin/e1_AfqPShz2JvBSwjlx0F1XeQD6qLNKm8MHcgr_ehX4vvPDU30jtd-t/)|
|53|pilates|Mata|[Podpór na dłoniach i jednej stopie z drugą nogą ugiętą i uniesioną w tył](https://www.pinterest.com/pin/e1_AfqPShzZG0RPWqxXmT1TXciFOAeNwNh17zByHIEAt3PpJlNhIX04/)|
|54|pilates|Reformer|[Seria wykroków na reformerze według podpisu ilustracji](https://www.pinterest.com/pin/e1_AfqPShxenoD-8sPv50uX8WJ-wMADEMoEa_sxwr2V7Ya9nuN6r46y/)|
|55|pilates|Mata|[Szeroki przysiad z pochyleniem tułowia w bok i ramieniem w górze](https://www.pinterest.com/pin/e1_AfqPShy0newKiogdgAqLnsiUJwbldczguXKacshfCEDY7sGcT9ns/)|
|56|pilates|Mata|[Podpór bokiem na dłoni z drugą dłonią za głową i ugiętymi nogami](https://www.pinterest.com/pin/e1_AfqPShznaVAtnVSDcfkyUnpgWf_D3n51j6TPHbVtN68WjQIURp50/)|
|57|pilates|Reformer|[Stanie przy reformerze z jedną stopą na wózku i uchwytem linki w dłoni](https://www.pinterest.com/pin/e1_AfqPShxkjTt13-G9o-F_cdRtPDeRsa3CIPIhsiHXYk3IKTYdZF8l/)|
|58|pilates|Mata|[Podpór tyłem z biodrami w górze i jedną nogą pionowo, z obciążnikami na kostkach](https://www.pinterest.com/pin/e1_AfqPShyz3pUcmwCFttfRsaH_SCK_tVgbQuN7ZA3J2KnyNHZvAI3_/)|
|59|pilates|Reformer|[Podpór bokiem na wózku](https://www.pinterest.com/pin/e1_AfqPShxWeO3CsJoONG7UdJjqTKoRCIs0cGYHxrlLuuGW1PST0fwk/)|
|60|pilates|Barre|[Stanie przy krześle z nogą odwiedzioną w bok i hantlem nad głową](https://www.pinterest.com/pin/e1_AfqPShz70cMqz-ni_4vuJgPdghmHxzKVA7_ym1iGPvjYU1AmZau6/)|
|61|pilates|Hantle|[Most biodrowy z jedną stopą na podwyższeniu i obciążeniem na biodrach](https://www.pinterest.com/pin/e1_AfqPShzBeSvUjoLPyMrgP2VCOWuBt-XemXlESCmh3mCIYvRkdt_s/)|
|62|pilates|Mata|[Leżenie bokiem z prostą nogą uniesioną przeciw oporowi taśmy na udach](https://www.pinterest.com/pin/e1_AfqPShwt1aTaQZ_87bgKJsTg0L_CiR4HoEnJ8Njz1Ow8lV2QMpm3/)|
|63|pilates|Mata|[Stanie jednonóż z kolanem uniesionym na wysokość biodra przy krążkach ślizgowych](https://www.pinterest.com/pin/e1_AfqPShxgU2nKzHXe1iA5JDqQCa5zOZu8Q7aPQpjEoMMdLHtQKWCG/)|
|64|pilates|Mała piłka|[Spięcie brzucha z prostymi nogami w górze i małą piłką między podudziami](https://www.pinterest.com/pin/e1_AfqPShw37IAs96FAZbUT4CvdNFFXfIwRF67vVeMVQokjYYrabEJx/)|
|65|pilates|Mata|[Podpór bokiem na dłoni z piłką między udami i drugą dłonią za głową](https://www.pinterest.com/pin/e1_AfqPShylsfiRGFgoWvEpIE3AzS1cQk0_12B-ZxCJNvkuUpouhPeO/)|
|66|pilates|Reformer|[Klęk na wózku reformera z przedramionami na skrzyni](https://www.pinterest.com/pin/e1_AfqPShyS90NiB1VNG2ywE59pYPRH8ctI1J4ScGipzBmC-sHNpnxw/)|
|67|pilates|Reformer|[Porównanie deski na macie i reformerze](https://www.pinterest.com/pin/e1_AfqPShxjiA9e0BcSkSzKdYis81gn_4LTyi7cIwLU7-nYavf9Fahk/)|
|68|pilates|Mała piłka|[Klęk wysoki z małą piłką trzymaną przed klatką piersiową](https://www.pinterest.com/pin/e1_AfqPShwIAwYkzzFdyaxt0TCmxVugTaPmMLeR7b1nkoc931K5mMQE/)|
|69|pilates|Reformer|[Klęk przy reformerze z linkami](https://www.pinterest.com/pin/e1_AfqPShxwnwONvWlP5rxl8HMsNGGGljk-j6RwTuzSHeZ9AWaxgL2s/)|
|70|pilates|HIIT|[Uniesienie kolana z pracą ramion](https://www.pinterest.com/pin/e1_AfqPShxLYBpSbnmMQPFkMUfWVuK8V3ktuX1kdiWPcRhtZ-lfbm8h/)|
|71|pilates|Reformer|[Podpór na jednej dłoni ze stopami na drążku reformera i piłką w drugiej dłoni](https://www.pinterest.com/pin/e1_AfqPShwQUhvmGUGj5YreqHFcdHSzxfdQIxhQUd64276q5fj0c8FK/)|
|72|pilates|Hantle|[Uniesienie kolana z hantlami](https://www.pinterest.com/pin/e1_AfqPShz1iV_3iWUojPenQBJNdSboND34lQh2KYW3gktXaDNoizFg/)|
|73|pilates|Mata|[Pochylenie tułowia w staniu jednonóż z drugą nogą w tył i hantlami przy tułowiu](https://www.pinterest.com/pin/e1_AfqPShyVMcFplUHGTdNJC44CDwGrmszY3KLczeGXbT5sQhANir6k/)|
|74|pilates|Mata|[Leżenie tyłem z uniesionymi łopatkami, podudziami poziomo i taśmą przy stopach](https://www.pinterest.com/pin/e1_AfqPShwVQtFSTT-wf_GvB275N_MTKt5bhmU7JuOaYawFs0FbhVMZ/)|
|75|pilates|Ring|[Podpór na przedramieniu i kolanie na reformerze z drugą nogą wyprostowaną w bok](https://www.pinterest.com/pin/e1_AfqPShxdfIiC2XrknFvdEvpJal3fAPmi2ek6FdMXP2VCLTBBeyug/)|
|76|qigong|Ruchy ramion|[Szeroki przysiad z dłońmi przed klatką piersiową i łokciami na boki](https://www.pinterest.com/pin/e1_AfqPShx2jnGE9GqgPoa9mUZ3W8Ze72xgv1QEtWVPcuMKjRtjWO3O/)|
|77|qigong|Wygięcia|[Odchylenie tułowia w szerokim rozkroku z jednym ramieniem skierowanym w górę](https://www.pinterest.com/pin/e1_AfqPShytZKTvlKHjz3bfc9KJ7T93l8E8MtT0pqAXdFd9lZzxWHsz/)|
|78|qigong|Siad|[Siad na stopniu z ugiętymi kolanami i dłońmi po bokach nóg](https://www.pinterest.com/pin/e1_AfqPShzc46hP4qW3liIIJ2GcN51aB7XU-A_4IroKCeE6sxaRmsH_/)|
|79|qigong|Rotacja|[Skręt tułowia w rozkroku z jednym ramieniem w przód i drugim w tył](https://www.pinterest.com/pin/e1_AfqPShy8k8somz7KpDsU61p3X6sK3v5A98HGzd4_pd7bDwbj3UdD/)|
|80|qigong|Ruchy ramion|[Stanie tyłem w rozkroku z ramionami na wysokości barków](https://www.pinterest.com/pin/e1_AfqPShy5iCmF-kQCQtVNv2REz36qlBfREzD0HZ87MPQOCrd9tRd1/)|
|81|qigong|Siad|[Siad na murku z jedną nogą wyprostowaną w przód i ramionami przed klatką](https://www.pinterest.com/pin/e1_AfqPShyGj0X-D09FrinBt_uSbEKq2rsUitO3BMWeMvrOaN2KKPUw/)|
|82|qigong|Skłony|[Pochylenie tułowia na ugiętych nogach z ramionami wyciągniętymi za plecy](https://www.pinterest.com/pin/e1_AfqPShygeub99OxDARv5FwdLPG7pu_F79_0HxOD200qAFWGEuTT1/)|
|83|qigong|Skłony|[Szeroki przysiad z pochyleniem tułowia i wyciągnięciem obu rąk w przód](https://www.pinterest.com/pin/e1_AfqPShw-F1vA6w8h0sOP-kRf953FrufE001lyCtwtZDCq5-sAHC5/)|
|84|qigong|Automasaż|[Stanie bokiem z ugiętymi łokciami i dłońmi przy policzkach](https://www.pinterest.com/pin/e1_AfqPShx-DPIho1IlN36c6tYX7ZWEO4vR6ZiRJBmwuhyKXfMW98j9/)|
|85|qigong|Postawa|[Stanie bokiem z ramionami wzdłuż tułowia i głową odchyloną w tył](https://www.pinterest.com/pin/e1_AfqPShztpRvxyh37Z6Edh2cwkR-pm2wR2P1ZWCMA7YZzDGjTcS7I/)|
|86|qigong|Przenoszenie ciężaru|[Przeniesienie ciężaru na ugiętą nogę z rękami przed tułowiem](https://www.pinterest.com/pin/e1_AfqPShxzZjl9N-U4O4gwI0_qwkpwSdXUqMIGZyE5ESD48Sw-EYZJ/)|
|87|qigong|Przenoszenie ciężaru|[Skrzyżne ustawienie nóg na ugiętych kolanach z ramionami rozłożonymi łukiem](https://www.pinterest.com/pin/e1_AfqPShx_JUdm-4VnQSSujRwLisjnfBjUlpgabk1gwmplnD9t2vmA/)|
|88|qigong|Ruchy ramion|[Stanie w rozkroku z łokciami przy tułowiu i przedramionami skierowanymi na boki](https://www.pinterest.com/pin/e1_AfqPShwXR1vgUAaiOeVtwm2GHr1p6yCBIVuCmKkBxbfJzEa-Gqn4/)|
|89|qigong|Wygięcia|[Wykrok z odchyleniem tułowia i dłońmi nad głową](https://www.pinterest.com/pin/e1_AfqPShyUp14kfcpShRn-JwmMmPMe6mvpFi06m4ZwkeWf_G1VQqz-/)|
|90|qigong|Postawa|[Stanie bokiem nad wodą z ramionami opuszczonymi wzdłuż tułowia](https://www.pinterest.com/pin/e1_AfqPShyoKWcG7CIIliub5-B2B5gFuLOsmoEC63w6hd00ccjKfCrz/)|
|91|qigong|Ruchy ramion|[Stanie ze stopami blisko siebie, łokciami rozstawionymi i dłońmi w górze](https://www.pinterest.com/pin/e1_AfqPShz03d9e598yVWumDhjXgR-O49twpYZdajek46nZd-K8sv0b/)|
|92|qigong|Skłony|[Skłon tułowia w przód z opuszczoną głową i dłońmi przy stopach](https://www.pinterest.com/pin/e1_AfqPShztvN9-uj-raz6EmrN9j7cw9hAQweypwxCVv-lRVy6m_EPt/)|
|93|qigong|Przenoszenie ciężaru|[Stanie w wykroku z tułowiem ustawionym bokiem i rękami opuszczonymi](https://www.pinterest.com/pin/e1_AfqPShxZuimwK__IHDwv_CveL8hQzTb-4ZDatL0ZEimEt6qCS3Gn/)|
|94|qigong|Klęk|[Klęk wysoki z rękami wzdłuż tułowia i głową odchyloną w tył](https://www.pinterest.com/pin/e1_AfqPShyNuQT2R6DNQ-3LomHQNTHi_zA4YjIAOdH0EoBYCwDBBBMj/)|
|95|qigong|Oddech|[Złączenie dłoni pod brodą z łokciami skierowanymi na boki](https://www.pinterest.com/pin/e1_AfqPShynAxiwSfNiV3QRmLNlnKJQw6Ptt5kuv2lhaItvZp85O73m/)|
|96|qigong|Siad|[Siad na murku z obiema nogami wyprostowanymi w przód i dłońmi na udach](https://www.pinterest.com/pin/e1_AfqPShzp3T1qHHWRdRjXYizVLTUJUx2PDWNhs1gDG5X5xxP57Am5/)|
|97|qigong|Ruchy ramion|[Wykrok z ramionami uniesionymi nad głowę](https://www.pinterest.com/pin/e1_AfqPShwXZ6j0MfdKI00wIT0jAeX7nD7FZoP2yZhjcvBmdNGBChvO/)|
|98|qigong|Siad|[Siad na ławce z jedną stopą na siedzisku i kolanem odwiedzionym w bok](https://www.pinterest.com/pin/e1_AfqPShxd_Ql8NbN-gEPTiRnGlUNltYQyWie4kOvfpTHxxxAzxjw0/)|
|99|qigong|Automasaż|[Stanie tyłem z dłońmi złączonymi za plecami na wysokości lędźwi](https://www.pinterest.com/pin/e1_AfqPShwOlGnEUpMJI1YoJcDEiKyQ7-pjoDy92BGKpNSAZC8Rx2Qo/)|
|100|qigong|Ruchy ramion|[Stanie w wykroku z otwartymi dłońmi skierowanymi w przód](https://www.pinterest.com/pin/e1_AfqPShx9lSuPk7JCbw9LXOKIL4Jwyl5hw6Hmv4atl5_iwvO6jpHM/)|
|101|pilates|Reformer|[Leżenie bokiem na wózku z ugiętą nogą w pasku i piłką przy kolanie](https://www.pinterest.com/pin/750764200428155690/)|
|102|pilates|Reformer|[Klęk z wysunięciem ramion w przód](https://www.pinterest.com/pin/750764200428155674/)|
|103|pilates|Reformer|[Pochylenie tułowia na reformerze z wyprostowanymi ramionami i wysoko ustawionymi biodrami](https://www.pinterest.com/pin/750764200428155672/)|
|104|pilates|Reformer|[Wykrok na reformerze z ramionami w przód](https://www.pinterest.com/pin/750764200428155670/)|
|105|pilates|Reformer|[Podpór bokiem na skrzyni z jedną nogą poziomo i ramieniem uniesionym w górę](https://www.pinterest.com/pin/750764200428155661/)|
|106|pilates|Reformer|[Leżenie tyłem na reformerze z ugiętymi kolanami i ramionami pionowo](https://www.pinterest.com/pin/750764200428155652/)|
|107|pilates|Reformer|[Skłon boczny z dłonią na drążku reformera i drugą ręką nad głową](https://www.pinterest.com/pin/750764200428155643/)|
|108|pilates|Reformer|[Siad z ugiętymi nogami na wózku i uchwytem linki przy tułowiu](https://www.pinterest.com/pin/750764200428155637/)|
|109|pilates|Reformer|[Sięganie do drążka w klęku jednonóż](https://www.pinterest.com/pin/750764200428155631/)|
|110|pilates|Ring 2|[Wygięcie w tył w klęku z grzbietem podpartym na kole](https://www.pinterest.com/pin/750764200420237624/)|
|111|pilates|Pad slider|[Podpór na przedramionach z szeroko rozstawionymi kolanami na podkładkach](https://www.pinterest.com/pin/750764200420237656/)|
|112|pilates|Pad slider|[Stanie z dwoma krążkami ślizgowymi trzymanymi na różnych wysokościach](https://www.pinterest.com/pin/750764200420134352/)|
|113|pilates|Pad slider|[Podpór tyłem z dłońmi na krążkach i biodrami nad matą](https://www.pinterest.com/pin/750764200420134351/)|
|114|pilates|Pad slider|[Podpór na dłoniach z biodrami wysoko i stopami na krążkach ślizgowych](https://www.pinterest.com/pin/750764200420134349/)|
|115|pilates|Pad slider|[Pompka na kolanach z dłońmi na krążkach ślizgowych](https://www.pinterest.com/pin/750764200420134344/)|
|116|pilates|Pad slider|[Wykrok z tylną stopą na ślizgaczu](https://www.pinterest.com/pin/750764200420134339/)|
|117|pilates|Pad slider|[Most biodrowy z obiema stopami na ręczniku i ramionami rozłożonymi na boki](https://www.pinterest.com/pin/750764200420134326/)|
|118|pilates|Pad slider|[Siad podparty z wysuniętą nogą](https://www.pinterest.com/pin/750764200420134313/)|
|119|pilates|Pad slider|[Przyklęk z przednią stopą na krążku ślizgowym i hantlami przy barkach](https://www.pinterest.com/pin/750764200420134308/)|
|120|pilates|Pad slider|[Przysiad w rozkroku na krążkach](https://www.pinterest.com/pin/750764200420134304/)|
|121|pilates|BOSU|[Głęboki przysiad na odwróconej półkuli BOSU z obciążeniem przy klatce piersiowej](https://www.pinterest.com/pin/750764200420076080/)|
|122|pilates|BOSU|[Wykrok z przednią stopą na odwróconej półkuli BOSU i ramionami w górze](https://www.pinterest.com/pin/750764200420076078/)|
|123|pilates|Klocek|[Klęk podparty z kolanem na klocku](https://www.pinterest.com/pin/750764200420063339/)|
|124|pilates|Klocek|[Zestaw podporów i wykroków z klockami](https://www.pinterest.com/pin/750764200420062759/)|
|125|pilates|Klocek|[Leżenie tyłem z ramieniem na klocku i hantlem w dłoni przy zgiętym łokciu](https://www.pinterest.com/pin/750764200420062732/)|
|126|pilates|Klocek|[Leżenie przodem z klockiem w wyciągniętych dłoniach](https://www.pinterest.com/pin/750764200420062730/)|
|127|pilates|Klocek|[Spięcie tułowia z klockiem między udami](https://www.pinterest.com/pin/750764200420062728/)|
|128|pilates|Klocek|[Stanie jednonóż z klockiem na uniesionym udzie i dłonią przy ścianie](https://www.pinterest.com/pin/750764200420062727/)|
|129|pilates|Klocek|[Podpór na dłoniach z jedną stopą na klocku i drugim kolanem pod tułowiem](https://www.pinterest.com/pin/750764200420062723/)|
|130|pilates|No|[Klęk wysoki na macie z obiema rękami wyprostowanymi nad głową](https://www.pinterest.com/pin/750764200428155699/)|
|131|pilates|No|[Podparcie na przedramieniu z obiema nogami uniesionymi i ręką nad głową](https://www.pinterest.com/pin/750764200428155695/)|
|132|pilates|No|[Podpór przodem na hantlach z kolanem przyciągniętym do ramienia](https://www.pinterest.com/pin/750764200428153414/)|
|133|pilates|No|[Podpór tyłem na dłoniach i jednej stopie z biodrami w górze i drugą nogą ugiętą](https://www.pinterest.com/pin/750764200424722137/)|
|134|pilates|No|[Podpór bokiem na dłoni i kolanie z drugą nogą w bok i ramieniem nad głową](https://www.pinterest.com/pin/750764200423583652/)|
|135|pilates|Roller|[Most biodrowy z jedną stopą na wałku, drugą nogą wyprostowaną i hantlami przy barkach](https://www.pinterest.com/pin/750764200420134436/)|
|136|pilates|Roller|[Most na jednej nodze z wałkiem pod plecami i hantlami nad klatką piersiową](https://www.pinterest.com/pin/750764200420134434/)|
|137|pilates|Roller|[Nogi pionowo w leżeniu z podparciem na wałku](https://www.pinterest.com/pin/750764200420134432/)|
|138|pilates|Roller|[Siad skrzyżny na macie z wałkiem trzymanym w obu dłoniach](https://www.pinterest.com/pin/750764200420134428/)|
|139|pilates|Roller|[Leżenie tyłem z wałkiem pod miednicą i obciążeniem w rękach za głową](https://www.pinterest.com/pin/750764200420134422/)|
|140|pilates|Roller|[Most na jednej nodze z drugą nogą wyprostowaną po skosie i obciążeniem nad klatką](https://www.pinterest.com/pin/750764200420134418/)|
|141|pilates|Roller|[Leżenie tyłem z wałkiem pod miednicą i obiema nogami ugiętymi w górze](https://www.pinterest.com/pin/750764200420134415/)|
|142|pilates|Roller|[Dwa warianty mostu biodrowego ze stopami na wałku i różnym ustawieniem ramion](https://www.pinterest.com/pin/750764200420134410/)|
|143|pilates|Roller|[Nożyce nad wałkiem pod miednicą](https://www.pinterest.com/pin/750764200420134404/)|
|144|pilates|Roller|[Niski wykrok z tylnym podudziem na wałku i przedramionami na przednim udzie](https://www.pinterest.com/pin/750764200420134403/)|
|145|pilates|Kij|[Skłon boczny z kijem w siadzie rozkrocznym](https://www.pinterest.com/pin/750764200420062546/)|
|146|pilates|Kij|[Skręt w szerokim skłonie z kijem](https://www.pinterest.com/pin/750764200420062543/)|
|147|pilates|Taśma|[Siad boczny z taśmą i uniesieniem ręki](https://www.pinterest.com/pin/750764200428153466/)|
|148|pilates|Taśma|[Leżenie bokiem na przedramieniu z kolanami rozchylonymi i stopami razem](https://www.pinterest.com/pin/750764200423583704/)|
|149|pilates|Taśma|[Rozciąganie taśmy za plecami](https://www.pinterest.com/pin/750764200420124085/)|
|150|pilates|Taśma|[Leżenie tyłem ze stopami na ścianie i taśmą rozpiętą między dłońmi a stopami](https://www.pinterest.com/pin/750764200420124084/)|
|151|pilates|Taśma|[Skłon biodrowy z taśmą nad kolanami](https://www.pinterest.com/pin/750764200420062808/)|
|152|pilates|Taśma|[Stanie tyłem z łokciami na wysokości barków i taśmą wokół nadgarstków](https://www.pinterest.com/pin/750764200420062781/)|
|153|pilates|Taśma|[Most biodrowy z taśmą](https://www.pinterest.com/pin/750764200420062687/)|
|154|pilates|Taśma|[Leżenie tyłem z wyprostowanymi nogami i napiętą taśmą w dłoniach nad klatką piersiową](https://www.pinterest.com/pin/750764200420062533/)|
|155|pilates|Ring|[Leżenie tyłem z biodrami nad matą i obręczą między uniesionymi stopami](https://www.pinterest.com/pin/750764200428155693/)|
|156|pilates|Ring|[Stanie jednonóż z tułowiem pochylonym w przód i obręczą opartą na wózku reformera](https://www.pinterest.com/pin/750764200428155676/)|
|157|pilates|Ring|[Siad skrzyżny z obręczą z boku i taśmą trzymaną w dłoniach](https://www.pinterest.com/pin/750764200420062511/)|
|158|pilates|Ring|[Leżenie przodem z ramionami wyciągniętymi przed głowę i dłońmi na obręczy](https://www.pinterest.com/pin/750764200420062508/)|
|159|pilates|Ring|[Obręcz w dłoniach nad klatką piersiową](https://www.pinterest.com/pin/750764200420062504/)|
|160|pilates|Ring|[Klęk wysoki z obręczą przed sobą](https://www.pinterest.com/pin/750764200420062503/)|
|161|pilates|Ring|[Leżenie tyłem z rozchylonymi kolanami i obręczą przy stopach](https://www.pinterest.com/pin/750764200420062502/)|
|162|pilates|Ring|[Leżenie tyłem ze stopami na macie i obręczą między kolanami](https://www.pinterest.com/pin/750764200420062496/)|
|163|pilates|Duża piłka|[Siad na dużej piłce z dłońmi za głową i łokciami na boki](https://www.pinterest.com/pin/750764200420237613/)|
|164|pilates|Duża piłka|[Balans w skulonej pozycji z dłońmi i kolanami na dużej piłce](https://www.pinterest.com/pin/750764200420134364/)|
|165|pilates|Duża piłka|[Podparcie na barkach z nogami wyprostowanymi po skosie i stopami na piłce przy ścianie](https://www.pinterest.com/pin/750764200420124061/)|
|166|pilates|Duża piłka|[Most z barkami na piłce i uniesieniem ręki](https://www.pinterest.com/pin/750764200420124059/)|
|167|pilates|Duża piłka|[Leżenie przodem na piłce z nogami uniesionymi i rękami wyciągniętymi do podłoża](https://www.pinterest.com/pin/750764200420124058/)|
|168|pilates|Duża piłka|[Siad podparty ze stopami na piłce](https://www.pinterest.com/pin/750764200420124057/)|
|169|pilates|Duża piłka|[Most z plecami na piłce i dłońmi za głową](https://www.pinterest.com/pin/750764200420124056/)|
|170|pilates|Duża piłka|[Klęk wysoki z dłońmi na piłce](https://www.pinterest.com/pin/750764200420124048/)|
|171|pilates|Duża piłka|[Zestaw ośmiu ćwiczeń z dużą piłką – podpory, mosty i ćwiczenia tułowia](https://www.pinterest.com/pin/750764200420124045/)|
|172|pilates|Hantle|[Most jednonóż z hantlem nad klatką](https://www.pinterest.com/pin/750764200420086176/)|
|173|pilates|Hantle|[Klęk podparty z wyprostem przeciwległej nogi i ręki trzymającej hantel](https://www.pinterest.com/pin/750764200420085841/)|
|174|pilates|Hantle|[Leżenie tyłem z jedną nogą wyprostowaną, drugą ugiętą i rękami wzdłuż tułowia](https://www.pinterest.com/pin/750764200420085831/)|
|175|pilates|Hantle|[Uniesienie tułowia z hantlami i podparciem na wałku](https://www.pinterest.com/pin/750764200420062628/)|
|176|pilates|Hantle|[Leżenie bokiem na przedramieniu z górnym kolanem ugiętym i hantlem nad barkiem](https://www.pinterest.com/pin/750764200420062419/)|
|177|pilates|Hantle|[Przyciąganie kolana w podporze z hantlami](https://www.pinterest.com/pin/750764200420062417/)|
|178|pilates|Hantle|[Stanie w szerokim rozkroku z hantlami opuszczonymi przed udami](https://www.pinterest.com/pin/750764200420062412/)|
|179|pilates|Skrzynia|[Podpór bokiem przy skrzyni reformera z piłką w uniesionej dłoni](https://www.pinterest.com/pin/750764200428155646/)|
|180|pilates|Skrzynia|[Siad na beczce Pilates z uniesionymi kolanami i rękami opartymi za tułowiem](https://www.pinterest.com/pin/750764200419997946/)|
|181|pilates|Skrzynia|[Stanie przy drabince z drugą nogą ugiętą w tył i stopą na beczce Pilates](https://www.pinterest.com/pin/750764200419997945/)|
|182|pilates|Skrzynia|[Skłon boczny na beczce z ramieniem nad głową](https://www.pinterest.com/pin/750764200419997944/)|
|183|pilates|Skrzynia|[Stanie przy przyrządzie Pilates z uniesioną stopą](https://www.pinterest.com/pin/750764200419997943/)|
|184|pilates|Skrzynia|[Wygięcie w tył na beczce Pilates](https://www.pinterest.com/pin/750764200419997942/)|
|185|pilates|Skrzynia|[Stanie bokiem przy beczce Pilates z jedną wyprostowaną nogą opartą na łuku](https://www.pinterest.com/pin/750764200419997939/)|
|186|pilates|Skrzynia|[Siad na beczce Pilates z prostymi nogami opartymi na szczeblu i dłońmi przy biodrach](https://www.pinterest.com/pin/750764200419997932/)|
|187|pilates|Skrzynia|[Stanie przy krześle Pilates z uniesionym kolanem i dłońmi za głową](https://www.pinterest.com/pin/750764200419997930/)|
|188|pilates|Mała piłka|[Klęk podparty z ugiętymi łokciami i małą piłką przytrzymywaną pod uniesionym udem](https://www.pinterest.com/pin/750764200428155689/)|
|189|pilates|Mała piłka|[Siad podparty z prostymi nogami uniesionymi i małą piłką między podudziami](https://www.pinterest.com/pin/750764200428155630/)|
|190|pilates|Mała piłka|[Klęk podparty z piłką pod brzuchem i ugiętą nogą w górze](https://www.pinterest.com/pin/750764200428155621/)|
|191|pilates|Mała piłka|[Wykrok boczny z pochyleniem tułowia i piłką przy ugiętej nodze](https://www.pinterest.com/pin/750764200428155612/)|
|192|pilates|Mała piłka|[Szeroki przysiad z piłką nad głową i jedną piętą uniesioną](https://www.pinterest.com/pin/750764200426702784/)|
|193|pilates|Mała piłka|[Podpór bokiem na przedramieniu z piłką między ugiętymi nogami i dłonią za głową](https://www.pinterest.com/pin/750764200424935679/)|
|194|functional-training|Sprzęt|[Wyciąg linowy do siłowni domowej – sprzęt, bez demonstracji ruchu](https://www.pinterest.com/pin/750764200398903804/)|
|195|joga|Leżenie|[Leżenie przodem z wyciągniętymi ramionami i przedramionami opartymi na klockach](https://www.pinterest.com/pin/750764200420083445/)|
|196|pilates|Mata|[Leżenie tyłem z barkami i jedną stopą na osobnych podwyższeniach oraz drugą nogą pionowo](https://www.pinterest.com/pin/750764200419989992/)|
|197|qigong|Ruchy ramion|[Stanie ze stopami blisko siebie i ramionami rozłożonymi na boki – sekwencja QiGong](https://www.pinterest.com/pin/750764200419986739/)|
|198|functional-training|Mobilność|[Leżenie przodem z rozłożonymi rękami i ugiętą nogą](https://www.pinterest.com/pin/750764200424666708/)|
|199|functional-training|Mobilność|[Odchylenie tułowia w klęku wysokim z rękami wzdłuż ciała](https://www.pinterest.com/pin/750764200424379868/)|
|200|functional-training|Podpory|[Klęk podparty – krążenia bioder według podpisu](https://www.pinterest.com/pin/750764200424379866/)|
|201|functional-training|Podpory|[Klęk z rękami szeroko na podłodze](https://www.pinterest.com/pin/750764200424379862/)|
|202|functional-training|Siad|[Siad ze złączonymi stopami i wałkiem pod stopami](https://www.pinterest.com/pin/750764200424379860/)|
|203|functional-training|Siła|[Szeroki rozkrok z obciążeniem nad głową](https://www.pinterest.com/pin/750764200424032609/)|
|204|functional-training|Do weryfikacji|[Zdjęcie w sukni i szpilkach – brak widocznego ćwiczenia](https://www.pinterest.com/pin/750764200424032600/)|
|205|functional-training|Podpory|[Podpór na dłoniach z kolanem przyciągniętym do ramienia po tej samej stronie](https://www.pinterest.com/pin/750764200424032553/)|
|206|functional-training|Równowaga|[Deska z obiema dłońmi na płaskiej stronie odwróconej półkuli BOSU](https://www.pinterest.com/pin/750764200423915571/)|
|207|functional-training|Taśmy|[Podparcie bokiem z wyciągiem nad głową](https://www.pinterest.com/pin/750764200423743379/)|
|208|functional-training|Podpory|[Klęk podparty z dłońmi pod barkami](https://www.pinterest.com/pin/750764200423672180/)|
|209|functional-training|Stabilizacja|[Most biodrowy z uniesioną ugiętą nogą](https://www.pinterest.com/pin/750764200423672173/)|
|210|functional-training|Piłka|[Siad podparty z jedną stopą na piłce i drugą nogą wyprostowaną po skosie w górę](https://www.pinterest.com/pin/750764200423670587/)|
|211|functional-training|Mobilność|[Rotacja bioder w siadzie podpartym przy basenie](https://www.pinterest.com/pin/750764200423247572/)|
|212|functional-training|Piłka|[Siad na małej piłce ze złączonymi stopami i dłońmi przy barkach](https://www.pinterest.com/pin/750764200423247561/)|
|213|functional-training|Mobilność|[Klęk przy ścianie z dłońmi złączonymi za plecami i łokciami na boki](https://www.pinterest.com/pin/750764200422472920/)|
|214|functional-training|Mobilność|[Unoszenie rąk w siadzie tyłem do kamery](https://www.pinterest.com/pin/750764200422472914/)|
|215|functional-training|Podpory|[Podpór na poręczach przyrządu](https://www.pinterest.com/pin/750764200422143184/)|
|216|functional-training|Równowaga|[Zabawy dzieci w kołyskach i na piłce](https://www.pinterest.com/pin/750764200422054228/)|
|217|functional-training|Równowaga|[Stanie na dysku sensorycznym](https://www.pinterest.com/pin/750764200422054221/)|
|218|functional-training|Stabilizacja|[Podpór tyłem na dłoniach i stopach z ugiętymi kolanami i uniesioną miednicą](https://www.pinterest.com/pin/750764200421818771/)|
|219|functional-training|Mobilność|[Stanie z kijem za barkami](https://www.pinterest.com/pin/750764200420385005/)|
|220|functional-training|Siad|[Siad rozkroczny przy klockach – praca bioder](https://www.pinterest.com/pin/750764200420361873/)|
|221|functional-training|Piłka|[Uniesienie nogi w leżeniu bokiem na piłce](https://www.pinterest.com/pin/750764200420312543/)|
|222|functional-training|Piłka|[Podparcie pleców na piłce ze stopami na ławce](https://www.pinterest.com/pin/750764200420312542/)|
|223|functional-training|Siła|[Pozycja pochylona na urządzeniu treningowym](https://www.pinterest.com/pin/750764200420312510/)|
|224|functional-training|Piłka|[Leżenie na plecach z piłką pod tułowiem i nogami w górze](https://www.pinterest.com/pin/750764200420281290/)|
|225|functional-training|Piłka|[Podpór tyłem na ławce ze stopami na piłce](https://www.pinterest.com/pin/750764200420281285/)|
|226|functional-training|Piłka|[Utrzymanie piłki między rękami a nogami w leżeniu](https://www.pinterest.com/pin/750764200420281282/)|
|227|functional-training|Piłka|[Deska z dłońmi na dużej piłce](https://www.pinterest.com/pin/750764200420281280/)|
|228|functional-training|Piłka|[Leżenie z nogami pionowo i piłką przy ścianie](https://www.pinterest.com/pin/750764200420281279/)|
|229|functional-training|Piłka|[Deska na przedramionach z podudziami na piłce](https://www.pinterest.com/pin/750764200420281278/)|
|230|functional-training|Piłka|[Podpór na dłoniach z nogami na piłce](https://www.pinterest.com/pin/750764200420281277/)|
|231|functional-training|Piłka|[Stanie w rozkroku nad piłką z łokciami na boki](https://www.pinterest.com/pin/750764200420281275/)|
|232|functional-training|Piłka|[Unoszenie bioder w podporze ze stopami na piłce](https://www.pinterest.com/pin/750764200420281274/)|
|233|functional-training|Piłka|[Podpór ze stopami na piłce i wysoko uniesioną miednicą](https://www.pinterest.com/pin/750764200420281273/)|
|234|functional-training|Piłka|[Podpór boczny między ławką a piłką](https://www.pinterest.com/pin/750764200420281272/)|
|235|functional-training|Piłka|[Klęk z tułowiem pochylonym w przód i przedramionami na dużej piłce](https://www.pinterest.com/pin/750764200420272790/)|
|236|functional-training|Piłka|[Podparcie przedramion na piłce z uniesionymi stopami](https://www.pinterest.com/pin/750764200420272789/)|
|237|functional-training|Piłka|[Podparcie grzbietu na piłce z obciążeniem nad klatką](https://www.pinterest.com/pin/750764200420272787/)|
|238|joga|Podpory|[Klęk podparty ze stopą na małej piłce](https://www.pinterest.com/pin/750764200424379856/)|
|239|joga|Podpory|[Podpór na stopach i dłoniach z biodrami wysoko i klatką piersiową blisko podłogi](https://www.pinterest.com/pin/750764200421833532/)|
|240|joga|Leżenie|[Leżenie tyłem z nogami pionowo w górze](https://www.pinterest.com/pin/750764200421821365/)|
|241|joga|Pozycje stojące|[Szeroki rozkrok z ramionami przed sobą](https://www.pinterest.com/pin/750764200421821364/)|
|242|joga|Klęk|[Klęk z odwiedzioną nogą i chwytem tylnej stopy](https://www.pinterest.com/pin/750764200421821363/)|
|243|joga|Podpory|[Niski podpór z ugiętymi łokciami](https://www.pinterest.com/pin/750764200421597149/)|
|244|joga|Podpory|[Podpór na jednej dłoni z otwarciem klatki](https://www.pinterest.com/pin/750764200421580286/)|
|245|joga|Leżenie|[Przyciąganie kolana z drugą nogą w pionie](https://www.pinterest.com/pin/750764200421580284/)|
|246|joga|Wygięcia|[Uniesienie klatki w leżeniu z wałkiem pod tułowiem](https://www.pinterest.com/pin/750764200421580283/)|
|247|joga|Klęk|[Siad na piętach z dłońmi przy mostku](https://www.pinterest.com/pin/750764200421580282/)|
|248|joga|Wygięcia|[Mostek na palcach stóp](https://www.pinterest.com/pin/750764200421580281/)|
|249|joga|Pozycje stojące|[Skłon w rozkroku z rękami na podłodze](https://www.pinterest.com/pin/750764200421580280/)|
|250|joga|Równowaga|[Siad równoważny z prostymi nogami w górze](https://www.pinterest.com/pin/750764200421580245/)|
|251|joga|Klęk|[Odchylenie tułowia w klęku jednonóż z drugą nogą opartą na kanapie i dłonią na podłodze](https://www.pinterest.com/pin/750764200421580244/)|
|252|joga|Podpory|[Wysoka deska nad jeziorem](https://www.pinterest.com/pin/750764200421580243/)|
|253|joga|Wygięcia|[Łuk tułowia w niskiej pozycji na trawie](https://www.pinterest.com/pin/750764200421580241/)|
|254|joga|Wykroki|[Klęk jednonóż z wyprostowaną przednią nogą](https://www.pinterest.com/pin/750764200421580240/)|
|255|joga|Klęk|[Siad na piętach na macie](https://www.pinterest.com/pin/750764200421580239/)|
|256|joga|Równowaga|[Drzewo z dłońmi nad głową](https://www.pinterest.com/pin/750764200421580238/)|
|257|joga|Pozycje stojące|[Skłon w rozkroku z dłońmi na macie](https://www.pinterest.com/pin/750764200421580237/)|
|258|joga|Wygięcia|[Mostek na piasku z jedną nogą w górze](https://www.pinterest.com/pin/750764200421580236/)|
|259|joga|Wykroki|[Głęboki wykrok z chwytem tylnej stopy za głową](https://www.pinterest.com/pin/750764200421580235/)|
|260|joga|Pozycje siedzące|[Siad skrzyżny z otwartymi ramionami](https://www.pinterest.com/pin/750764200421580234/)|
|261|joga|Pozycje siedzące|[Siad z ugiętymi kolanami, dłońmi przy biodrach i głową odchyloną w tył](https://www.pinterest.com/pin/750764200421580233/)|
|262|joga|Równowaga|[Stanie na jednej nodze ze skłonem i skrętem](https://www.pinterest.com/pin/750764200421580232/)|
|263|joga|Wygięcia|[Wygięcie w tył na trawie z podparciem na przedramionach i stopach](https://www.pinterest.com/pin/750764200421580230/)|
|264|joga|Podpory|[Pies z głową w dół na leśnej ścieżce](https://www.pinterest.com/pin/750764200421580229/)|
|265|joga|Klęk|[Siad na piętach z dłońmi złączonymi nad jeziorem](https://www.pinterest.com/pin/750764200421550654/)|
|266|joga|Równowaga|[Balans na rękach z podparciem na klockach](https://www.pinterest.com/pin/750764200421550653/)|
|267|joga|Klęk|[Odgięcie w niskim wykroku z tylnym kolanem na macie i ramieniem nad głową](https://www.pinterest.com/pin/750764200421550652/)|
|268|joga|Równowaga|[Siad z uniesionymi nogami i chwytem stopy](https://www.pinterest.com/pin/750764200421550651/)|
|269|joga|Podpory|[Skręt w niskim podporze z ramieniem pionowo](https://www.pinterest.com/pin/750764200421514580/)|
|270|joga|Odwrócone|[Balans na przedramionach z jedną nogą pionowo i drugą opuszczoną po skosie](https://www.pinterest.com/pin/750764200421514578/)|
|271|joga|Podpory|[Uniesienie tułowia na dłoniach z nogami na macie](https://www.pinterest.com/pin/750764200421514577/)|
|272|joga|Wygięcia|[Łuk boczny w podporze na jednej dłoni](https://www.pinterest.com/pin/750764200421514576/)|
|273|joga|Odwrócone|[Pozycja odwrócona na przedramionach ze stopami na kole do jogi](https://www.pinterest.com/pin/750764200421362572/)|
|274|joga|Wykroki|[Głęboki wykrok z rękami nad głową](https://www.pinterest.com/pin/750764200421362571/)|
|275|joga|Klęk|[Skłon boczny w klęku z ręką nad głową](https://www.pinterest.com/pin/750764200421362566/)|
|276|joga|Wygięcia|[Odchylenie w klęku z dłonią na podłodze](https://www.pinterest.com/pin/750764200421362564/)|
|277|joga|Wykroki|[Odgięcie w wykroku przy jeziorze](https://www.pinterest.com/pin/750764200421362562/)|
|278|joga|Sekwencje|[Trzy etapy skrętu w niskim wykroku](https://www.pinterest.com/pin/750764200421362561/)|
|279|joga|Wykroki|[Wygięcie w tył w wykroku nad jeziorem](https://www.pinterest.com/pin/750764200421362560/)|
|280|joga|Wykroki|[Wysoki wykrok z ramionami w górze](https://www.pinterest.com/pin/750764200421362558/)|
|281|joga|Klęk|[Skłon w klęku z ramionami na podłodze](https://www.pinterest.com/pin/750764200421362556/)|
|282|joga|Równowaga|[Stanie na jednej nodze z chwytem stopy za plecami](https://www.pinterest.com/pin/750764200421362555/)|
|283|joga|Pozycje siedzące|[Siad ze złączonymi stopami i dłońmi przed sobą](https://www.pinterest.com/pin/750764200421191576/)|
|284|pilates|Mata|[Klęk podparty z udem uniesionym w tył i kolanem zgiętym pod kątem prostym](https://www.pinterest.com/pin/750764200428155701/)|
|285|pilates|Reformer|[Stanie z pochyleniem i tylną stopą na wózku](https://www.pinterest.com/pin/750764200428155604/)|
|286|pilates|Ring|[Plan sesji na reformerze z obręczą według podpisu](https://www.pinterest.com/pin/750764200428155601/)|
|287|pilates|Reformer|[Most na wózku z jedną nogą w pionie](https://www.pinterest.com/pin/750764200428155596/)|
|288|pilates|Mała piłka|[Leżenie tyłem z jedną nogą wyprostowaną po skosie i piłką przytrzymywaną dłonią przy ugiętej nodze](https://www.pinterest.com/pin/750764200424935674/)|
|289|pilates|Mata|[Wyprost nogi w klęku na przedramionach](https://www.pinterest.com/pin/750764200424722119/)|
|290|pilates|Hantle|[Most ze stopami na podwyższeniu i hantlami nad klatką](https://www.pinterest.com/pin/750764200424722115/)|
|291|pilates|Reformer|[Leżenie bokiem na reformerze z podparciem na przedramieniu i piłką między udami](https://www.pinterest.com/pin/750764200423861876/)|
|292|pilates|Mała piłka|[Stanie z jedną stopą na piłce](https://www.pinterest.com/pin/750764200423788224/)|
|293|pilates|Mała piłka|[Skłon z piłką między kolanami](https://www.pinterest.com/pin/750764200423783368/)|
|294|pilates|Reformer|[Most biodrowy na reformerze z górną częścią pleców na skrzyni i stopami na drążku](https://www.pinterest.com/pin/750764200423743389/)|
|295|pilates|Reformer|[Uniesienie nogi po skosie w leżeniu na wózku](https://www.pinterest.com/pin/750764200423743387/)|
|296|qigong|Ruchy ramion|[Stanie z ramionami rozłożonymi na boki – dzień pierwszy](https://www.pinterest.com/pin/750764200421511797/)|
|297|qigong|Ruchy ramion|[Asymetryczne ustawienie dłoni przed tułowiem w ogrodzie](https://www.pinterest.com/pin/750764200421462313/)|
|298|qigong|Ruchy ramion|[Stanie bokiem z rękami wyciągniętymi do przodu](https://www.pinterest.com/pin/750764200420254326/)|
|299|qigong|Równowaga|[Stanie jednonóż z kolanem uniesionym przed tułów i zaokrąglonymi ramionami](https://www.pinterest.com/pin/750764200420254324/)|
|300|qigong|Postawa|[Stanie tyłem w rozkroku na tarasie](https://www.pinterest.com/pin/750764200420254323/)|
|301|qigong|Równowaga|[Stanie na jednej nodze ze zgięciem drugiej z tyłu](https://www.pinterest.com/pin/750764200420254321/)|
|302|qigong|Skłony|[Skłon do jednej nogi w rozkroku](https://www.pinterest.com/pin/750764200420254319/)|
|303|qigong|Ruchy ramion|[Rozłożenie ramion na wysokości barków w rozkroku](https://www.pinterest.com/pin/750764200420239285/)|
|304|qigong|Przenoszenie ciężaru|[Wykrok z rękami skierowanymi do przodu](https://www.pinterest.com/pin/750764200420239282/)|
|305|qigong|Ruchy ramion|[Opuszczenie ramion po skosie w widoku od tyłu](https://www.pinterest.com/pin/750764200420239281/)|
|306|qigong|Ruchy ramion|[Ramiona przed klatką w szerokim staniu tyłem](https://www.pinterest.com/pin/750764200420239280/)|
|307|qigong|Postawa|[Stanie bokiem przy balustradzie z rękami przy ciele](https://www.pinterest.com/pin/750764200420239279/)|
|308|qigong|Postawa|[Rozkrok z dłońmi przed podbrzuszem](https://www.pinterest.com/pin/750764200420239277/)|
|309|qigong|Skłony|[Głęboki skłon z dłońmi na ziemi](https://www.pinterest.com/pin/750764200420239276/)|
|310|qigong|Równowaga|[Uniesienie ugiętej nogi przy balustradzie](https://www.pinterest.com/pin/750764200420239274/)|
|311|qigong|Przenoszenie ciężaru|[Szeroki wykrok z dłońmi przed twarzą](https://www.pinterest.com/pin/750764200420239272/)|
|312|qigong|Postawa|[Swobodne stanie na tle drewnianych drzwi](https://www.pinterest.com/pin/750764200420237372/)|
|313|qigong|Ruchy ramion|[Dłonie jedna nad drugą przed brzuchem](https://www.pinterest.com/pin/750764200420237367/)|
|314|qigong|Równowaga|[Stanie jednonóż z kolanem na wysokości biodra i jedną dłonią przy twarzy](https://www.pinterest.com/pin/750764200420237362/)|
|315|qigong|Ruchy ramion|[Jedno ramię w bok i drugie za plecami](https://www.pinterest.com/pin/750764200420237349/)|
|316|qigong|Postawa|[Rozkrok nad morzem – odległy kadr](https://www.pinterest.com/pin/750764200420212571/)|
|317|qigong|Postawa|[Stanie na piasku z rękami wzdłuż tułowia](https://www.pinterest.com/pin/750764200420212568/)|
|318|qigong|Postawa|[Rozkrok na ugiętych kolanach przy brzegu](https://www.pinterest.com/pin/750764200420212366/)|
|319|qigong|Postawa|[Stanie przodem z opuszczonymi rękami na plaży](https://www.pinterest.com/pin/750764200420212352/)|
|320|qigong|Postawa|[Stanie na piasku z dłońmi przy udach](https://www.pinterest.com/pin/750764200420212255/)|
|321|qigong|Postawa|[Wąskie ustawienie stóp na tle fal](https://www.pinterest.com/pin/750764200420212245/)|
|322|qigong|Przenoszenie ciężaru|[Pozycja wykroczna przy wodzie – daleki plan](https://www.pinterest.com/pin/750764200420141847/)|
|323|qigong|Przenoszenie ciężaru|[Szeroki krok na linii brzegu](https://www.pinterest.com/pin/750764200420141389/)|
|324|qigong|Postawa|[Stanie ze stopami blisko siebie przy wodzie](https://www.pinterest.com/pin/750764200420139336/)|
|325|qigong|Postawa|[Niska pozycja jeźdźca na piasku](https://www.pinterest.com/pin/750764200420139314/)|
|326|qigong|Postawa|[Ugięcie kolan w rozkroku na tle fal](https://www.pinterest.com/pin/750764200420139291/)|
|327|qigong|Postawa|[Ugięcie kolan na plaży – miniatura identyczna z pozycją 326](https://www.pinterest.com/pin/750764200420139053/)|
|328|qigong|Postawa|[Szerokie ustawienie nóg na słonecznej plaży](https://www.pinterest.com/pin/750764200420138998/)|
|329|qigong|Postawa|[Półprzysiad z rękami blisko ud przy morzu](https://www.pinterest.com/pin/750764200420138717/)|
|330|qigong|Postawa|[Wyprostowana pozycja przodem w rozkroku na plaży](https://www.pinterest.com/pin/750764200420135641/)|
|331|qigong|Postawa|[Stanie ze złączonymi nogami i rękami z przodu](https://www.pinterest.com/pin/750764200420135630/)|
|332|qigong|Rotacja|[Skręt z ramionami ustawionymi łukiem](https://www.pinterest.com/pin/750764200420134159/)|
|333|qigong|Siad|[Siad w rozkroku z dłońmi przed brzuchem](https://www.pinterest.com/pin/750764200419997445/)|
|334|qigong|Przenoszenie ciężaru|[Niski przysiad boczny z drugą nogą wyprostowaną](https://www.pinterest.com/pin/750764200419997444/)|
|335|qigong|Siad|[Siad na krześle z uniesionym kolanem i jedną ręką wyciągniętą w przód](https://www.pinterest.com/pin/750764200419997443/)|
|336|qigong|Skłony|[Skłon w szerokim rozkroku na tarasie](https://www.pinterest.com/pin/750764200419997442/)|
|337|qigong|Ruchy ramion|[Stanie bokiem z pionowo ustawionymi dłońmi](https://www.pinterest.com/pin/750764200419997441/)|
|338|qigong|Równowaga|[Stanie jednonóż z tułowiem pochylonym w przód, rękami przed sobą i drugą nogą w tył](https://www.pinterest.com/pin/750764200419997440/)|
|339|qigong|Wygięcia|[Odchylenie głowy i tułowia z rękami za plecami](https://www.pinterest.com/pin/750764200419997439/)|
|340|qigong|Postawa|[Zbliżenie ustawienia stóp – reszta sylwetki poza kadrem](https://www.pinterest.com/pin/750764200419997438/)|
|341|qigong|Ruchy ramion|[Dłonie przy twarzy w pozycji stojącej](https://www.pinterest.com/pin/750764200419997437/)|
|342|qigong|Do weryfikacji|[Stanie z zamkniętymi oczami nad wodą – materiał o złości, ruch nieczytelny](https://www.pinterest.com/pin/750764200419997435/)|
|343|qigong|Do weryfikacji|[Pochylenie z opuszczonymi rękami – materiał o napięciu górnej części pleców](https://www.pinterest.com/pin/750764200419997434/)|

## Pozycja 171 – osiem ćwiczeń z dużą piłką

[Plansza źródłowa](https://www.pinterest.com/pin/750764200420124045/) zawiera osiem par ujęć. Numery poniżej oznaczają elementy jednej planszy. Nie zwiększają liczby pinów.

| Element | Obserwacja |
|---|---|
| 171.1 | Podpór przodem z podudziami na piłce i przyciągnięciem obu kolan |
| 171.2 | Most biodrowy z przytoczeniem piłki piętami |
| 171.3 | Most jednonóż z przetoczeniem piłki stopą nogi podporowej |
| 171.4 | Przekazanie piłki między dłońmi a stopami w leżeniu tyłem |
| 171.5 | Podpór z nogami na piłce i przeniesieniem jednej nogi za drugą |
| 171.6 | Skłon boczny z tułowiem opartym na piłce |
| 171.7 | Wyprost tułowia w leżeniu przodem na piłce |
| 171.8 | Wyprost przeciwległej ręki i nogi z brzuchem na piłce |
