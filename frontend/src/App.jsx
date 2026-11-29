import { useEffect, useState } from "react";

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

  const wyczyscAlerty = () => { setKomunikat(null); setBlad(null); };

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

  useEffect(() => { pobierzMechanikow(); }, []);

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
      setKomunikat("Utworzono zlecenie #" + data.id_zlecenia + " (status: " + data.status + ")");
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
      setKomunikat("Zlecenie #" + data.id_zlecenia + " zmieniło status na " + data.nowy_status);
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
        setKomunikat("Brak faktury dla zlecenia #" + id);
      } else {
        setFaktura(data);
      }
    } catch (err) {
      setBlad(err.message);
    }
  };

  return (
    <div style={{ maxWidth: 860, margin: "2rem auto", fontFamily: "system-ui, sans-serif", padding: "0 1rem" }}>
      <h1>Warsztat Samochodowy - Panel Oracle PL/SQL</h1>
      {komunikat && <div style={{ padding: "0.75rem", background: "#e6f4ea", border: "1px solid #34a853", marginBottom: "1rem" }}>{komunikat}</div>}
      {blad && <div style={{ padding: "0.75rem", background: "#fce8e6", border: "1px solid #d93025", marginBottom: "1rem" }}>Błąd: {blad}</div>}

      <section style={{ marginBottom: "2rem" }}>
        <h2>1. Obciążenie mechaników</h2>
        <button onClick={pobierzMechanikow}>Odśwież</button>
        <table border="1" cellPadding="8" style={{ width: "100%", borderCollapse: "collapse", marginTop: "0.5rem" }}>
          <thead><tr><th>ID</th><th>Mechanik</th><th>Kierownik</th><th>Aktywne zlecenia</th></tr></thead>
          <tbody>
            {mechanicy.map((m) => (
              <tr key={m.id_pracownika}>
                <td>{m.id_pracownika}</td><td>{m.mechanik}</td><td>{m.kierownik}</td><td>{m.aktywne_zlecenia}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section style={{ marginBottom: "2rem", padding: "1rem", border: "1px solid #ddd" }}>
        <h2>2. Nowe zlecenie</h2>
        <form onSubmit={handleUtworzZlecenie} style={{ display: "grid", gap: "0.75rem" }}>
          <label>ID Pojazdu: <input type="number" value={idPojazdu} onChange={(e) => setIdPojazdu(e.target.value)} required /></label>
          <label>ID Mechanika: <input type="number" value={idMechanika} onChange={(e) => setIdMechanika(e.target.value)} required /></label>
          <label>Opis usterki: <input type="text" value={opisUsterki} onChange={(e) => setOpisUsterki(e.target.value)} required /></label>
          <button type="submit">Utwórz zlecenie</button>
        </form>
      </section>

      <section style={{ padding: "1rem", border: "1px solid #ddd" }}>
        <h2>3. Status zlecenia i automatyczna faktura</h2>
        <form onSubmit={handleZmienStatus} style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <label>ID Zlecenia: <input type="number" value={idZlecenia} onChange={(e) => setIdZlecenia(e.target.value)} required /></label>
          <select value={nowyStatus} onChange={(e) => setNowyStatus(e.target.value)}>
            <option value="W_TRAKCIE">W_TRAKCIE</option>
            <option value="ZAKONCZONE">ZAKONCZONE (auto-faktura)</option>
            <option value="ANULOWANE">ANULOWANE</option>
          </select>
          <button type="submit">Zmień status</button>
          <button type="button" onClick={() => pobierzFakture(idZlecenia)}>Pobierz fakturę</button>
        </form>
        {faktura && (
          <div style={{ marginTop: "1rem", padding: "1rem", background: "#f8f9fa", border: "1px solid #ccc" }}>
            <h3>Faktura {faktura.numer_faktury}</h3>
            <p>Kwota netto: {faktura.kwota_netto.toFixed(2)} zł</p>
            <p>Kwota brutto (23% VAT): {faktura.kwota_brutto.toFixed(2)} zł</p>
            <p>Status płatności: {faktura.status_platnosci}</p>
          </div>
        )}
      </section>
    </div>
  );
}