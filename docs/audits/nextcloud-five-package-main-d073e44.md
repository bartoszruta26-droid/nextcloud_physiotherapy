# Odbiór paczek Nextcloud po scaleniu #629

- Źródło: `main`, pełny SHA `d073e44b97b35cf2be836f407b06be25252f046c`.
- [Zadanie pakowania](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/50779507355/job/156701970474) odczytało ten SHA po checkout i potwierdziło strukturę, identyfikatory oraz zgodność wersji manifestów ze źródłem.
- [ZIP z pięcioma paczkami](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/50779507355/artifacts/17427777651), artefakt `17427777651`, dostępny do 28 grudnia 2026, 11:23 czasu Warszawy.
- SHA-256 zewnętrznego ZIP-a: `6ffe92049f4c94eb794e99a0b528d7d783d7248c8f7113c00b63f45e8d602222`. Porównaj po pobraniu za pomocą `sha256sum POBRANY_PLIK.zip`.

Po rozpakowaniu ZIP-a do osobnego, pustego katalogu sprawdź, czy `SOURCE_SHA` odpowiada pełnemu SHA powyżej, a następnie uruchom w tym katalogu `sha256sum -c SHA256SUMS`. Log budowy wykazuje wynik OK dla każdego archiwum:

- `nextcloud_physiotherapy.tar.gz`
- `nextcloud_patients.tar.gz`
- `nextcloud_dicomplus.tar.gz`
- `nextcloud_anatomy_atlas.tar.gz`
- `nextcloud_exercise_atlas.tar.gz`

To paczki kandydujące, nie potwierdzenie instalacji. Wcześniejsza próba SQLite dla PR-a #629 dotyczyła innego przebiegu i artefaktu; nie przypisuj jej temu ZIP-owi. Nie wykazano instalacji tych bajtów na Nextcloud 27.1.11 ani na serwerze użytkownika.
