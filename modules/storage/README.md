# Moduł Storage (Pocket Mortys)

Ekrany z Rick's Lab: hub (`stohub`), drużyna i magazyn (`storage`), 9 decków A–I z ekranem Edit deck (`decks`) oraz My Team (`myteam`, otwierany z panelu urządzenia).
Tu też: Level Up Seed, wysyłanie do magazynu / do drużyny, zamiana miejsc, ustawianie lidera i ewolucja Mortych.

Pliki modułu: `storage.js` (kod, ekrany, teksty), `storage.css` (lista decków, My Team, pasek ewolucji) i `storage_edit.css` (ekran Edit deck; ładowany do shadow root razem z `modules/battle/battle.css`, nie przez `index.html`). Zasady gry są w `shared/` (nie tutaj).

## Jak tego używać

1. Otwórz `modules/storage/sandbox.html` (dwuklik, działa z dysku). Cała gra jest załadowana, ale na dole jest pasek:
   preset stanu gracza (Mid game / New player / No Mortys / Rich, high level), przyciski ekranów (Hub, Team and storage, Decks, My Team, Evolve),
   **Smoke test** (otwiera każdy ekran na każdym presecie i zgłasza błędy) i **State** (podgląd `G`). Nic się nie zapisuje.
2. Własną wersję pliku wypróbujesz bez ruszania gry: `sandbox.html?src=../../moje/storage_nowy.js` (ścieżka względem głównego folderu gry).
3. Gdy wszystko gra, odeślij mi `storage.js` i/lub `storage.css` (plus nowe pliki z `grafiki/`). Ja wstawiam je do gry i puszczam testy.

Potrzebujesz całego folderu gry: moduł korzysta z `shared/` (silnik, dane, `harness.js`), `js/core.js` (stan gracza `G`, router `view()`, `R()`) i `grafiki/`.

## Kontrakt (nie zmienia się)

Rejestruje ekrany `stohub`, `storage`, `decks`, `myteam` (`Game.screen`). Globalnie wystawia tylko funkcje wołane z przycisków w HTML
(lista w nagłówku `storage.js`; `check_modules.js` pilnuje, że nagłówek zgadza się z `Object.assign(window,{…})`). Przyciski w HTML
nigdy nie ruszają prywatnych zmiennych modułu. Stan ekranów zeruje `Game.beforeView`, układ przycisków podpina `Game.relayout`.

## Gdzie co jest w `storage.js` (szukaj po nazwie)

| Co zmienić | Nazwa |
|---|---|
| Użycie Level Up Seed | `seed()` |
| Wysłanie do magazynu / do drużyny, zamiana, nowy lider | `toBox()`, `toTeam()`, `swp()`, `up()` |
| Ewolucja (wybór Morty'ego, wybór ofiar, potwierdzenie) | `evo()`, `evb()`, `evpick()`, `evtog()`, `evgo()`; stan: `EVH`, `EVS`, `EVC`, `EVX` |
| Hub: położenie i rozmiar przycisków na obrazku | `STH` (współrzędne), `sthpos()`, `sthgo()`, `stohub()` |
| Decki: lista, wybór, Withdraw, powrót | `deckscr()`, `dkdraw()`, `listScr()`, `dkpick()`, `dkw()`, `dkx()` |
| Edit deck: ekran, lista Owned (sort, filtry, szukajka), przyciski | `dke()`, `editScr()`, `drawTb()`, `drawL()`, `drawB()`, `rsel()`, `eclick()`, `eback()` |
| Edit deck: Add, Remove, Release (z potwierdzeniem), Stats | `eadd()`, `erem()`, `askRel()`, `erel()`, `estats()` |
| Decki: ikony typów, głowy Mortych | `DKTI`, `HEAD` |
| Elementy skopiowane z `battle.js` (wiersze, HP, rzadkość, plakietka LVL, przyciski dolne `fbt`) | `lv2`, `hp2`, `rar2`, `fbt` |
| Decki: dopasowanie do ekranu, miniatura paska | `dkfit()`, `dkthumb()` |
| My Team (dotknięcie = IV, przeciągnięcie = kolejność) | `tmInit()`, `tmDown()`, `TMO` |

Limit kolekcji (team + magazyn) to `BOXMAX = 440` w `shared/data.js`; reguły `deckAdd`, `deckRelease`, `collCount`, `collFull` są w `shared/engine.js`. Gdy kolekcja jest pełna, `actChip` odmawia (chip nie jest zużywany, komunikat `boxfull` w `battle.js`).

Wygląd listy decków, My Team i paska ewolucji jest w `storage.css`, ekranu Edit deck w `storage_edit.css` (animowane tło decków: kafelek `grafiki/ui/deck_bg_tile.webp`, 1860x296 px = jeden bezszwowy okres; ustawiany jako `--bgt` w `storage.js`. Nie podmieniaj go na `grafiki/deck_background.webp` 1860x846, bo CSS rozciąga kafelek do 2378x378,4 i tło się spłaszczy).
Wspólne rzeczy (`FIT`, `det`, `card`, przyciski na obrazkach) są w `js/core.js` i `shared/`, nie w tym module.

## Testy

- `node tools/check_modules.js .`: nagłówek i kod modułu zgodne, przyciski używają tylko nazw globalnych, testy Node.
- `node tools/e2e_storage.js .`: 43 sprawdzenia w prawdziwej przeglądarce (hub, drużyna i magazyn, Seed, ewolucja, decki, Edit deck z szukajką, filtrem, Release i limitem 440, My Team, panel urządzenia).
- `node tools/screens_snapshot.js . | diff - tests/screens_baseline.txt`: brak wyjścia = gracz widzi to samo co przedtem.
