import { useEffect, useState } from "react";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export default function App() {
  const czyPanelPracownika = window.location.pathname.startsWith("/pracownik");

  const [mechanicy, setMechanicy] = useState([]);
  const [pojazdy, setPojazdy] = useState([]);
  const [czesci, setCzesci] = useState([]);
  const [zlecenia, setZlecenia] = useState([]);

  // Formularz klienta
  const [idPojazdu, setIdPojazdu] = useState("");
  const [idMechanika, setIdMechanika] = useState("");
  const [opisUsterki, setOpisUsterki] = useState("");
  const [szukaneIdZlecenia, setSzukaneIdZlecenia] = useState(1);
  const [faktura, setFaktura] = useState(null);

  // Formularz pracownika (dodawanie części)
  const [wybraneZlecenieCzesc, setWybraneZlecenieCzesc] = useState("");
  const [wybranaCzesc, setWybranaCzesc] = useState("");
  const [iloscCzesci, setIloscCzesci] = useState(1);

  const [komunikat, setKomunikat] = useState(null);
  const [blad, setBlad] = useState(null);

  const wyczyscAlerty = () => {
    setKomunikat(null);
    setBlad(null);
  };

  const odswiezDane = async () => {
    try {
      const [resMech, resPoj, resCzesci, resZlec] = await Promise.all([
        fetch(`${API_URL}/raporty/mechanicy`),
        fetch(`${API_URL}/pojazdy`),
        fetch(`${API_URL}/czesci`),
        fetch(`${API_URL}/zlecenia`),
      ]);
      const [dMech, dPoj, dCzesci, dZlec] = await Promise.all([
        resMech.json(),
        resPoj.json(),
        resCzesci.json(),
        resZlec.json(),
      ]);
      setMechanicy(dMech);
      setPojazdy(dPoj);
      setCzesci(dCzesci);
      setZlecenia(dZlec);

      if (dPoj.length > 0 && !idPojazdu) setIdPojazdu(dPoj[0].id_pojazdu);
      if (dMech.length > 0 && !idMechanika) setIdMechanika(dMech[0].id_pracownika);
      if (dCzesci.length > 0 && !wybranaCzesc) setWybranaCzesc(dCzesci[0].id_czesci);
      if (dZlec.length > 0 && !wybraneZlecenieCzesc) setWybraneZlecenieCzesc(dZlec[0].id_zlecenia);
    } catch (err) {
      setBlad("Błąd połączenia z serwerem: " + err.message);
    }
  };

  useEffect(() => {
    odswiezDane();
  }, []);

  const handleZglosUsterke = async (e) => {
    e.preventDefault();
    wyczyscAlerty();
    try {
      const res = await fetch(`${API_URL}/zlecenia`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_pojazdu: Number(idPojazdu),
          id_mechanika: Number(idMechanika),
          opis_usterki: opisUsterki,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Nie udało się utworzyć zgłoszenia");
      setKomunikat(`Zgłoszenie przyjęte! Numer Twojego zlecenia to #${data.id_zlecenia}.`);
      setSzukaneIdZlecenia(data.id_zlecenia);
      setOpisUsterki("");
      odswiezDane();
    } catch (err) {
      setBlad(err.message);
    }
  };

  const handleZmienStatus = async (idZlec, nowyStatus) => {
    wyczyscAlerty();
    try {
      const res = await fetch(`${API_URL}/zlecenia/${idZlec}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nowy_status: nowyStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Błąd zmiany statusu");
      setKomunikat(
        nowyStatus === "ZAKONCZONE"
          ? `Zlecenie #${idZlec} zakończone. Wyzwalacz Oracle automatycznie wystawił fakturę!`
          : `Zlecenie #${idZlec} zmieniło status na ${nowyStatus}.`
      );
      odswiezDane();
    } catch (err) {
      setBlad(err.message);
    }
  };

  const handleDodajCzesc = async (e) => {
    e.preventDefault();
    wyczyscAlerty();
    try {
      const res = await fetch(`${API_URL}/zlecenia/${wybraneZlecenieCzesc}/czesci`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_czesci: Number(wybranaCzesc),
          ilosc: Number(iloscCzesci),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Błąd dodawania części");
      setKomunikat(`Dodano część do zlecenia #${wybraneZlecenieCzesc} i zaktualizowano stan magazynowy.`);
      odswiezDane();
    } catch (err) {
      setBlad(err.message);
    }
  };

  const sprawdzZlecenieKlienta = async (e) => {
    e.preventDefault();
    wyczyscAlerty();
    setFaktura(null);
    try {
      const res = await fetch(`${API_URL}/zlecenia/${szukaneIdZlecenia}/faktura`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Błąd sprawdzania zlecenia");
      if (!data.numer_faktury) {
        const zlec = zlecenia.find((z) => z.id_zlecenia === Number(szukaneIdZlecenia));
        if (!zlec) {
          setBlad(`Nie znaleziono zlecenia #${szukaneIdZlecenia}.`);
        } else {
          setKomunikat(
            `Zlecenie #${zlec.id_zlecenia} (${zlec.pojazd}) ma obecnie status: ${zlec.status}. Faktura pojawi się po zakończeniu naprawy.`
          );
        }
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
          <h1>
            {czyPanelPracownika
              ? "Warsztat Samochodowy — Panel Pracownika"
              : "Warsztat Samochodowy — Strefa Klienta"}
          </h1>
          {czyPanelPracownika ? (
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="tab-btn active"
              style={{ textDecoration: "none" }}
            >
              Otwórz Strefę Klienta w nowej karcie ↗
            </a>
          ) : (
            <span className="navbar-badge">Portal Obsługi Klienta</span>
          )}
        </div>
      </header>

      <main className="container">
        {komunikat && <div className="alert alert-success">{komunikat}</div>}
        {blad && <div className="alert alert-error">Błąd: {blad}</div>}

        {!czyPanelPracownika ? (
          <div className="grid-2">
            <section className="card">
              <div className="card-header">
                <h2>Umów wizytę / Zgłoś usterkę</h2>
              </div>
              <form onSubmit={handleZglosUsterke} className="form-grid">
                <div className="form-group">
                  <label>Wybierz swój pojazd</label>
                  <select value={idPojazdu} onChange={(e) => setIdPojazdu(e.target.value)} required>
                    {pojazdy.map((p) => (
                      <option key={p.id_pojazdu} value={p.id_pojazdu}>
                        {p.etykieta}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Preferowany mechanik</label>
                  <select value={idMechanika} onChange={(e) => setIdMechanika(e.target.value)} required>
                    {mechanicy.map((m) => (
                      <option key={m.id_pracownika} value={m.id_pracownika}>
                        {m.mechanik} (aktywne: {m.aktywne_zlecenia})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Opis problemu z autem</label>
                  <input
                    type="text"
                    placeholder="np. Stuki w zawieszeniu, wymiana oleju"
                    value={opisUsterki}
                    onChange={(e) => setOpisUsterki(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn-primary">
                  Wyślij zgłoszenie
                </button>
              </form>
            </section>

            <section className="card">
              <div className="card-header">
                <h2>Sprawdź status naprawy i fakturę</h2>
              </div>
              <form onSubmit={sprawdzZlecenieKlienta} className="form-grid">
                <div className="form-group">
                  <label>Podaj numer swojego zlecenia (#)</label>
                  <input
                    type="number"
                    min="1"
                    value={szukaneIdZlecenia}
                    onChange={(e) => setSzukaneIdZlecenia(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn-primary">
                  Sprawdź status / Pobierz fakturę
                </button>
              </form>

              {faktura && (
                <div className="invoice-box">
                  <h3>Faktura {faktura.numer_faktury}</h3>
                  <div className="invoice-row">
                    <span>Kwota netto:</span>
                    <span>{faktura.kwota_netto.toFixed(2)} zł</span>
                  </div>
                  <div className="invoice-row invoice-total">
                    <span>Do zapłaty brutto (23% VAT):</span>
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
        ) : (
          <>
            <section className="card">
              <div className="card-header">
                <h2>Kolejka zleceń warsztatowych</h2>
                <button className="btn-secondary" onClick={odswiezDane}>
                  Odśwież
                </button>
              </div>
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Pojazd</th>
                    <th>Usterka</th>
                    <th>Mechanik</th>
                    <th>Status</th>
                    <th>Akcje</th>
                  </tr>
                </thead>
                <tbody>
                  {zlecenia.map((z) => (
                    <tr key={z.id_zlecenia}>
                      <td>
                        <strong>#{z.id_zlecenia}</strong>
                      </td>
                      <td>{z.pojazd}</td>
                      <td>{z.opis_usterki}</td>
                      <td>{z.mechanik}</td>
                      <td>
                        <span className={`status-badge status-${z.status}`}>{z.status}</span>
                      </td>
                      <td>
                        <div className="btn-row">
                          {z.status === "NOWE" && (
                            <button
                              className="btn-primary"
                              onClick={() => handleZmienStatus(z.id_zlecenia, "W_TRAKCIE")}
                            >
                              Rozpocznij
                            </button>
                          )}
                          {z.status === "W_TRAKCIE" && (
                            <button
                              className="btn-primary"
                              onClick={() => handleZmienStatus(z.id_zlecenia, "ZAKONCZONE")}
                            >
                              Zakończ (Faktura)
                            </button>
                          )}
                          {(z.status === "NOWE" || z.status === "W_TRAKCIE") && (
                            <button
                              className="btn-secondary"
                              onClick={() => handleZmienStatus(z.id_zlecenia, "ANULOWANE")}
                            >
                              Anuluj
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <div className="grid-2">
              <section className="card">
                <div className="card-header">
                  <h2>Pobierz część z magazynu do zlecenia</h2>
                </div>
                <form onSubmit={handleDodajCzesc} className="form-grid">
                  <div className="form-group">
                    <label>Wybierz zlecenie</label>
                    <select
                      value={wybraneZlecenieCzesc}
                      onChange={(e) => setWybraneZlecenieCzesc(e.target.value)}
                    >
                      {zlecenia.map((z) => (
                        <option key={z.id_zlecenia} value={z.id_zlecenia}>
                          #{z.id_zlecenia} — {z.pojazd} ({z.status})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Część z magazynu</label>
                    <select
                      value={wybranaCzesc}
                      onChange={(e) => setWybranaCzesc(e.target.value)}
                    >
                      {czesci.map((c) => (
                        <option key={c.id_czesci} value={c.id_czesci}>
                          {c.nazwa} — {c.cena_netto} zł (stan: {c.stan_magazynowy} szt.)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Ilość (szt.)</label>
                    <input
                      type="number"
                      min="1"
                      value={iloscCzesci}
                      onChange={(e) => setIloscCzesci(e.target.value)}
                      required
                    />
                  </div>
                  <button type="submit" className="btn-primary">
                    Dodaj część do zlecenia
                  </button>
                </form>
              </section>

              <section className="card">
                <div className="card-header">
                  <h2>Obciążenie mechaników</h2>
                </div>
                <table>
                  <thead>
                    <tr>
                      <th>Mechanik</th>
                      <th>Kierownik</th>
                      <th>Aktywne</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mechanicy.map((m) => (
                      <tr key={m.id_pracownika}>
                        <td>
                          <strong>{m.mechanik}</strong>
                        </td>
                        <td>{m.kierownik}</td>
                        <td>
                          <span className="pill">{m.aktywne_zlecenia}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            </div>
          </>
        )}
      </main>
    </>
  );
}