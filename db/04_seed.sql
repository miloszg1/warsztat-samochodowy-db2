-- 1. PRACOWNICY (3 kierowników działów + 6 mechaników)
-- Kierownicy (ID 1, 2, 3)
INSERT INTO PRACOWNICY (imie, nazwisko, stanowisko, stawka_godz, id_kierownika)
VALUES ('Marek', 'Kowalski', 'Kierownik serwisu mechanicznego', 135.00, NULL);

INSERT INTO PRACOWNICY (imie, nazwisko, stanowisko, stawka_godz, id_kierownika)
VALUES ('Grzegorz', 'Mazurkiewicz', 'Kierownik działu elektromechaniki i diagnostyki', 130.00, NULL);

INSERT INTO PRACOWNICY (imie, nazwisko, stanowisko, stawka_godz, id_kierownika)
VALUES ('Dariusz', 'Kaczmarek', 'Kierownik serwisu klimatyzacji i podwozia', 125.00, 1);

-- Mechanicy przypisani do poszczególnych kierowników (ID 4 - 9)
INSERT INTO PRACOWNICY (imie, nazwisko, stanowisko, stawka_godz, id_kierownika)
VALUES ('Tomasz', 'Nowak', 'Starszy mechanik', 105.00, 1);

INSERT INTO PRACOWNICY (imie, nazwisko, stanowisko, stawka_godz, id_kierownika)
VALUES ('Michał', 'Kamiński', 'Mechanik układów napędowych', 95.00, 1);

INSERT INTO PRACOWNICY (imie, nazwisko, stanowisko, stawka_godz, id_kierownika)
VALUES ('Piotr', 'Wiśniewski', 'Elektromechanik', 110.00, 2);

INSERT INTO PRACOWNICY (imie, nazwisko, stanowisko, stawka_godz, id_kierownika)
VALUES ('Krzysztof', 'Wójcik', 'Diagnosta samochodowy', 100.00, 2);

INSERT INTO PRACOWNICY (imie, nazwisko, stanowisko, stawka_godz, id_kierownika)
VALUES ('Paweł', 'Lewandowski', 'Specjalista klimatyzacji i wulkanizacji', 90.00, 3);

INSERT INTO PRACOWNICY (imie, nazwisko, stanowisko, stawka_godz, id_kierownika)
VALUES ('Adam', 'Dąbrowski', 'Młodszy mechanik', 80.00, 3);

-- 2. USŁUGI SERWISOWE
INSERT INTO USLUGI (nazwa, cena_bazowa, czas_szacowany_min) VALUES ('Wymiana klocków hamulcowych', 250.00, 90);
INSERT INTO USLUGI (nazwa, cena_bazowa, czas_szacowany_min) VALUES ('Diagnostyka komputerowa', 150.00, 45);
INSERT INTO USLUGI (nazwa, cena_bazowa, czas_szacowany_min) VALUES ('Serwis olejowy z wymianą filtrów', 180.00, 60);
INSERT INTO USLUGI (nazwa, cena_bazowa, czas_szacowany_min) VALUES ('Wymiana kompletnego rozrządu', 850.00, 300);
INSERT INTO USLUGI (nazwa, cena_bazowa, czas_szacowany_min) VALUES ('Serwis i nabicie klimatyzacji', 220.00, 60);
INSERT INTO USLUGI (nazwa, cena_bazowa, czas_szacowany_min) VALUES ('Geometria zawieszenia 3D', 200.00, 60);

-- 3. CZĘŚCI MAGAZYNOWE (12 pozycji)
INSERT INTO CZESCI (nazwa, numer_katalogowy, stan_magazynowy, stan_minimalny, cena_netto)
VALUES ('Klocki hamulcowe przód Bosch', 'BOSCH-0986494', 18, 4, 180.00);

INSERT INTO CZESCI (nazwa, numer_katalogowy, stan_magazynowy, stan_minimalny, cena_netto)
VALUES ('Filtr oleju Mann W712', 'MANN-W712', 35, 8, 45.00);

INSERT INTO CZESCI (nazwa, numer_katalogowy, stan_magazynowy, stan_minimalny, cena_netto)
VALUES ('Olej syntetyczny Motul 5W30 5L', 'MOTUL-8100-5L', 24, 6, 195.00);

INSERT INTO CZESCI (nazwa, numer_katalogowy, stan_magazynowy, stan_minimalny, cena_netto)
VALUES ('Tarcze hamulcowe przód ATE (komplet)', 'ATE-240125', 10, 2, 420.00);

INSERT INTO CZESCI (nazwa, numer_katalogowy, stan_magazynowy, stan_minimalny, cena_netto)
VALUES ('Zestaw rozrządu z pompą wody INA', 'INA-530055030', 6, 2, 690.00);

INSERT INTO CZESCI (nazwa, numer_katalogowy, stan_magazynowy, stan_minimalny, cena_netto)
VALUES ('Akumulator Varta Silver 74Ah', 'VARTA-E44', 8, 2, 410.00);

INSERT INTO CZESCI (nazwa, numer_katalogowy, stan_magazynowy, stan_minimalny, cena_netto)
VALUES ('Filtr kabinowy węglowy Knecht', 'KNECHT-LAK888', 22, 5, 65.00);

INSERT INTO CZESCI (nazwa, numer_katalogowy, stan_magazynowy, stan_minimalny, cena_netto)
VALUES ('Filtr powietrza Filtron AP139', 'FILTRON-AP139', 28, 6, 52.00);

INSERT INTO CZESCI (nazwa, numer_katalogowy, stan_magazynowy, stan_minimalny, cena_netto)
VALUES ('Świece zapłonowe NGK Laser Iridium (4 szt.)', 'NGK-94968', 14, 4, 240.00);

INSERT INTO CZESCI (nazwa, numer_katalogowy, stan_magazynowy, stan_minimalny, cena_netto)
VALUES ('Amortyzator przód Sachs', 'SACHS-315911', 8, 2, 310.00);

INSERT INTO CZESCI (nazwa, numer_katalogowy, stan_magazynowy, stan_minimalny, cena_netto)
VALUES ('Wahacz przedni dolny Lemforder', 'LEMF-3548201', 10, 2, 360.00);

INSERT INTO CZESCI (nazwa, numer_katalogowy, stan_magazynowy, stan_minimalny, cena_netto)
VALUES ('Czynnik chłodniczy R134a (100g)', 'AC-R134A-100', 50, 10, 35.00);

COMMIT;