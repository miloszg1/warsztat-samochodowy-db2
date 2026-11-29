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

-- 2. KLIENCI (6 klientów indywidualnych i firmowych)
INSERT INTO KLIENCI (imie, nazwisko, telefon, email, nip)
VALUES ('Anna', 'Zielińska', '601-202-303', 'anna.z@example.com', NULL);

INSERT INTO KLIENCI (imie, nazwisko, telefon, email, nip)
VALUES ('Jan', 'Szymański', '502-411-890', 'jan.szymanski@example.com', '8133456789');

INSERT INTO KLIENCI (imie, nazwisko, telefon, email, nip)
VALUES ('Katarzyna', 'Woźniak', '608-912-445', 'k.wozniak@example.com', NULL);

INSERT INTO KLIENCI (imie, nazwisko, telefon, email, nip)
VALUES ('Robert', 'Kozłowski', '791-334-112', 'r.kozlowski@transbud.pl', '5251234567');

INSERT INTO KLIENCI (imie, nazwisko, telefon, email, nip)
VALUES ('Magdalena', 'Jankowska', '515-678-221', 'm.jankowska@example.com', NULL);

INSERT INTO KLIENCI (imie, nazwisko, telefon, email, nip)
VALUES ('Łukasz', 'Mazur', '664-889-012', 'lukasz.mazur@example.com', NULL);

-- 3. POJAZDY (10 samochodów przypisanych do klientów)
INSERT INTO POJAZDY (id_klienta, vin, nr_rejestracyjny, marka, model, rocznik)
VALUES (1, 'WVWZZZ1KZAW123456', 'RZ12345', 'Volkswagen', 'Golf VII', 2018);

INSERT INTO POJAZDY (id_klienta, vin, nr_rejestracyjny, marka, model, rocznik)
VALUES (1, 'TMBJJ7NE9J0112233', 'RZ8891A', 'Skoda', 'Octavia III', 2019);

INSERT INTO POJAZDY (id_klienta, vin, nr_rejestracyjny, marka, model, rocznik)
VALUES (2, 'WAUZZZ8K9DA445566', 'KR4512C', 'Audi', 'A4 B8', 2014);

INSERT INTO POJAZDY (id_klienta, vin, nr_rejestracyjny, marka, model, rocznik)
VALUES (2, 'WBA3D31050J778899', 'KR9901E', 'BMW', 'Seria 3 (F30)', 2016);

INSERT INTO POJAZDY (id_klienta, vin, nr_rejestracyjny, marka, model, rocznik)
VALUES (3, 'SB1KZ3JE10E112233', 'RZE44102', 'Toyota', 'Corolla Hybrid', 2021);

INSERT INTO POJAZDY (id_klienta, vin, nr_rejestracyjny, marka, model, rocznik)
VALUES (4, 'WF0XXXTTGXJU33445', 'WI7723K', 'Ford', 'Transit Custom', 2020);

INSERT INTO POJAZDY (id_klienta, vin, nr_rejestracyjny, marka, model, rocznik)
VALUES (4, 'WDD2050041R556677', 'WI1094M', 'Mercedes-Benz', 'C 220d', 2017);

INSERT INTO POJAZDY (id_klienta, vin, nr_rejestracyjny, marka, model, rocznik)
VALUES (5, 'W0L0XCE7584990011', 'RJA55210', 'Opel', 'Astra K', 2017);

INSERT INTO POJAZDY (id_klienta, vin, nr_rejestracyjny, marka, model, rocznik)
VALUES (6, 'VF1RFD00261223344', 'LU3319P', 'Renault', 'Megane IV', 2019);

INSERT INTO POJAZDY (id_klienta, vin, nr_rejestracyjny, marka, model, rocznik)
VALUES (6, 'YV1DZ8256C2667788', 'LU8840R', 'Volvo', 'XC60', 2015);

-- 4. USŁUGI SERWISOWE
INSERT INTO USLUGI (nazwa, cena_bazowa, czas_szacowany_min) VALUES ('Wymiana klocków hamulcowych', 250.00, 90);
INSERT INTO USLUGI (nazwa, cena_bazowa, czas_szacowany_min) VALUES ('Diagnostyka komputerowa', 150.00, 45);
INSERT INTO USLUGI (nazwa, cena_bazowa, czas_szacowany_min) VALUES ('Serwis olejowy z wymianą filtrów', 180.00, 60);
INSERT INTO USLUGI (nazwa, cena_bazowa, czas_szacowany_min) VALUES ('Wymiana kompletnego rozrządu', 850.00, 300);
INSERT INTO USLUGI (nazwa, cena_bazowa, czas_szacowany_min) VALUES ('Serwis i nabicie klimatyzacji', 220.00, 60);
INSERT INTO USLUGI (nazwa, cena_bazowa, czas_szacowany_min) VALUES ('Geometria zawieszenia 3D', 200.00, 60);

-- 5. CZĘŚCI MAGAZYNOWE (12 pozycji)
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

-- 6. PRZYKŁADOWE ZLECENIA STARTOWE (zakończone, w trakcie i nowe)
DECLARE
    v_id_zlec1 NUMBER;
    v_id_zlec2 NUMBER;
    v_id_zlec3 NUMBER;
    v_zmienione NUMBER;
BEGIN
    -- Zlecenie #1: zakończone z automatyczną fakturą (mechanik ID 4 - Tomasz Nowak)
    PKG_WARSZTAT.UTWORZ_ZLECENIE(1, 4, 'Piszczące hamulce z przodu i przegląd', v_id_zlec1);
    PKG_WARSZTAT.ZMIEN_STATUS_ZLECENIA(v_id_zlec1, 'W_TRAKCIE');
    INSERT INTO ZLECENIA_USLUGI VALUES (v_id_zlec1, 1, 1, 250.00);
    PKG_WARSZTAT.DODAJ_CZESC_DO_ZLECENIA(v_id_zlec1, 1, 1);
    PKG_WARSZTAT.ZMIEN_STATUS_ZLECENIA(v_id_zlec1, 'ZAKONCZONE');

    -- Zlecenie #2: obecnie w trakcie naprawy (mechanik ID 6 - Piotr Wiśniewski)
    PKG_WARSZTAT.UTWORZ_ZLECENIE(3, 6, 'Błąd check engine oraz wymiana oleju z filtrami', v_id_zlec2);
    PKG_WARSZTAT.ZMIEN_STATUS_ZLECENIA(v_id_zlec2, 'W_TRAKCIE');
    INSERT INTO ZLECENIA_USLUGI VALUES (v_id_zlec2, 2, 1, 150.00);
    INSERT INTO ZLECENIA_USLUGI VALUES (v_id_zlec2, 3, 1, 180.00);
    PKG_WARSZTAT.DODAJ_CZESC_DO_ZLECENIA(v_id_zlec2, 2, 1);
    PKG_WARSZTAT.DODAJ_CZESC_DO_ZLECENIA(v_id_zlec2, 3, 1);

    -- Zlecenie #3: nowe oczekujące na przyjęcie (mechanik ID 8 - Paweł Lewandowski)
    PKG_WARSZTAT.UTWORZ_ZLECENIE(6, 8, 'Serwis i odgrzybianie klimatyzacji oraz geometria', v_id_zlec3);

    -- Przykładowa waloryzacja cen części o 3%
    PKG_WARSZTAT.WALORYZUJ_CENY_CZESCI(3, v_zmienione);
    COMMIT;
END;
/