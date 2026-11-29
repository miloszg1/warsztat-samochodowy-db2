import pytest
from fastapi.testclient import TestClient
from app.main import app

@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c

def test_pelny_cykl_zlecenia_i_auto_faktura(client):
    res = client.post("/zlecenia", json={"id_pojazdu": 1, "id_mechanika": 2, "opis_usterki": "Test wymiany filtra oleju"})
    assert res.status_code == 201
    id_zlec = res.json()["id_zlecenia"]

    res_bad = client.patch(f"/zlecenia/{id_zlec}/status", json={"nowy_status": "ZAKONCZONE"})
    assert res_bad.status_code == 422
    assert "ORA-20003" in res_bad.json()["detail"]

    res_ok = client.patch(f"/zlecenia/{id_zlec}/status", json={"nowy_status": "W_TRAKCIE"})
    assert res_ok.status_code == 200

    res_part = client.post(f"/zlecenia/{id_zlec}/czesci", json={"id_czesci": 2, "ilosc": 1})
    assert res_part.status_code == 201

    res_close = client.patch(f"/zlecenia/{id_zlec}/status", json={"nowy_status": "ZAKONCZONE"})
    assert res_close.status_code == 200

    res_inv = client.get(f"/zlecenia/{id_zlec}/faktura")
    assert res_inv.status_code == 200
    assert res_inv.json()["numer_faktury"].startswith("FV/")
    assert res_inv.json()["kwota_netto"] > 0

    res_locked = client.post(f"/zlecenia/{id_zlec}/czesci", json={"id_czesci": 2, "ilosc": 1})
    assert res_locked.status_code == 400
    assert "ORA-20002" in res_locked.json()["detail"]

def test_brak_czesci_na_magazynie(client):
    res = client.post("/zlecenia", json={"id_pojazdu": 1, "id_mechanika": 2, "opis_usterki": "Test braku na magazynie"})
    id_zlec = res.json()["id_zlecenia"]

    res_err = client.post(f"/zlecenia/{id_zlec}/czesci", json={"id_czesci": 1, "ilosc": 9999})
    assert res_err.status_code == 409
    assert "ORA-20001" in res_err.json()["detail"]

def test_raport_mechanikow_i_bulk_waloryzacja(client):
    res_raport = client.get("/raporty/mechanicy")
    assert res_raport.status_code == 200
    assert len(res_raport.json()) >= 3

    res_bulk = client.post("/czesci/waloryzacja", json={"procent_zmiany": 2.5})
    assert res_bulk.status_code == 200
    assert res_bulk.json()["zaktualizowane_rekordy"] >= 2