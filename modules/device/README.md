# Moduł Device (Pocket Mortys)

Panel urządzenia (czerwony trapez obok paska XP na mapie): Your Mortys (My Team), Items, Mortys & Attacks, Settings (zębatka) i czerwony trapez zamykający. Win Mortys i Salesman Ricks to na razie komunikat "nothing added yet". Tu też ekran `items` (lista przedmiotów).

Pliki modułu: `device.js` i `device.css`.

## Jak tego używać

1. Otwórz `modules/device/sandbox.html` (dwuklik, działa z dysku). Cała gra jest załadowana, na dole pasek: preset stanu gracza, przyciski **Panel** i **Items**, **Smoke test** i **State**. Nic się nie zapisuje.
2. Własną wersję pliku wypróbujesz tak: `sandbox.html?src=../../moje/device_nowy.js` (ścieżka względem głównego folderu gry).
3. Gdy wszystko gra, odeślij mi plik. Ja wstawiam go do gry i puszczam testy.

Potrzebujesz całego folderu gry (`shared/`, `js/core.js`, `grafiki/`).

## Kontrakt

Rejestruje ekran `items`. Globalnie wystawia `devopen dvgo dvmsg dvset dvback dvbk devpanel items devIsOpen devReturn`.
Mapa pyta `devIsOpen()`, żeby wstrzymać chodzenie, gdy panel jest otwarty. Settings woła `devReturn()` przy wyjściu (powrót do panelu). Stan (`DEV`, `DVB`, `DVM`) jest prywatny.

## Gdzie co jest (szukaj po nazwie)

| Co zmienić | Nazwa |
|---|---|
| Obrazki panelu | `DVI` |
| Rysowanie panelu i przycisków | `devpanel()` |
| Lista przedmiotów | `items()` |
| Otwieranie i zamykanie, powrót z ekranu otwartego z panelu | `devopen()`, `dvgo()`, `dvback()`, `devReturn()` |

## Testy

- `node tools/check_modules.js .`: nagłówek i kod zgodne, przyciski używają tylko nazw globalnych, testy Node.
- `node tools/screens_snapshot.js . | diff - tests/screens_baseline.txt`: brak wyjścia = gracz widzi to samo co przedtem.
- `node tools/e2e_menus.js .`: m.in. panel urządzenia (otwarcie i zamknięcie, Items, My Team, "nothing added yet").