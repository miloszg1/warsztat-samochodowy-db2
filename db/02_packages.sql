CREATE OR REPLACE PACKAGE PKG_WARSZTAT AS
    PROCEDURE UTWORZ_ZLECENIE(
        p_id_pojazdu IN NUMBER,
        p_id_mechanika IN NUMBER,
        p_opis_usterki IN VARCHAR2,
        p_id_zlecenia OUT NUMBER
    );

    PROCEDURE DODAJ_CZESC_DO_ZLECENIA(
        p_id_zlecenia IN NUMBER,
        p_id_czesci IN NUMBER,
        p_ilosc IN NUMBER
    );

    PROCEDURE DODAJ_USLUGE_DO_ZLECENIA(
        p_id_zlecenia IN NUMBER,
        p_id_uslugi IN NUMBER,
        p_ilosc IN NUMBER DEFAULT 1
    );

    PROCEDURE ZMIEN_STATUS_ZLECENIA(
        p_id_zlecenia IN NUMBER,
        p_nowy_status IN VARCHAR2
    );

    PROCEDURE GENERUJ_FAKTURE(
        p_id_zlecenia IN NUMBER,
        p_kwota_netto IN NUMBER DEFAULT NULL
    );

    PROCEDURE WALORYZUJ_CENY_CZESCI(
        p_procent_zmiany IN NUMBER,
        p_zaktualizowane OUT NUMBER
    );

    PROCEDURE RAPORT_OBCIAZENIA_MECHANIKOW(
        p_cursor OUT SYS_REFCURSOR
    );
END PKG_WARSZTAT;
/

CREATE OR REPLACE PACKAGE BODY PKG_WARSZTAT AS

    PROCEDURE UTWORZ_ZLECENIE(
        p_id_pojazdu IN NUMBER,
        p_id_mechanika IN NUMBER,
        p_opis_usterki IN VARCHAR2,
        p_id_zlecenia OUT NUMBER
    ) IS
    BEGIN
        INSERT INTO ZLECENIA (id_pojazdu, id_mechanika, opis_usterki, status, data_przyjecia, koszt_calkowity)
        VALUES (p_id_pojazdu, p_id_mechanika, p_opis_usterki, 'NOWE', SYSDATE, 0)
        RETURNING id_zlecenia INTO p_id_zlecenia;
    END UTWORZ_ZLECENIE;

    PROCEDURE DODAJ_CZESC_DO_ZLECENIA(
        p_id_zlecenia IN NUMBER,
        p_id_czesci IN NUMBER,
        p_ilosc IN NUMBER
    ) IS
        v_stan NUMBER;
        v_cena NUMBER(10,2);
        v_status VARCHAR2(20);
    BEGIN
        SELECT status INTO v_status FROM ZLECENIA WHERE id_zlecenia = p_id_zlecenia;
        IF v_status IN ('ZAKONCZONE', 'ANULOWANE') THEN
            RAISE_APPLICATION_ERROR(-20001, 'Nie można dodać części do zakończonego lub anulowanego zlecenia.');
        END IF;

        SELECT stan_magazynowy, cena_netto INTO v_stan, v_cena
        FROM CZESCI
        WHERE id_czesci = p_id_czesci
        FOR UPDATE;

        IF v_stan < p_ilosc THEN
            RAISE_APPLICATION_ERROR(-20002, 'Brak wystarczającej liczby sztuk części na magazynie.');
        END IF;

        UPDATE CZESCI
        SET stan_magazynowy = stan_magazynowy - p_ilosc
        WHERE id_czesci = p_id_czesci;

        MERGE INTO ZLECENIA_CZESCI zc
        USING (SELECT p_id_zlecenia AS id_z, p_id_czesci AS id_c FROM dual) src
        ON (zc.id_zlecenia = src.id_z AND zc.id_czesci = src.id_c)
        WHEN MATCHED THEN
            UPDATE SET zc.ilosc = zc.ilosc + p_ilosc
        WHEN NOT MATCHED THEN
            INSERT (id_zlecenia, id_czesci, ilosc, cena_jednostkowa)
            VALUES (p_id_zlecenia, p_id_czesci, p_ilosc, v_cena);

        UPDATE ZLECENIA
        SET koszt_calkowity = NVL(koszt_calkowity, 0) + (v_cena * p_ilosc)
        WHERE id_zlecenia = p_id_zlecenia;
    END DODAJ_CZESC_DO_ZLECENIA;

    PROCEDURE DODAJ_USLUGE_DO_ZLECENIA(
        p_id_zlecenia IN NUMBER,
        p_id_uslugi IN NUMBER,
        p_ilosc IN NUMBER DEFAULT 1
    ) IS
        v_cena_bazowa NUMBER(10,2);
        v_status VARCHAR2(20);
    BEGIN
        SELECT status INTO v_status FROM ZLECENIA WHERE id_zlecenia = p_id_zlecenia;
        IF v_status IN ('ZAKONCZONE', 'ANULOWANE') THEN
            RAISE_APPLICATION_ERROR(-20005, 'Nie można dodać usługi do zakończonego lub anulowanego zlecenia.');
        END IF;

        SELECT cena_bazowa INTO v_cena_bazowa FROM USLUGI WHERE id_uslugi = p_id_uslugi;

        MERGE INTO ZLECENIA_USLUGI zu
        USING (SELECT p_id_zlecenia AS id_z, p_id_uslugi AS id_u FROM dual) src
        ON (zu.id_zlecenia = src.id_z AND zu.id_uslugi = src.id_u)
        WHEN MATCHED THEN
            UPDATE SET zu.ilosc = zu.ilosc + p_ilosc
        WHEN NOT MATCHED THEN
            INSERT (id_zlecenia, id_uslugi, ilosc, cena_jednostkowa)
            VALUES (p_id_zlecenia, p_id_uslugi, p_ilosc, v_cena_bazowa);

        UPDATE ZLECENIA
        SET koszt_calkowity = NVL(koszt_calkowity, 0) + (v_cena_bazowa * p_ilosc)
        WHERE id_zlecenia = p_id_zlecenia;
    END DODAJ_USLUGE_DO_ZLECENIA;

    PROCEDURE ZMIEN_STATUS_ZLECENIA(
        p_id_zlecenia IN NUMBER,
        p_nowy_status IN VARCHAR2
    ) IS
        v_obecny_status VARCHAR2(20);
    BEGIN
        SELECT status INTO v_obecny_status FROM ZLECENIA WHERE id_zlecenia = p_id_zlecenia;

        IF v_obecny_status IN ('ZAKONCZONE', 'ANULOWANE') THEN
            RAISE_APPLICATION_ERROR(-20003, 'Zlecenie jest już zamknięte i nie można zmienić jego statusu.');
        END IF;

        IF p_nowy_status NOT IN ('NOWE', 'W_TRAKCIE', 'ZAKONCZONE', 'ANULOWANE') THEN
            RAISE_APPLICATION_ERROR(-20004, 'Nieprawidłowy status docelowy.');
        END IF;

        UPDATE ZLECENIA
        SET status = p_nowy_status,
            data_zakonczenia = CASE WHEN p_nowy_status = 'ZAKONCZONE' THEN SYSDATE ELSE data_zakonczenia END
        WHERE id_zlecenia = p_id_zlecenia;
    END ZMIEN_STATUS_ZLECENIA;

    PROCEDURE GENERUJ_FAKTURE(
        p_id_zlecenia IN NUMBER,
        p_kwota_netto IN NUMBER DEFAULT NULL
    ) IS
        v_netto NUMBER(10,2);
        v_brutto NUMBER(10,2);
        v_istnieje NUMBER;
    BEGIN
        SELECT COUNT(*) INTO v_istnieje FROM FAKTURY WHERE id_zlecenia = p_id_zlecenia;
        IF v_istnieje > 0 THEN
            RETURN;
        END IF;

        IF p_kwota_netto IS NOT NULL THEN
            v_netto := p_kwota_netto;
        ELSE
            SELECT NVL(koszt_calkowity, 0) INTO v_netto FROM ZLECENIA WHERE id_zlecenia = p_id_zlecenia;
        END IF;

        v_brutto := ROUND(v_netto * 1.23, 2);

        INSERT INTO FAKTURY (id_zlecenia, numer_faktury, data_wystawienia, kwota_netto, kwota_brutto, status_platnosci)
        VALUES (
            p_id_zlecenia,
            'FV/' || TO_CHAR(SYSDATE, 'YYYY/MM') || '/' || LPAD(p_id_zlecenia, 4, '0'),
            SYSDATE,
            v_netto,
            v_brutto,
            'NIEOPLACONA'
        );
    END GENERUJ_FAKTURE;

    PROCEDURE WALORYZUJ_CENY_CZESCI(
        p_procent_zmiany IN NUMBER,
        p_zaktualizowane OUT NUMBER
    ) IS
    BEGIN
        UPDATE CZESCI
        SET cena_netto = ROUND(cena_netto * (1 + p_procent_zmiany / 100), 2);
        p_zaktualizowane := SQL%ROWCOUNT;
    END WALORYZUJ_CENY_CZESCI;

    PROCEDURE RAPORT_OBCIAZENIA_MECHANIKOW(
        p_cursor OUT SYS_REFCURSOR
    ) IS
    BEGIN
        OPEN p_cursor FOR
            SELECT
                p.id_pracownika,
                p.imie || ' ' || p.nazwisko AS mechanik,
                NVL(k.imie || ' ' || k.nazwisko, 'Brak (Zarząd)') AS kierownik,
                COUNT(z.id_zlecenia) AS aktywne_zlecenia
            FROM PRACOWNICY p
            LEFT JOIN PRACOWNICY k ON p.id_kierownika = k.id_pracownika
            LEFT JOIN ZLECENIA z ON p.id_pracownika = z.id_mechanika AND z.status IN ('NOWE', 'W_TRAKCIE')
            WHERE p.id_kierownika IS NOT NULL
            GROUP BY p.id_pracownika, p.imie, p.nazwisko, k.imie, k.nazwisko
            ORDER BY aktywne_zlecenia DESC, p.id_pracownika ASC;
    END RAPORT_OBCIAZENIA_MECHANIKOW;

END PKG_WARSZTAT;
/