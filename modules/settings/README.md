# Moduł Settings (Pocket Mortys)

Jeden ekran, `settings` (panel urządzenia > zębatka): nazwa konta i **Reset progress** z potwierdzeniem. Po resecie komunikat "Your data has been deleted successfully", a po wyjściu gra pokazuje ekran zakładania konta.

Plik: `settings.js`. Moduł **nie ma własnego CSS** (karty i przyciski są z `css/base.css`, `css/gamelook.css`, obrazek nagłówka z `grafiki/ui/dv_settings.webp`).

## Jak tego używać

1. Otwórz `modules/settings/sandbox.html` (dwuklik, działa z dysku). Cała gra jest załadowana, na dole pasek: preset stanu gracza, przycisk ekranu **Settings**, **Smoke test** i **State**. Nic się nie zapisuje.
2. Własną wersję pliku wypróbujesz tak: `sandbox.html?src=../../moje/settings_nowy.js` (ścieżka względem głównego folderu gry).
3. Gdy wszystko gra, odeślij mi plik. Ja wstawiam go do gry i puszczam testy.

Potrzebujesz całego folderu gry (`shared/`, `js/core.js`, `grafiki/`).

## Kontrakt

Rejestruje ekran `settings`. Globalnie wystawia `opts`, `settings`, `doreset`, `leave`, `rset(n)`. Stan ekranu (`RS`: 0 normalnie, 1 pytanie o reset, 2 po usunięciu) jest prywatny, przyciski zmieniają go tylko przez `rset(n)`.
`leave()` woła `devReturn()` z modułu device: wraca do panelu, jeśli Settings otwarto z panelu, w przeciwnym razie na ekran konta.

## Gdzie co jest (szukaj po nazwie)

| Co zmienić | Nazwa |
|---|---|
| Wygląd ekranu, teksty, przyciski | `settings()` |
| Co dokładnie czyści reset (nowy stan `G`) | `doreset()` |
| Wyjście z ustawień | `leave()` |

## Testy

- `node tools/check_modules.js .`: nagłówek i kod zgodne, przyciski używają tylko nazw globalnych, testy Node.
- `node tools/screens_snapshot.js . | diff - tests/screens_baseline.txt`: brak wyjścia = gracz widzi to samo co przedtem.
