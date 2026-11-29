from contextlib import asynccontextmanager
from fastapi import FastAPI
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

class StatusUpdate(BaseModel):
    nowy_status: str

class WaloryzacjaRequest(BaseModel):
    procent_zmiany: float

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
    with get_db_cursor() as cur:
        cur.callproc(
            "PKG_WARSZTAT.DODAJ_CZESC_DO_ZLECENIA",
            [id_zlecenia, payload.id_czesci, payload.ilosc],
        )
        return {"message": "Część dodana do zlecenia i zdjęta ze stanu magazynowego."}

@app.patch("/zlecenia/{id_zlecenia}/status")
def zmien_status(id_zlecenia: int, payload: StatusUpdate):
    with get_db_cursor() as cur:
        cur.callproc(
            "PKG_WARSZTAT.ZMIEN_STATUS_ZLECENIA",
            [id_zlecenia, payload.nowy_status],
        )
        return {"id_zlecenia": id_zlecenia, "nowy_status": payload.nowy_status}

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