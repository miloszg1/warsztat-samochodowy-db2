import { useEffect, useState } from "react";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export default function App() {
  const [mechanicy, setMechanicy] = useState([]);
  const [idPojazdu, setIdPojazdu] = useState(1);
  const [idMechanika, setIdMechanika] = useState(2);
  const [opisUsterki, setOpisUsterki] = useState("");
  const [idZlecenia, setIdZlecenia] = useState(1);
  const [nowyStatus, setNowyStatus] = useState("W_TRAKCIE");
  const [faktura, setFaktura] = useState(null);
  const [komunikat, setKomunikat] = useState(null);
  const [blad, setBlad] = useState(null);

  const wyczyscAlerty = () => {
    setKomunikat(null);
    setBlad(null);
  };

  const pobierzMechanikow = async () => {
    try {
      const res = await fetch(API_URL + "/raporty/mechanicy");
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Błąd pobierania raportu");
      setMechanicy(data);
    } catch (err) {
      setBlad(err.message);
    }
  };

  useEffect(() => {
    pobierzMechanikow();
  }, []);

  const handleUtworzZlecenie = async (e) => {
    e.preventDefault();
    wyczyscAlerty();
    try {
      const res = await fetch(API_URL + "/zlecenia", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_pojazdu: Number(idPojazdu),
          id_mechanika: Number(idMechanika),
          opis_usterki: opisUsterki,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Nie udało się utworzyć zlecenia");
      setKomunikat(`Utworzono zlecenie #${data.id_zlecenia} (status: ${data.status})`);
      setIdZlecenia(data.id_zlecenia);
      setOpisUsterki("");
      pobierzMechanikow();
    } catch (err) {
      setBlad(err.message);
    }
  };

  const handleZmienStatus = async (e) => {
    e.preventDefault();
    wyczyscAlerty();
    try {
      const res = await fetch(API_URL + "/zlecenia/" + idZlecenia + "/status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nowy_status: nowyStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Błąd zmiany statusu");
      setKomunikat(`Zlecenie #${data.id_zlecenia} zmieniło status na ${data.nowy_status}`);
      pobierzMechanikow();
      if (data.nowy_status === "ZAKONCZONE") await pobierzFakture(data.id_zlecenia);
    } catch (err) {
      setBlad(err.message);
    }
  };

  const pobierzFakture = async (id = idZlecenia) => {
    wyczyscAlerty();
    setFaktura(null);
    try {
      const res = await fetch(API_URL + "/zlecenia/" + id + "/faktura");
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Błąd pobierania faktury");
      if (!data.numer_faktury) {
        setKomunikat(`Brak faktury dla zlecenia #${id}`);
      } else {
        setFaktura(data);
      }
    } catch (err) {
      setBlad(err.message);
    }
  };

  return (
    <>
      <header className="navbar">
        <div className="navbar-inner">
          <h1>Warsztat Samochodowy</h1>
          <span className="navbar-badge">Oracle 21c PL/SQL + FastAPI</span>
        </div>
      </header>

      <main className="container">
        {komunikat && <div className="alert alert-success">{komunikat}</div>}
        {blad && <div className="alert alert-error">Błąd: {blad}</div>}

        <section className="card">
          <div className="card-header">
            <h2>1. Obciążenie mechaników</h2>
            <button className="btn-secondary" onClick={pobierzMechanikow}>
              Odśwież
            </button>
          </div>
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Mechanik</th>
                <th>Kierownik</th>
                <th>Aktywne zlecenia</th>
              </tr>
            </thead>
            <tbody>
              {mechanicy.map((m) => (
                <tr key={m.id_pracownika}>
                  <td>#{m.id_pracownika}</td>
                  <td><strong>{m.mechanik}</strong></td>
                  <td>{m.kierownik}</td>
                  <td>
                    <span className="pill">{m.aktywne_zlecenia}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <div className="grid-2">
          <section className="card">
            <div className="card-header">
              <h2>2. Nowe zlecenie</h2>
            </div>
            <form onSubmit={handleUtworzZlecenie} className="form-grid">
              <div className="form-group">
                <label>ID Pojazdu</label>
                <input
                  type="number"
                  value={idPojazdu}
                  onChange={(e) => setIdPojazdu(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>ID Mechanika</label>
                <input
                  type="number"
                  value={idMechanika}
                  onChange={(e) => setIdMechanika(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>Opis usterki</label>
                <input
                  type="text"
                  placeholder="np. Wymiana oleju i filtrów"
                  value={opisUsterki}
                  onChange={(e) => setOpisUsterki(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn-primary">
                Utwórz zlecenie
              </button>
            </form>
          </section>

          <section className="card">
            <div className="card-header">
              <h2>3. Status zlecenia i faktura</h2>
            </div>
            <form onSubmit={handleZmienStatus} className="form-grid">
              <div className="form-group">
                <label>ID Zlecenia</label>
                <input
                  type="number"
                  value={idZlecenia}
                  onChange={(e) => setIdZlecenia(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>Docelowy status</label>
                <select value={nowyStatus} onChange={(e) => setNowyStatus(e.target.value)}>
                  <option value="W_TRAKCIE">W_TRAKCIE</option>
                  <option value="ZAKONCZONE">ZAKONCZONE (auto-faktura)</option>
                  <option value="ANULOWANE">ANULOWANE</option>
                </select>
              </div>
              <div className="btn-row">
                <button type="submit" className="btn-primary">
                  Zmień status
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => pobierzFakture(idZlecenia)}
                >
                  Pobierz fakturę
                </button>
              </div>
            </form>

            {faktura && (
              <div className="invoice-box">
                <h3>Faktura {faktura.numer_faktury}</h3>
                <div className="invoice-row">
                  <span>Kwota netto:</span>
                  <span>{faktura.kwota_netto.toFixed(2)} zł</span>
                </div>
                <div className="invoice-row invoice-total">
                  <span>Kwota brutto (23% VAT):</span>
                  <span>{faktura.kwota_brutto.toFixed(2)} zł</span>
                </div>
                <div className="invoice-row">
                  <span>Status płatności:</span>
                  <span>{faktura.status_platnosci}</span>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </>
  );
}