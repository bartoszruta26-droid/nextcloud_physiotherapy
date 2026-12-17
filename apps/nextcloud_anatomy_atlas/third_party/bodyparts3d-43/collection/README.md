# BodyParts3D 4.3 – uzupełnienie atlasu

BodyParts3D, © Database Center for Life Science (DBCLS), licensed [CC BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/).

[Źródło i warunki atrybucji](https://github.com/olivercase/body_parts_3d_api/tree/fd527e6f4daf732fd814314d9257df5877b844bc) · [Manifest](manifest.tsv)

2621 oryginalnych plików OBJ uzupełnia 589 wcześniej zaimportowanych identyfikatorów FJ. Razem odpowiadają 3210 siatkom ze wskazanej rewizji. FJ zakończone literą M oznaczają odbicia źródłowe. Identyfikator FMA może mieć więcej niż jedną siatkę. Dane nie obejmują wszystkich struktur ludzkiego ciała.

Każdy wpis w pliku BIN jest osobnym strumieniem gzip bez modyfikacji zawartości OBJ. Kolumny offset i length wskazują początek od zera oraz długość w bajtach. Serwer odczytuje jeden wpis, rozpakowuje go przez PHP zlib i porównuje jego SHA-256 z identyfikatorem obiektu Git LFS. Manifest zawiera również rozmiar przed kompresją, liczby wierzchołków i trójkątów oraz ścieżkę źródłową.

Grupy są orientacyjne i wynikają ze słów kluczowych w nazwach angielskich. Obiekty bez dopasowania trafiają do grupy „Pozostałe”. Podział nie przeszedł walidacji anatomicznej. Przed redystrybucją zachowaj licencję i atrybucję.

Z katalogu repozytorium uruchom `node tests/bodyparts-collection.test.cjs` i `php tests/BodyPartsCollectionTest.php`. W tym katalogu sprawdź pliki poleceniem `sha256sum -c SHA256SUMS`.
