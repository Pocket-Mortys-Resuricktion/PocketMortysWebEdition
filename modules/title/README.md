# Moduł Title (Pocket Mortys)

Dwa ekrany: `title` (obrazek z przyciskiem Play; Play wchodzi do gry w wymiarze, w którym skończyłeś) i `signup` (zakładanie konta, pokazywane tylko za pierwszym razem: pole nazwy, Play, strzałka wstecz). Przyciski leżą na obrazku i podążają za zmianą rozmiaru okna (`tpos`, `spos`).

Pliki modułu: `title.js` (ekrany) i `title.css`. Uwaga: `title.css` zawiera też **wspólne style przycisków na obrazkach** używanych przez Shop, Storage, Heal i Lab (np. `.hbtn`, `.hg`, `.hflash`). Dlatego jest ładowany przed ich CSS-ami i nie wolno go usuwać ani zmieniać kolejności w `index.html`.

## Jak tego używać

1. Otwórz `modules/title/sandbox.html` (dwuklik, działa z dysku). Cała gra jest załadowana, na dole pasek: preset stanu gracza, przyciski ekranów **Title** i **Account**, **Smoke test** i **State**. Nic się nie zapisuje.
2. Własną wersję pliku wypróbujesz tak: `sandbox.html?src=../../moje/title_nowy.js` (ścieżka względem głównego folderu gry).
3. Gdy wszystko gra, odeślij mi plik. Ja wstawiam go do gry i puszczam testy.

Potrzebujesz całego folderu gry (`shared/`, `js/core.js`, `grafiki/`).

## Kontrakt

Rejestruje ekrany `title`, `signup`. Globalnie wystawia `title tpos signup spos sback sfix sgo play`. Nazwa konta: 3 do 16 znaków `A-Za-z0-9_-`. Nazwa developerska (`DEVNAME` w `shared/data.js`) zakłada konto testowe (`isDevName`, `devAccount`): po jednym Mortym z każdego gatunku, a z gatunków, które można ewoluować (klucz w `EVO`), po `DEVEVN` (10) sztuk.

## Gdzie co jest (szukaj po nazwie)

| Co zmienić | Nazwa |
|---|---|
| Ekran tytułowy, położenie przycisku Play na obrazku | `title()`, `TT`, `tpos()` |
| Ekran konta, pole nazwy, komunikaty błędów | `signup()`, `SU`, `spos()`, `sgo()` |
| Wejście do gry po Play | `play()` |

## Testy

- `node tools/check_modules.js .`: nagłówek i kod zgodne, przyciski używają tylko nazw globalnych, testy Node.
- `node tools/screens_snapshot.js . | diff - tests/screens_baseline.txt`: brak wyjścia = gracz widzi to samo co przedtem.
- `node tools/e2e_menus.js .`: m.in. ekran tytułowy i konto (filtr nazwy, błędy, założenie konta).