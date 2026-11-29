INSERT INTO PRACOWNICY (imie, nazwisko, stanowisko, stawka_godz, id_kierownika)
VALUES ('Marek', 'Kowalski', 'Kierownik warsztatu', 120.00, NULL);

INSERT INTO PRACOWNICY (imie, nazwisko, stanowisko, stawka_godz, id_kierownika)
VALUES ('Tomasz', 'Nowak', 'Starszy mechanik', 95.00, 1);

INSERT INTO PRACOWNICY (imie, nazwisko, stanowisko, stawka_godz, id_kierownika)
VALUES ('Piotr', 'Wiśniewski', 'Elektromechanik', 100.00, 1);

INSERT INTO KLIENCI (imie, nazwisko, telefon, email, nip)
VALUES ('Anna', 'Zielińska', '601-202-303', 'anna.z@example.com', NULL);

INSERT INTO POJAZDY (id_klienta, vin, nr_rejestracyjny, marka, model, rocznik)
VALUES (1, 'WVWZZZ1KZAW123456', 'RZ12345', 'Volkswagen', 'Golf', 2018);

INSERT INTO USLUGI (nazwa, cena_bazowa, czas_szacowany_min) VALUES ('Wymiana klocków hamulcowych', 250.00, 90);
INSERT INTO USLUGI (nazwa, cena_bazowa, czas_szacowany_min) VALUES ('Diagnostyka komputerowa', 150.00, 45);

INSERT INTO CZESCI (nazwa, numer_katalogowy, stan_magazynowy, stan_minimalny, cena_netto)
VALUES ('Klocki hamulcowe przód Bosch', 'BOSCH-0986494', 10, 4, 180.00);

INSERT INTO CZESCI (nazwa, numer_katalogowy, stan_magazynowy, stan_minimalny, cena_netto)
VALUES ('Filtr oleju Mann', 'MANN-W712', 25, 5, 45.00);

COMMIT;

DECLARE
    v_id_zlec NUMBER;
    v_zmienione NUMBER;
BEGIN
    PKG_WARSZTAT.UTWORZ_ZLECENIE(1, 2, 'Piszczące hamulce z przodu', v_id_zlec);
    PKG_WARSZTAT.ZMIEN_STATUS_ZLECENIA(v_id_zlec, 'W_TRAKCIE');
    INSERT INTO ZLECENIA_USLUGI VALUES (v_id_zlec, 1, 1, 250.00);
    PKG_WARSZTAT.DODAJ_CZESC_DO_ZLECENIA(v_id_zlec, 1, 1);
    PKG_WARSZTAT.ZMIEN_STATUS_ZLECENIA(v_id_zlec, 'ZAKONCZONE');
    PKG_WARSZTAT.WALORYZUJ_CENY_CZESCI(5, v_zmienione);
    COMMIT;
END;
/