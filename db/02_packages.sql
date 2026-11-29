CREATE OR REPLACE PACKAGE PKG_WARSZTAT AS
    c_err_brak_czesci    CONSTANT NUMBER := -20001;
    c_err_zlec_zamkniete CONSTANT NUMBER := -20002;
    c_err_bledny_status  CONSTANT NUMBER := -20003;

    PROCEDURE DODAJ_KLIENTA(
        p_imie     IN  VARCHAR2,
        p_nazwisko IN  VARCHAR2,
        p_telefon  IN  VARCHAR2,
        p_email    IN  VARCHAR2 DEFAULT NULL,
        p_nip      IN  VARCHAR2 DEFAULT NULL,
        p_id_out   OUT NUMBER
    );

    PROCEDURE UTWORZ_ZLECENIE(
        p_id_pojazdu   IN  NUMBER,
        p_id_mechanika IN  NUMBER,
        p_opis_usterki IN  VARCHAR2,
        p_id_out       OUT NUMBER
    );

    PROCEDURE DODAJ_CZESC_DO_ZLECENIA(
        p_id_zlecenia IN NUMBER,
        p_id_czesci   IN NUMBER,
        p_ilosc       IN NUMBER
    );

    PROCEDURE ZMIEN_STATUS_ZLECENIA(
        p_id_zlecenia IN NUMBER,
        p_nowy_status IN VARCHAR2
    );

    FUNCTION OBLICZ_KOSZT_ZLECENIA(p_id_zlecenia IN NUMBER) RETURN NUMBER;

    PROCEDURE GENERUJ_FAKTURE(p_id_zlecenia IN NUMBER);

    PROCEDURE RAPORT_OBCIAZENIA_MECHANIKOW(p_cursor OUT SYS_REFCURSOR);

    PROCEDURE WALORYZUJ_CENY_CZESCI(
        p_procent_zmiany IN  NUMBER,
        p_zaktualizowane OUT NUMBER
    );
END PKG_WARSZTAT;
/

CREATE OR REPLACE PACKAGE BODY PKG_WARSZTAT AS

    PROCEDURE DODAJ_KLIENTA(
        p_imie     IN  VARCHAR2,
        p_nazwisko IN  VARCHAR2,
        p_telefon  IN  VARCHAR2,
        p_email    IN  VARCHAR2 DEFAULT NULL,
        p_nip      IN  VARCHAR2 DEFAULT NULL,
        p_id_out   OUT NUMBER
    ) IS
    BEGIN
        INSERT INTO KLIENCI (imie, nazwisko, telefon, email, nip)
        VALUES (p_imie, p_nazwisko, p_telefon, p_email, p_nip)
        RETURNING id_klienta INTO p_id_out;
    END DODAJ_KLIENTA;

    PROCEDURE UTWORZ_ZLECENIE(
        p_id_pojazdu   IN  NUMBER,
        p_id_mechanika IN  NUMBER,
        p_opis_usterki IN  VARCHAR2,
        p_id_out       OUT NUMBER
    ) IS
    BEGIN
        INSERT INTO ZLECENIA (id_pojazdu, id_mechanika, opis_usterki)
        VALUES (p_id_pojazdu, p_id_mechanika, p_opis_usterki)
        RETURNING id_zlecenia INTO p_id_out;
    END UTWORZ_ZLECENIE;

    PROCEDURE DODAJ_CZESC_DO_ZLECENIA(
        p_id_zlecenia IN NUMBER,
        p_id_czesci   IN NUMBER,
        p_ilosc       IN NUMBER
    ) IS
        v_cena CZESCI.cena_netto%TYPE;
    BEGIN
        SELECT cena_netto INTO v_cena
        FROM CZESCI
        WHERE id_czesci = p_id_czesci;

        INSERT INTO ZLECENIA_CZESCI (id_zlecenia, id_czesci, ilosc, cena_jednostkowa)
        VALUES (p_id_zlecenia, p_id_czesci, p_ilosc, v_cena);
    END DODAJ_CZESC_DO_ZLECENIA;

    PROCEDURE ZMIEN_STATUS_ZLECENIA(
        p_id_zlecenia IN NUMBER,
        p_nowy_status IN VARCHAR2
    ) IS
        v_obecny_status ZLECENIA.status%TYPE;
    BEGIN
        SELECT status INTO v_obecny_status
        FROM ZLECENIA
        WHERE id_zlecenia = p_id_zlecenia
        FOR UPDATE;

        IF v_obecny_status IN ('ZAKONCZONE', 'ANULOWANE') THEN
            RAISE_APPLICATION_ERROR(c_err_zlec_zamkniete,
                'Nie można zmienić statusu zamkniętego lub anulowanego zlecenia.');
        END IF;

        IF v_obecny_status = 'NOWE' AND p_nowy_status = 'ZAKONCZONE' THEN
            RAISE_APPLICATION_ERROR(c_err_bledny_status,
                'Zlecenie musi najpierw przejść przez status W_TRAKCIE.');
        END IF;

        UPDATE ZLECENIA
        SET status = p_nowy_status,
            data_zakonczenia = CASE WHEN p_nowy_status = 'ZAKONCZONE' THEN SYSDATE ELSE data_zakonczenia END
        WHERE id_zlecenia = p_id_zlecenia;
    END ZMIEN_STATUS_ZLECENIA;

    FUNCTION OBLICZ_KOSZT_ZLECENIA(p_id_zlecenia IN NUMBER) RETURN NUMBER IS
        v_koszt_uslug  NUMBER(10,2) := 0;
        v_koszt_czesci NUMBER(10,2) := 0;
    BEGIN
        SELECT NVL(SUM(ilosc * cena_jednostkowa), 0)
        INTO v_koszt_uslug
        FROM ZLECENIA_USLUGI
        WHERE id_zlecenia = p_id_zlecenia;

        SELECT NVL(SUM(ilosc * cena_jednostkowa), 0)
        INTO v_koszt_czesci
        FROM ZLECENIA_CZESCI
        WHERE id_zlecenia = p_id_zlecenia;

        RETURN v_koszt_uslug + v_koszt_czesci;
    END OBLICZ_KOSZT_ZLECENIA;

    PROCEDURE GENERUJ_FAKTURE(p_id_zlecenia IN NUMBER) IS
        v_netto  NUMBER(10,2);
        v_brutto NUMBER(10,2);
        v_nr_fv  VARCHAR2(30);
    BEGIN
        v_netto  := OBLICZ_KOSZT_ZLECENIA(p_id_zlecenia);
        v_brutto := ROUND(v_netto * 1.23, 2);
        v_nr_fv  := 'FV/' || TO_CHAR(SYSDATE, 'YYYY/MM/') || LPAD(p_id_zlecenia, 5, '0');

        UPDATE ZLECENIA
        SET koszt_calkowity = v_netto
        WHERE id_zlecenia = p_id_zlecenia;

        INSERT INTO FAKTURY (id_zlecenia, numer_faktury, kwota_netto, kwota_brutto)
        VALUES (p_id_zlecenia, v_nr_fv, v_netto, v_brutto);
    END GENERUJ_FAKTURE;

    PROCEDURE RAPORT_OBCIAZENIA_MECHANIKOW(p_cursor OUT SYS_REFCURSOR) IS
    BEGIN
        OPEN p_cursor FOR
            SELECT p.id_pracownika,
                   p.imie || ' ' || p.nazwisko AS mechanik,
                   NVL(k.imie || ' ' || k.nazwisko, 'Brak (Kierownik)') AS kierownik,
                   COUNT(z.id_zlecenia) AS aktywne_zlecenia
            FROM PRACOWNICY p
            LEFT JOIN PRACOWNICY k ON p.id_kierownika = k.id_pracownika
            LEFT JOIN ZLECENIA z ON p.id_pracownika = z.id_mechanika
                 AND z.status IN ('NOWE', 'W_TRAKCIE')
            GROUP BY p.id_pracownika, p.imie, p.nazwisko, k.imie, k.nazwisko
            ORDER BY aktywne_zlecenia DESC;
    END RAPORT_OBCIAZENIA_MECHANIKOW;

    PROCEDURE WALORYZUJ_CENY_CZESCI(
        p_procent_zmiany IN  NUMBER,
        p_zaktualizowane OUT NUMBER
    ) IS
        CURSOR c_czesci IS
            SELECT id_czesci, cena_netto FROM CZESCI;

        TYPE t_id_tab   IS TABLE OF CZESCI.id_czesci%TYPE;
        TYPE t_cena_tab IS TABLE OF CZESCI.cena_netto%TYPE;

        v_ids  t_id_tab;
        v_ceny t_cena_tab;
        v_suma NUMBER := 0;

        e_dml_errors EXCEPTION;
        PRAGMA EXCEPTION_INIT(e_dml_errors, -24381);
    BEGIN
        OPEN c_czesci;
        LOOP
            FETCH c_czesci BULK COLLECT INTO v_ids, v_ceny LIMIT 100;
            EXIT WHEN v_ids.COUNT = 0;

            FOR i IN 1 .. v_ids.COUNT LOOP
                v_ceny(i) := ROUND(v_ceny(i) * (1 + p_procent_zmiany / 100), 2);
            END LOOP;

            BEGIN
                FORALL i IN 1 .. v_ids.COUNT SAVE EXCEPTIONS
                    UPDATE CZESCI
                    SET cena_netto = v_ceny(i)
                    WHERE id_czesci = v_ids(i);

                v_suma := v_suma + SQL%ROWCOUNT;
            EXCEPTION
                WHEN e_dml_errors THEN
                    v_suma := v_suma + SQL%ROWCOUNT;
            END;
        END LOOP;
        CLOSE c_czesci;

        p_zaktualizowane := v_suma;
    END WALORYZUJ_CENY_CZESCI;

END PKG_WARSZTAT;
/