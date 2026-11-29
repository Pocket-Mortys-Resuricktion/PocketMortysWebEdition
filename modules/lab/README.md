# Moduł Lab / Morty Lab (Pocket Mortys)

Jeden ekran, `lab` (mapa > Lab), z trzema fazami (`LBP`): 0 = obrazek laboratorium (przycisk "Select a Morty" / strzałka wstecz), 1 = wybór Morty'ego z drużyny,
2 = zestaw ruchów wybranego Morty'ego (dotknięcie ruchu = założenie / zdjęcie, maksymalnie 4 założone, minimum 1).
Reguły zakładania ruchów są w `shared/engine.js` (`moveToggle`, `moveReset`). Ten moduł je tylko pokazuje i wywołuje.

Plik: `lab.js` (kod, ekran, teksty). Moduł **nie ma własnego CSS**: przyciski na obrazku są w `modules/title/title.css`, karty i przyciski ruchów w `css/base.css` i `css/gamelook.css`.

## Jak tego używać

1. Otwórz `modules/lab/sandbox.html` (dwuklik). Cała gra jest załadowana, na dole pasek: preset stanu gracza, przyciski ekranów
   (**Lab** = obrazek, **Morty moves** = zestaw ruchów pierwszego Morty'ego), **Smoke test** i **State**. Nic się nie zapisuje.
2. Własną wersję pliku wypróbujesz tak: `sandbox.html?src=../../moje/lab_nowy.js` (ścieżka względem głównego folderu gry).
3. Gdy wszystko gra, odeślij mi `lab.js` (plus nowe pliki z `grafiki/`). Ja wstawiam go do gry i puszczam testy.

Potrzebujesz całego folderu gry (`shared/`, `js/core.js`, `modules/mba/movelabels.js`, `grafiki/`).

## Kontrakt (nie zmienia się)

Rejestruje ekran `lab` (`Game.screen`). Globalnie wystawia: `eqm eqr lbgo labscr lbpos lbsel lbpick lbpage lbbacklist`.
Moduł korzysta z `mdl` i innych z `modules/mba/movelabels.js` (opisy ruchów w listach), który dzieli z Mortys & Attacks. Jego nie ruszaj w tym module.
Przyciski w HTML nie ruszają prywatnych zmiennych (`LBP`, `LBS`, `LN`): robią to przez `lbpage()`, `lbbacklist()`, `lbsel()`.
Stan ekranu zeruje `Game.beforeView`, układ przycisków na obrazku podpina `Game.relayout` (`lbpos`).

## Gdzie co jest w `lab.js` (szukaj po nazwie)

| Co zmienić | Nazwa |
|---|---|
| Obrazek laboratorium i położenie przycisków Select / wstecz | `LB` (`a`: obrazek; `s`, `x`: przyciski; `w`, `h`: rozmiar), `lbpos()` |
| Przejście między fazami (obrazek, lista Mortych, ruchy) | `LBP`, `lbpage()`, `lbsel()`, `lbbacklist()`, `lbgo()` (mignięcie przycisku 120 ms) |
| Karta wyboru Morty'ego (faza 1) | `lbpick()` |
| Karta z listą ruchów (faza 2) | `labc()` |
| Zakładanie / zdejmowanie ruchu, przywracanie domyślnych | `eqm()`, `eqr()` |
| Komunikaty "A Morty needs at least 1 move." i "Only 4 moves can be equipped…" | `eqm()` (zmienna `LN`) |

## Testy

- `node tools/check_modules.js .`: nagłówek i kod zgodne, przyciski używają tylko nazw globalnych, testy Node.
- `node tools/e2e_places.js .`: 38 sprawdzeń w przeglądarce (m.in. Lab: wybór Morty'ego i ruchów; sklep, Healing Center, portal).
- `node tools/screens_snapshot.js . | diff - tests/screens_baseline.txt`: brak wyjścia = gracz widzi to samo co przedtem.
