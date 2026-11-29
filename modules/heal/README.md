# Moduł Heal / Healing Center (Pocket Mortys)

Jeden ekran, `heal` (mapa > Heal): pytanie (przycisk Heal / strzałka wstecz), biały błysk (0,5 s) i obrazek "Done!" z przyciskiem Done.
Leczenie przywraca pełne HP i AP całej kolekcji (drużyna i magazyn), zdejmuje trucizny i paraliż oraz zeruje serię XP (`G.sk`).

Plik: `heal.js` (kod, ekran, teksty). Moduł **nie ma własnego CSS**: przyciski na obrazku (`.hbtn`, `.hg`, `.hflash`) są w `modules/title/title.css`.

## Jak tego używać

1. Otwórz `modules/heal/sandbox.html` (dwuklik). Cała gra jest załadowana, na dole pasek: preset stanu gracza, przyciski ekranów
   (**Healing Center** = pytanie, **After a lost fight** = obudzenie się na obrazku Done), **Smoke test** i **State**. Nic się nie zapisuje.
   Preset "Mid game" ma ranne Morty, więc od razu widać, co leczenie zmienia (zakładka State pokazuje HP przed i po).
2. Własną wersję pliku wypróbujesz tak: `sandbox.html?src=../../moje/heal_nowy.js` (ścieżka względem głównego folderu gry).
3. Gdy wszystko gra, odeślij mi `heal.js` (plus nowe pliki z `grafiki/`). Ja wstawiam go do gry i puszczam testy.

Potrzebujesz całego folderu gry (`shared/`, `js/core.js`, `grafiki/`).

## Kontrakt (nie zmienia się)

Rejestruje ekran `heal` (`Game.screen`). Globalnie wystawia: `healscr hpos hfl hgo hback hdone healAfterLoss`.
**`healAfterLoss()`** woła strona (`modules/map/map.js`, `run()`) po przegranej walce: ustawia ekran `heal` na obrazek Done i woła `WALK.arrive("heal")`.
Sama **nie rysuje ekranu**, robi to `R()` zaraz po niej w `run()`. Stan ekranu (`HPH`, `HB`) zeruje `Game.beforeView`, układ przycisków podpina `Game.relayout` (`hpos`).

## Gdzie co jest w `heal.js` (szukaj po nazwie)

| Co zmienić | Nazwa |
|---|---|
| Obrazki ekranu i położenie przycisków Heal / wstecz / Done | `HL` (`a`, `b`: obrazki; `h_`, `x`, `d`: przyciski; `w`, `h`, `w2`, `h2`: rozmiary) |
| Fazy ekranu (pytanie, błysk, Done) | `HPH` (0, 3, 2), `healscr()` |
| Ułożenie przycisków na obrazku przy zmianie rozmiaru okna | `hpos()` |
| Samo leczenie (co jest resetowane, czas błysku 500 ms) | `hgo()` |
| Wstecz i Done (powrót do mapy) | `hback()`, `hdone()` |
| Obudzenie po przegranej walce | `healAfterLoss()` |

Napis "Done! Your Mortys have been healed to full HP and AP!" jest częścią obrazka `grafiki/screens/HL_b.webp`, nie kodu. Komunikat po przegranej (`You wake up in the healing center…`) jest w `modules/map/map.js` (`run()`).

## Testy

- `node tools/check_modules.js .`: nagłówek i kod zgodne, przyciski używają tylko nazw globalnych, testy Node.
- `node tools/e2e_places.js .`: 38 sprawdzeń w przeglądarce (m.in. leczenie w Healing Center, wejście z mapy; sklep, Lab, portal).
- `node tools/screens_snapshot.js . | diff - tests/screens_baseline.txt`: brak wyjścia = gracz widzi to samo co przedtem.
