import os
from contextlib import contextmanager
import oracledb
from fastapi import HTTPException

DB_USER = os.getenv("DB_USER", "warsztat_app")
DB_PASSWORD = os.getenv("DB_PASSWORD", "AppPass123")
DB_DSN = os.getenv("DB_DSN", "oracle-db:1521/XEPDB1")

pool: oracledb.ConnectionPool | None = None

ORACLE_ERROR_MAP = {
    20001: (409, "Brak wystarczającej liczby części na magazynie"),
    20002: (400, "Zlecenie jest już zamknięte lub anulowane"),
    20003: (422, "Niedozwolone przejście statusu zlecenia"),
}

def init_pool() -> None:
    global pool
    pool = oracledb.create_pool(
        user=DB_USER,
        password=DB_PASSWORD,
        dsn=DB_DSN,
        min=2,
        max=10,
        increment=1,
    )

def close_pool() -> None:
    global pool
    if pool:
        pool.close()
        pool = None

@contextmanager
def get_db_cursor():
    if pool is None:
        raise RuntimeError("Pula połączeń z bazą nie została zainicjalizowana.")
    with pool.acquire() as conn:
        with conn.cursor() as cur:
            try:
                yield cur
                conn.commit()
            except oracledb.DatabaseError as exc:
                conn.rollback()
                (err_obj,) = exc.args
                if err_obj.code in ORACLE_ERROR_MAP:
                    status_code, default_msg = ORACLE_ERROR_MAP[err_obj.code]
                    detail = err_obj.message.splitlines()[0] if err_obj.message else default_msg
                    raise HTTPException(status_code=status_code, detail=detail)
                raise HTTPException(status_code=500, detail=f"Błąd bazy danych: {err_obj.message}")