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
  const [podgladZlecenia, setPodgladZlecenia] = useState(null);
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
    setPodgladZlecenia(null);

    const zlec = zlecenia.find((z) => z.id_zlecenia === Number(szukaneIdZlecenia));
    if (!zlec) {
      setBlad(`Nie znaleziono zlecenia o numerze #${szukaneIdZlecenia}.`);
      return;
    }
    setPodgladZlecenia(zlec);

    try {
      const res = await fetch(`${API_URL}/zlecenia/${szukaneIdZlecenia}/faktura`);
      const data = await res.json();
      if (res.ok && data.numer_faktury) {
        setFaktura(data);
      }
    } catch (err) {
      setBlad(err.message);
    }
  };

  // Statystyki KPI dla Panelu Pracownika
  const liczbaNowych = zlecenia.filter((z) => z.status === "NOWE").length;
  const liczbaWTrakcie = zlecenia.filter((z) => z.status === "W_TRAKCIE").length;
  const liczbaZakonczonych = zlecenia.filter((z) => z.status === "ZAKONCZONE").length;
  const niskieStany = czesci.filter((c) => c.stan_magazynowy <= 8).length;

  return (
    <>
      <header className="navbar">
        <div className="navbar-inner">
          <div className="brand-box">
            <div className="brand-icon">{czyPanelPracownika ? "🔧" : "🚗"}</div>
            <div>
              <h1>
                {czyPanelPracownika
                  ? "AutoSerwis Pro — Panel Pracownika"
                  : "AutoSerwis Pro — Strefa Klienta"}
              </h1>
              <div className="navbar-subtitle">
                {czyPanelPracownika
                  ? "Zarządzanie zleceniami, magazynem i obciążeniem stanowisk"
                  : "Rezerwacja wizyt online i podgląd statusu naprawy"}
              </div>
            </div>
          </div>
          <span className="navbar-badge">
            {czyPanelPracownika ? "Panel Warsztatowy" : "Portal Obsługi Klienta"}
          </span>
        </div>
      </header>

      <main className="container">
        {komunikat && <div className="alert alert-success">✓ {komunikat}</div>}
        {blad && <div className="alert alert-error">⚠ Błąd: {blad}</div>}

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
                  <label>Preferowany specjalista</label>
                  <select value={idMechanika} onChange={(e) => setIdMechanika(e.target.value)} required>
                    {mechanicy.map((m) => (
                      <option key={m.id_pracownika} value={m.id_pracownika}>
                        {m.mechanik} (aktywne zlecenia: {m.aktywne_zlecenia})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Opis problemu z pojazdem</label>
                  <input
                    type="text"
                    placeholder="np. Stuki w przednim zawieszeniu, serwis olejowy"
                    value={opisUsterki}
                    onChange={(e) => setOpisUsterki(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn-primary">
                  Wyślij zgłoszenie serwisowe
                </button>
              </form>
            </section>

            <section className="card">
              <div className="card-header">
                <h2>Status naprawy i dokumenty</h2>
              </div>
              <form onSubmit={sprawdzZlecenieKlienta} className="form-grid">
                <div className="form-group">
                  <label>Numer Twojego zlecenia (#)</label>
                  <input
                    type="number"
                    min="1"
                    value={szukaneIdZlecenia}
                    onChange={(e) => setSzukaneIdZlecenia(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn-primary">
                  Sprawdź postęp prac
                </button>
              </form>

              {podgladZlecenia && (
                <div className="status-card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong>Zlecenie #{podgladZlecenia.id_zlecenia} — {podgladZlecenia.pojazd}</strong>
                    <span className={`status-badge status-${podgladZlecenia.status}`}>
                      {podgladZlecenia.status}
                    </span>
                  </div>
                  <p style={{ fontSize: "0.85rem", color: "#475569", marginTop: "0.35rem" }}>
                    Prowadzący: <strong>{podgladZlecenia.mechanik}</strong> • Usterka: {podgladZlecenia.opis_usterki}
                  </p>

                  {podgladZlecenia.status !== "ANULOWANE" && (
                    <div className="stepper">
                      <div className={`step ${podgladZlecenia.status === "NOWE" ? "current" : "done"}`}>
                        1. Przyjęto
                      </div>
                      <div
                        className={`step ${
                          podgladZlecenia.status === "W_TRAKCIE"
                            ? "current"
                            : podgladZlecenia.status === "ZAKONCZONE"
                            ? "done"
                            : ""
                        }`}
                      >
                        2. W naprawie
                      </div>
                      <div className={`step ${podgladZlecenia.status === "ZAKONCZONE" ? "current" : ""}`}>
                        3. Gotowe
                      </div>
                    </div>
                  )}

                  <div style={{ fontSize: "0.88rem", color: "#0f172a" }}>
                    Bieżąca wartość części i usług: <strong>{podgladZlecenia.koszt_calkowity.toFixed(2)} zł netto</strong>
                  </div>
                </div>
              )}

              {faktura && (
                <div className="invoice-box">
                  <div className="invoice-header">
                    <h3>Faktura VAT {faktura.numer_faktury}</h3>
                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      onClick={() => window.print()}
                    >
                      Drukuj PDF
                    </button>
                  </div>
                  <div className="invoice-row">
                    <span>Wartość netto:</span>
                    <span>{faktura.kwota_netto.toFixed(2)} zł</span>
                  </div>
                  <div className="invoice-row">
                    <span>Podatek VAT (23%):</span>
                    <span>{(faktura.kwota_brutto - faktura.kwota_netto).toFixed(2)} zł</span>
                  </div>
                  <div className="invoice-row invoice-total">
                    <span>Razem do zapłaty:</span>
                    <span>{faktura.kwota_brutto.toFixed(2)} zł</span>
                  </div>
                  <div className="invoice-row" style={{ marginTop: "0.35rem" }}>
                    <span>Status rozliczenia:</span>
                    <strong>{faktura.status_platnosci}</strong>
                  </div>
                </div>
              )}
            </section>
          </div>
        ) : (
          <>
            <div className="kpi-grid">
              <div className="kpi-card">
                <span className="kpi-label">Nowe zgłoszenia</span>
                <span className="kpi-value">{liczbaNowych}</span>
              </div>
              <div className="kpi-card amber">
                <span className="kpi-label">W trakcie naprawy</span>
                <span className="kpi-value">{liczbaWTrakcie}</span>
              </div>
              <div className="kpi-card green">
                <span className="kpi-label">Zakończone (Faktura)</span>
                <span className="kpi-value">{liczbaZakonczonych}</span>
              </div>
              <div className="kpi-card red">
                <span className="kpi-label">Niski stan części</span>
                <span className="kpi-value">{niskieStany}</span>
              </div>
            </div>

            <section className="card">
              <div className="card-header">
                <h2>Kolejka zleceń warsztatowych</h2>
                <button className="btn-secondary btn-sm" onClick={odswiezDane}>
                  Odśwież listę
                </button>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Pojazd</th>
                      <th>Opis usterki</th>
                      <th>Mechanik</th>
                      <th>Koszt netto</th>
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
                        <td>{z.koszt_calkowity.toFixed(2)} zł</td>
                        <td>
                          <span className={`status-badge status-${z.status}`}>{z.status}</span>
                        </td>
                        <td>
                          <div className="btn-row">
                            {z.status === "NOWE" && (
                              <button
                                className="btn-primary btn-sm"
                                onClick={() => handleZmienStatus(z.id_zlecenia, "W_TRAKCIE")}
                              >
                                Rozpocznij
                              </button>
                            )}
                            {z.status === "W_TRAKCIE" && (
                              <button
                                className="btn-primary btn-sm"
                                onClick={() => handleZmienStatus(z.id_zlecenia, "ZAKONCZONE")}
                              >
                                Zakończ (Faktura)
                              </button>
                            )}
                            {(z.status === "NOWE" || z.status === "W_TRAKCIE") && (
                              <button
                                className="btn-secondary btn-sm"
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
              </div>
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
                          {c.nazwa} — {c.cena_netto.toFixed(2)} zł (stan: {c.stan_magazynowy} szt.)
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
                <div className="table-wrap">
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
                </div>
              </section>
            </div>
          </>
        )}
      </main>
    </>
  );
}