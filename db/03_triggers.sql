CREATE OR REPLACE TRIGGER TRG_ZDEJMIJ_CZESC
BEFORE INSERT ON ZLECENIA_CZESCI
FOR EACH ROW
DECLARE
    v_status ZLECENIA.status%TYPE;
    v_stan   CZESCI.stan_magazynowy%TYPE;
BEGIN
    SELECT status INTO v_status
    FROM ZLECENIA
    WHERE id_zlecenia = :NEW.id_zlecenia;

    IF v_status IN ('ZAKONCZONE', 'ANULOWANE') THEN
        RAISE_APPLICATION_ERROR(PKG_WARSZTAT.c_err_zlec_zamkniete,
            'Nie można dodać części do zamkniętego lub anulowanego zlecenia.');
    END IF;

    SELECT stan_magazynowy INTO v_stan
    FROM CZESCI
    WHERE id_czesci = :NEW.id_czesci
    FOR UPDATE;

    IF v_stan < :NEW.ilosc THEN
        RAISE_APPLICATION_ERROR(PKG_WARSZTAT.c_err_brak_czesci,
            'Brak wystarczającej liczby części na magazynie. Dostępne: ' || v_stan);
    END IF;

    UPDATE CZESCI
    SET stan_magazynowy = stan_magazynowy - :NEW.ilosc
    WHERE id_czesci = :NEW.id_czesci;
END;
/

CREATE OR REPLACE TRIGGER TRG_AUDYT_STATUSU
AFTER UPDATE OF status ON ZLECENIA
FOR EACH ROW
WHEN (OLD.status <> NEW.status)
BEGIN
    INSERT INTO AUDYT_ZLECEN (id_zlecenia, stary_status, nowy_status)
    VALUES (:NEW.id_zlecenia, :OLD.status, :NEW.status);
END;
/

CREATE OR REPLACE TRIGGER TRG_AUTO_FAKTURA
FOR UPDATE OF status ON ZLECENIA
COMPOUND TRIGGER

    TYPE t_zlecenia_ids IS TABLE OF ZLECENIA.id_zlecenia%TYPE INDEX BY PLS_INTEGER;
    v_zamkniete_ids t_zlecenia_ids;

    AFTER EACH ROW IS
    BEGIN
        IF :NEW.status = 'ZAKONCZONE' AND :OLD.status <> 'ZAKONCZONE' THEN
            v_zamkniete_ids(v_zamkniete_ids.COUNT + 1) := :NEW.id_zlecenia;
        END IF;
    END AFTER EACH ROW;

    AFTER STATEMENT IS
    BEGIN
        FOR i IN 1 .. v_zamkniete_ids.COUNT LOOP
            PKG_WARSZTAT.GENERUJ_FAKTURE(v_zamkniete_ids(i));
        END LOOP;
    END AFTER STATEMENT;

END TRG_AUTO_FAKTURA;
/

CREATE OR REPLACE TRIGGER TRG_AUTO_ZAMOWIENIE_CZESCI
AFTER UPDATE OF stan_magazynowy ON CZESCI
FOR EACH ROW
WHEN (NEW.stan_magazynowy <= NEW.stan_minimalny AND NEW.stan_magazynowy < OLD.stan_magazynowy)
DECLARE
    v_juz_zamowione NUMBER;
    v_ilosc_do_zamowienia NUMBER;
BEGIN
    -- Sprawdź, czy dla tej części nie ma już otwartego zamówienia w hurtowni
    SELECT COUNT(*) INTO v_juz_zamowione
    FROM ZAMOWIENIA_MAGAZYNOWE
    WHERE id_czesci = :NEW.id_czesci
      AND status = 'OCZEKUJE';

    IF v_juz_zamowione = 0 THEN
        -- Zamów tyle sztuk, aby uzupełnić zapas do dwukrotności stanu minimalnego + 5 szt.
        v_ilosc_do_zamowienia := GREATEST((:NEW.stan_minimalny * 2) - :NEW.stan_magazynowy, 5);

        INSERT INTO ZAMOWIENIA_MAGAZYNOWE (id_czesci, ilosc_zamowiona, status, data_zamowienia)
        VALUES (:NEW.id_czesci, v_ilosc_do_zamowienia, 'OCZEKUJE', SYSDATE);
    END IF;
END;
/