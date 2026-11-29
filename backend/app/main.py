from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import oracledb
from app.db import init_pool, close_pool, get_db_cursor

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_pool()
    yield
    close_pool()

app = FastAPI(title="Warsztat Samochodowy API (Oracle PL/SQL)", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ZlecenieCreate(BaseModel):
    id_pojazdu: int
    id_mechanika: int
    opis_usterki: str = Field(..., min_length=3, max_length=500)

class CzescDodaj(BaseModel):
    id_czesci: int
    ilosc: int = Field(..., gt=0)

class UslugaDodaj(BaseModel):
    id_uslugi: int
    ilosc: int = Field(1, gt=0)

class StatusUpdate(BaseModel):
    nowy_status: str

class WaloryzacjaRequest(BaseModel):
    procent_zmiany: float

@app.get("/pojazdy")
def lista_pojazdow():
    with get_db_cursor() as cur:
        cur.execute("""
            SELECT p.id_pojazdu, p.nr_rejestracyjny, p.marka, p.model, k.imie || ' ' || k.nazwisko
            FROM POJAZDY p
            JOIN KLIENCI k ON p.id_klienta = k.id_klienta
            ORDER BY p.id_pojazdu
        """)
        return [
            {
                "id_pojazdu": r[0],
                "etykieta": f"{r[1]} — {r[2]} {r[3]} ({r[4]})",
            }
            for r in cur.fetchall()
        ]

@app.get("/uslugi")
def lista_uslug():
    with get_db_cursor() as cur:
        cur.execute("SELECT id_uslugi, nazwa, cena_bazowa, czas_szacowany_min FROM USLUGI ORDER BY id_uslugi")
        return [
            {
                "id_uslugi": r[0],
                "nazwa": r[1],
                "cena_bazowa": float(r[2]),
                "czas_szacowany_min": r[3],
            }
            for r in cur.fetchall()
        ]

@app.get("/czesci")
def lista_czesci():
    with get_db_cursor() as cur:
        cur.execute("""
            SELECT id_czesci, nazwa, numer_katalogowy, stan_magazynowy, stan_minimalny, cena_netto
            FROM CZESCI
            ORDER BY stan_magazynowy ASC, id_czesci ASC
        """)
        return [
            {
                "id_czesci": r[0],
                "nazwa": r[1],
                "numer_katalogowy": r[2],
                "stan_magazynowy": r[3],
                "stan_minimalny": r[4],
                "cena_netto": float(r[5]),
            }
            for r in cur.fetchall()
        ]

@app.get("/zamowienia-magazynowe")
def lista_zamowien_magazynowych():
    with get_db_cursor() as cur:
        cur.execute("""
            SELECT zm.id_zamowienia, c.nazwa, c.numer_katalogowy, c.stan_magazynowy,
                   zm.ilosc_zamowiona, zm.status, TO_CHAR(zm.data_zamowienia, 'YYYY-MM-DD HH24:MI')
            FROM ZAMOWIENIA_MAGAZYNOWE zm
            JOIN CZESCI c ON zm.id_czesci = c.id_czesci
            ORDER BY CASE WHEN zm.status = 'OCZEKUJE' THEN 0 ELSE 1 END, zm.id_zamowienia DESC
        """)
        return [
            {
                "id_zamowienia": r[0],
                "nazwa_czesci": r[1],
                "numer_katalogowy": r[2],
                "aktualny_stan": r[3],
                "ilosc_zamowiona": r[4],
                "status": r[5],
                "data_zamowienia": r[6],
            }
            for r in cur.fetchall()
        ]

@app.post("/zamowienia-magazynowe/{id_zamowienia}/odbierz")
def odbierz_dostawe(id_zamowienia: int):
    with get_db_cursor() as cur:
        cur.execute(
            "SELECT id_czesci, ilosc_zamowiona, status FROM ZAMOWIENIA_MAGAZYNOWE WHERE id_zamowienia = :id",
            {"id": id_zamowienia},
        )
        row = cur.fetchone()
        if not row or row[2] != "OCZEKUJE":
            return {"message": "Zamówienie zostało już wcześniej odebrane."}

        id_czesci, ilosc = row[0], row[1]
        cur.execute(
            "UPDATE CZESCI SET stan_magazynowy = stan_magazynowy + :ilosc WHERE id_czesci = :idc",
            {"ilosc": ilosc, "idc": id_czesci},
        )
        cur.execute(
            "UPDATE ZAMOWIENIA_MAGAZYNOWE SET status = 'DOSTARCZONE' WHERE id_zamowienia = :id",
            {"id": id_zamowienia},
        )
        return {"message": f"Przyjęto dostawę (+{ilosc} szt.) na stan magazynowy."}

@app.get("/zlecenia")
def lista_zlecen():
    with get_db_cursor() as cur:
        cur.execute("""
            SELECT z.id_zlecenia, p.nr_rejestracyjny || ' ' || p.marka || ' ' || p.model,
                   m.imie || ' ' || m.nazwisko, z.status, z.opis_usterki, z.koszt_calkowity
            FROM ZLECENIA z
            JOIN POJAZDY p ON z.id_pojazdu = p.id_pojazdu
            JOIN PRACOWNICY m ON z.id_mechanika = m.id_pracownika
            ORDER BY z.id_zlecenia DESC
        """)
        return [
            {
                "id_zlecenia": r[0],
                "pojazd": r[1],
                "mechanik": r[2],
                "status": r[3],
                "opis_usterki": r[4],
                "koszt_calkowity": float(r[5]),
            }
            for r in cur.fetchall()
        ]

@app.post("/zlecenia", status_code=201)
def utworz_zlecenie(payload: ZlecenieCreate):
    with get_db_cursor() as cur:
        id_out = cur.var(oracledb.NUMBER)
        cur.callproc(
            "PKG_WARSZTAT.UTWORZ_ZLECENIE",
            [payload.id_pojazdu, payload.id_mechanika, payload.opis_usterki, id_out],
        )
        return {"id_zlecenia": int(id_out.getvalue()), "status": "NOWE"}

@app.post("/zlecenia/{id_zlecenia}/czesci", status_code=201)
def dodaj_czesc(id_zlecenia: int, payload: CzescDodaj):
    try:
        with get_db_cursor() as cur:
            cur.callproc(
                "PKG_WARSZTAT.DODAJ_CZESC_DO_ZLECENIA",
                [id_zlecenia, payload.id_czesci, payload.ilosc],
            )
            return {"message": "Część dodana do zlecenia i zdjęta ze stanu magazynowego."}
    except oracledb.DatabaseError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/zlecenia/{id_zlecenia}/uslugi", status_code=201)
def dodaj_usluge(id_zlecenia: int, payload: UslugaDodaj):
    try:
        with get_db_cursor() as cur:
            cur.callproc(
                "PKG_WARSZTAT.DODAJ_USLUGE_DO_ZLECENIA",
                [id_zlecenia, payload.id_uslugi, payload.ilosc],
            )
            return {"message": "Usługa serwisowa (robocizna) została doliczona do zlecenia."}
    except oracledb.DatabaseError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.patch("/zlecenia/{id_zlecenia}/status")
def zmien_status(id_zlecenia: int, payload: StatusUpdate):
    try:
        with get_db_cursor() as cur:
            cur.callproc(
                "PKG_WARSZTAT.ZMIEN_STATUS_ZLECENIA",
                [id_zlecenia, payload.nowy_status],
            )
            return {"id_zlecenia": id_zlecenia, "nowy_status": payload.nowy_status}
    except oracledb.DatabaseError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/raporty/mechanicy")
def raport_mechanikow():
    with get_db_cursor() as cur:
        ref_cursor = cur.var(oracledb.CURSOR)
        cur.callproc("PKG_WARSZTAT.RAPORT_OBCIAZENIA_MECHANIKOW", [ref_cursor])
        rows = ref_cursor.getvalue().fetchall()
        return [
            {
                "id_pracownika": r[0],
                "mechanik": r[1],
                "kierownik": r[2],
                "aktywne_zlecenia": r[3],
            }
            for r in rows
        ]

@app.post("/czesci/waloryzacja")
def waloryzuj_ceny(payload: WaloryzacjaRequest):
    with get_db_cursor() as cur:
        zaktualizowane = cur.var(oracledb.NUMBER)
        cur.callproc(
            "PKG_WARSZTAT.WALORYZUJ_CENY_CZESCI",
            [payload.procent_zmiany, zaktualizowane],
        )
        return {"zaktualizowane_rekordy": int(zaktualizowane.getvalue())}

@app.get("/zlecenia/{id_zlecenia}/faktura")
def pobierz_fakture(id_zlecenia: int):
    with get_db_cursor() as cur:
        cur.execute(
            "SELECT numer_faktury, kwota_netto, kwota_brutto, status_platnosci FROM FAKTURY WHERE id_zlecenia = :id",
            {"id": id_zlecenia},
        )
        row = cur.fetchone()
        if not row:
            return {"faktura": None}
        return {
            "numer_faktury": row[0],
            "kwota_netto": float(row[1]),
            "kwota_brutto": float(row[2]),
            "status_platnosci": row[3],
        }