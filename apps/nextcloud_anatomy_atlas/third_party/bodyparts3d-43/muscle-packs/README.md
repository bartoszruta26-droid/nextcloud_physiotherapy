# BodyParts3D 4.3 – mięśnie i struktury towarzyszące

BodyParts3D, © Database Center for Life Science (DBCLS), licensed [CC-BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/).

[Źródło](https://github.com/olivercase/body_parts_3d_api/tree/fd527e6f4daf732fd814314d9257df5877b844bc) · [Manifest 150 obiektów](manifest.tsv) · [Sumy kontrolne GLB](SHA256SUMS)

Pliki OBJ przekształcono w Blenderze 4.3.2 do GLB, przeliczając milimetry na metry i zmieniając oś pionową z Z na Y. Zachowano wspólny początek układu i liczbę trójkątów. Przy wczytywaniu uwzględnij skalę węzłów. Pochodne zachowują licencję CC BY-SA 2.1 JP.

| Serie | Zakres |
|---|---|
| 01–03 | Mięśnie stopy i części mięśni palucha |
| 04–06 | Podudzie, okolica kolana i tylna grupa uda |
| 07–09 | Przywodziciele, okolica biodra, pasmo biodrowo-piszczelowe i wybrane mięśnie stopy |
| 10–12 | Ręka, kciuk i przedramię |
| 13–15 | Klatka piersiowa, grzbiet oraz mięśnie dłoniowy długi i nawrotny czworoboczny |

Każda seria obejmuje 10 obiektów. Serię 13 podzielono na pliki 13-1.glb do 13-10.glb. Kolumna pack podaje nazwę pliku bez rozszerzenia. Pole part to unikalny identyfikator FJ i nazwa węzła. Końcówka M oznacza odbicie w źródle (75 obiektów). Nie łącz obiektów wyłącznie po FMA, gdyż modele mięśni międzyżebrowych mogą współdzielić ten identyfikator. Niektóre obiekty przedstawiają grupy mięśni lub części mięśni.

Kontrola z katalogu repozytorium poleceniem `node tests/bodyparts-packs.test.cjs`. Materiał edukacyjny bez walidacji klinicznej.
