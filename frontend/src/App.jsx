import { useEffect, useRef, useState } from "react";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export default function App() {
  const czyPanelPracownika = window.location.pathname.startsWith("/pracownik");
  const audioRef = useRef(null);
  const [muzykaGra, setMuzykaGra] = useState(false);

  const [mechanicy, setMechanicy] = useState([]);
  const [pojazdy, setPojazdy] = useState([]);
  const [czesci, setCzesci] = useState([]);
  const [uslugi, setUslugi] = useState([]);
  const [zlecenia, setZlecenia] = useState([]);
  const [zamowieniaMagazynowe, setZamowieniaMagazynowe] = useState([]);
  const [faktury, setFaktury] = useState([]);

  // Strefa klienta: formularz zgłoszenia i podgląd statusu/faktury
  const [idPojazdu, setIdPojazdu] = useState("");
  const [idMechanika, setIdMechanika] = useState("");
  const [opisUsterki, setOpisUsterki] = useState("");
  const [szukaneIdZlecenia, setSzukaneIdZlecenia] = useState(1);
  const [podgladZlecenia, setPodgladZlecenia] = useState(null);
  const [faktura, setFaktura] = useState(null);

  // Strefa klienta: historia pojazdu
  const [wybranyPojazdHistoria, setWybranyPojazdHistoria] = useState("");
  const [historiaPojazdu, setHistoriaPojazdu] = useState([]);

  // Strefa klienta: rejestracja nowego klienta i pojazdu
  const [nowyKlient, setNowyKlient] = useState({
    imie: "",
    nazwisko: "",
    telefon: "",
    email: "",
    nip: "",
    vin: "",
    nr_rejestracyjny: "",
    marka: "",
    model: "",
    rocznik: 2020,
  });

  // Panel pracownika: filtry kolejki zleceń
  const [szukajFraza, setSzukajFraza] = useState("");
  const [filtrStatus, setFiltrStatus] = useState("WSZYSTKIE");

  // Panel pracownika: dodawanie części i usług
  const [wybraneZlecenieCzesc, setWybraneZlecenieCzesc] = useState("");
  const [wybranaCzesc, setWybranaCzesc] = useState("");
  const [iloscCzesci, setIloscCzesci] = useState(1);

  const [wybraneZlecenieUsluga, setWybraneZlecenieUsluga] = useState("");
  const [wybranaUsluga, setWybranaUsluga] = useState("");
  const [iloscUslugi, setIloscUslugi] = useState(1);

  // Panel pracownika: waloryzacja i nowa część w magazynie
  const [procentWaloryzacji, setProcentWaloryzacji] = useState(5);
  const [nowaCzesc, setNowaCzesc] = useState({
    nazwa: "",
    numer_katalogowy: "",
    stan_magazynowy: 10,
    stan_minimalny: 5,
    cena_netto: 50,
  });

  // Podgląd wybranej faktury w panelu pracownika
  const [podgladFakturyPracownik, setPodgladFakturyPracownik] = useState(null);

  const [komunikat, setKomunikat] = useState(null);
  const [blad, setBlad] = useState(null);

  const wyczyscAlerty = () => {
    setKomunikat(null);
    setBlad(null);
  };

  const uruchomMuzykeDozynkowa = () => {
    try {
      if (!audioRef.current) {
        audioRef.current = new Audio("/sounds/blackberry-dozynkowa.mp3");
        audioRef.current.onended = () => setMuzykaGra(false);
        audioRef.current.ontimeupdate = () => {
          if (audioRef.current && audioRef.current.currentTime >= 45) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
            setMuzykaGra(false);
          }
        };
      }
      audioRef.current.currentTime = 0;
      audioRef.current
        .play()
        .then(() => setMuzykaGra(true))
        .catch(() => {
          setBlad("Nie udało się odtworzyć pliku /sounds/blackberry-dozynkowa.mp3.");
        });
    } catch {
      setMuzykaGra(false);
    }
  };

  const zatrzymajMuzyke = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setMuzykaGra(false);
    }
  };

  const odswiezDane = async () => {
    try {
      const [resMech, resPoj, resCzesci, resUslugi, resZlec, resZam, resFakt] = await Promise.all([
        fetch(`${API_URL}/raporty/mechanicy`),
        fetch(`${API_URL}/pojazdy`),
        fetch(`${API_URL}/czesci`),
        fetch(`${API_URL}/uslugi`),
        fetch(`${API_URL}/zlecenia`),
        fetch(`${API_URL}/zamowienia-magazynowe`),
        fetch(`${API_URL}/faktury`),
      ]);
      const [dMech, dPoj, dCzesci, dUslugi, dZlec, dZam, dFakt] = await Promise.all([
        resMech.json(),
        resPoj.json(),
        resCzesci.json(),
        resUslugi.json(),
        resZlec.json(),
        resZam.json(),
        resFakt.json(),
      ]);
      setMechanicy(dMech);
      setPojazdy(dPoj);
      setCzesci(dCzesci);
      setUslugi(dUslugi);
      setZlecenia(dZlec);
      setZamowieniaMagazynowe(dZam);
      setFaktury(dFakt);

      if (dPoj.length > 0 && !idPojazdu) setIdPojazdu(dPoj[0].id_pojazdu);
      if (dPoj.length > 0 && !wybranyPojazdHistoria) {
        setWybranyPojazdHistoria(dPoj[0].id_pojazdu);
        pobierzHistoriePojazdu(dPoj[0].id_pojazdu);
      }
      if (dMech.length > 0 && !idMechanika) setIdMechanika(dMech[0].id_pracownika);
      if (dCzesci.length > 0 && !wybranaCzesc) setWybranaCzesc(dCzesci[0].id_czesci);
      if (dUslugi.length > 0 && !wybranaUsluga) setWybranaUsluga(dUslugi[0].id_uslugi);

      const otwarteZlecenia = dZlec.filter((z) => z.status === "NOWE" || z.status === "W_TRAKCIE");
      if (otwarteZlecenia.length > 0) {
        if (!wybraneZlecenieCzesc) setWybraneZlecenieCzesc(otwarteZlecenia[0].id_zlecenia);
        if (!wybraneZlecenieUsluga) setWybraneZlecenieUsluga(otwarteZlecenia[0].id_zlecenia);
      } else if (dZlec.length > 0) {
        if (!wybraneZlecenieCzesc) setWybraneZlecenieCzesc(dZlec[0].id_zlecenia);
        if (!wybraneZlecenieUsluga) setWybraneZlecenieUsluga(dZlec[0].id_zlecenia);
      }
    } catch (err) {
      setBlad("Błąd połączenia z serwerem: " + err.message);
    }
  };

  useEffect(() => {
    odswiezDane();
    return () => {
      if (audioRef.current) audioRef.current.pause();
    };
  }, []);

  const pobierzHistoriePojazdu = async (idPoj) => {
    if (!idPoj) return;
    try {
      const res = await fetch(`${API_URL}/pojazdy/${idPoj}/historia`);
      const data = await res.json();
      if (res.ok) setHistoriaPojazdu(data);
    } catch {
      setHistoriaPojazdu([]);
    }
  };

  const handleRejestracjaKlientaPojazdu = async (e) => {
    e.preventDefault();
    wyczyscAlerty();
    try {
      const res = await fetch(`${API_URL}/klienci-pojazdy`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...nowyKlient,
          rocznik: Number(nowyKlient.rocznik),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Nie udało się zarejestrować pojazdu");
      setKomunikat(data.message);
      setIdPojazdu(data.id_pojazdu);
      setNowyKlient({
        imie: "",
        nazwisko: "",
        telefon: "",
        email: "",
        nip: "",
        vin: "",
        nr_rejestracyjny: "",
        marka: "",
        model: "",
        rocznik: 2020,
      });
      odswiezDane();
    } catch (err) {
      setBlad(err.message);
    }
  };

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

      if (nowyStatus === "ZAKONCZONE") {
        uruchomMuzykeDozynkowa();
        setKomunikat(
          `Zlecenie #${idZlec} zakończone! Faktura wystawiona automatycznie — gra Sentino: Blackberry (wersja dożynkowa).`
        );
      } else {
        setKomunikat(`Zlecenie #${idZlec} zmieniło status na ${nowyStatus}.`);
      }
      odswiezDane();
    } catch (err) {
      setBlad(err.message);
    }
  };

  const handleOplacFakture = async (idFaktury) => {
    wyczyscAlerty();
    try {
      const res = await fetch(`${API_URL}/faktury/${idFaktury}/oplac`, {
        method: "PATCH",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Błąd oznaczania płatności");
      setKomunikat(data.message);
      odswiezDane();
    } catch (err) {
      setBlad(err.message);
    }
  };

  const handlePodgladFakturyPracownik = async (idZlecenia) => {
    wyczyscAlerty();
    try {
      const res = await fetch(`${API_URL}/zlecenia/${idZlecenia}/faktura`);
      const data = await res.json();
      if (res.ok && data.numer_faktury) {
        setPodgladFakturyPracownik({ ...data, id_zlecenia: idZlecenia });
      }
    } catch (err) {
      setBlad(err.message);
    }
  };

  const handleWaloryzacja = async (e) => {
    e.preventDefault();
    wyczyscAlerty();
    try {
      const res = await fetch(`${API_URL}/czesci/waloryzacja`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ procent_zmiany: Number(procentWaloryzacji) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Błąd waloryzacji cen");
      setKomunikat(
        `Zwaloryzowano ceny o ${procentWaloryzacji}% dla ${data.zaktualizowane_rekordy} pozycji w magazynie.`
      );
      odswiezDane();
    } catch (err) {
      setBlad(err.message);
    }
  };

  const handleDodajNowaCzescMagazyn = async (e) => {
    e.preventDefault();
    wyczyscAlerty();
    try {
      const res = await fetch(`${API_URL}/czesci`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...nowaCzesc,
          stan_magazynowy: Number(nowaCzesc.stan_magazynowy),
          stan_minimalny: Number(nowaCzesc.stan_minimalny),
          cena_netto: Number(nowaCzesc.cena_netto),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Nie udało się dodać części");
      setKomunikat(data.message);
      setNowaCzesc({
        nazwa: "",
        numer_katalogowy: "",
        stan_magazynowy: 10,
        stan_minimalny: 5,
        cena_netto: 50,
      });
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
      setKomunikat(`Dodano część do zlecenia #${wybraneZlecenieCzesc} i zaktualizowano koszt naprawy.`);
      odswiezDane();
    } catch (err) {
      setBlad(err.message);
    }
  };

  const handleDodajUsluge = async (e) => {
    e.preventDefault();
    wyczyscAlerty();
    try {
      const res = await fetch(`${API_URL}/zlecenia/${wybraneZlecenieUsluga}/uslugi`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_uslugi: Number(wybranaUsluga),
          ilosc: Number(iloscUslugi),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Błąd dodawania usługi");
      setKomunikat(`Doliczono usługę (robociznę) do zlecenia #${wybraneZlecenieUsluga} i zaktualizowano koszt naprawy.`);
      odswiezDane();
    } catch (err) {
      setBlad(err.message);
    }
  };

  const handleOdbierzDostawe = async (idZamowienia) => {
    wyczyscAlerty();
    try {
      const res = await fetch(`${API_URL}/zamowienia-magazynowe/${idZamowienia}/odbierz`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Błąd przyjęcia dostawy");
      setKomunikat(data.message);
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

  const przefiltrowaneZlecenia = zlecenia.filter((z) => {
    const pasujeStatus = filtrStatus === "WSZYSTKIE" || z.status === filtrStatus;
    const fraza = szukajFraza.toLowerCase();
    const pasujeFraza =
      !fraza ||
      String(z.id_zlecenia).includes(fraza) ||
      z.pojazd.toLowerCase().includes(fraza) ||
      z.klient.toLowerCase().includes(fraza) ||
      z.mechanik.toLowerCase().includes(fraza) ||
      z.opis_usterki.toLowerCase().includes(fraza);
    return pasujeStatus && pasujeFraza;
  });

  const liczbaNowych = zlecenia.filter((z) => z.status === "NOWE").length;
  const liczbaWTrakcie = zlecenia.filter((z) => z.status === "W_TRAKCIE").length;
  const liczbaZakonczonych = zlecenia.filter((z) => z.status === "ZAKONCZONE").length;
  const krytyczneCzesci = czesci.filter((c) => c.stan_magazynowy <= c.stan_minimalny);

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
                  ? "Zarządzanie zleceniami, robocizną, magazynem i zaopatrzeniem"
                  : "Rezerwacja wizyt online, rejestracja pojazdu i historia serwisowa"}
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
            {muzykaGra && (
              <button type="button" className="btn-primary btn-sm" onClick={zatrzymajMuzyke}>
                ⏹ Zatrzymaj: Blackberry (Dożynkowa)
              </button>
            )}
            <span className="navbar-badge">
              {czyPanelPracownika ? "Panel Warsztatowy" : "Portal Obsługi Klienta"}
            </span>
          </div>
        </div>
      </header>

      <main className="container">
        {komunikat && <div className="alert alert-success">✓ {komunikat}</div>}
        {blad && <div className="alert alert-error">⚠ Błąd: {blad}</div>}

        {!czyPanelPracownika ? (
          <>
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
                  <h2>Status naprawy i faktura VAT</h2>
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
                      <strong>
                        Zlecenie #{podgladZlecenia.id_zlecenia} — {podgladZlecenia.pojazd}
                      </strong>
                      <span className={`status-badge status-${podgladZlecenia.status}`}>
                        {podgladZlecenia.status}
                      </span>
                    </div>
                    <p style={{ fontSize: "0.85rem", color: "#475569", marginTop: "0.35rem" }}>
                      Prowadzący: <strong>{podgladZlecenia.mechanik}</strong> • Usterka:{" "}
                      {podgladZlecenia.opis_usterki}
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
                      Bieżąca wartość części i usług:{" "}
                      <strong>{podgladZlecenia.koszt_calkowity.toFixed(2)} zł netto</strong>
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
                    {faktura.pozycje && faktura.pozycje.length > 0 && (
                      <div style={{ margin: "0.5rem 0", fontSize: "0.84rem" }}>
                        {faktura.pozycje.map((poz, idx) => (
                          <div key={idx} className="invoice-row">
                            <span>
                              [{poz.typ}] {poz.nazwa} ({poz.ilosc} x {poz.cena.toFixed(2)} zł)
                            </span>
                            <span>{(poz.ilosc * poz.cena).toFixed(2)} zł</span>
                          </div>
                        ))}
                      </div>
                    )}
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

            <div className="grid-2">
              <section className="card">
                <div className="card-header">
                  <h2>Rejestracja nowego klienta i pojazdu</h2>
                </div>
                <form onSubmit={handleRejestracjaKlientaPojazdu} className="form-grid">
                  <div className="grid-2">
                    <div className="form-group">
                      <label>Imię</label>
                      <input
                        type="text"
                        value={nowyKlient.imie}
                        onChange={(e) => setNowyKlient({ ...nowyKlient, imie: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Nazwisko</label>
                      <input
                        type="text"
                        value={nowyKlient.nazwisko}
                        onChange={(e) => setNowyKlient({ ...nowyKlient, nazwisko: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div className="grid-2">
                    <div className="form-group">
                      <label>Telefon</label>
                      <input
                        type="text"
                        placeholder="np. 500-600-700"
                        value={nowyKlient.telefon}
                        onChange={(e) => setNowyKlient({ ...nowyKlient, telefon: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>E-mail (opcjonalnie)</label>
                      <input
                        type="email"
                        value={nowyKlient.email}
                        onChange={(e) => setNowyKlient({ ...nowyKlient, email: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="grid-2">
                    <div className="form-group">
                      <label>Marka pojazdu</label>
                      <input
                        type="text"
                        placeholder="np. Audi"
                        value={nowyKlient.marka}
                        onChange={(e) => setNowyKlient({ ...nowyKlient, marka: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Model</label>
                      <input
                        type="text"
                        placeholder="np. A4 B9"
                        value={nowyKlient.model}
                        onChange={(e) => setNowyKlient({ ...nowyKlient, model: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div className="grid-2">
                    <div className="form-group">
                      <label>Nr rejestracyjny</label>
                      <input
                        type="text"
                        placeholder="np. RZ 12345"
                        value={nowyKlient.nr_rejestracyjny}
                        onChange={(e) =>
                          setNowyKlient({ ...nowyKlient, nr_rejestracyjny: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Rocznik</label>
                      <input
                        type="number"
                        min="1950"
                        max="2030"
                        value={nowyKlient.rocznik}
                        onChange={(e) => setNowyKlient({ ...nowyKlient, rocznik: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Numer VIN (17 znaków)</label>
                    <input
                      type="text"
                      maxLength="17"
                      placeholder="np. WAUZZZ8K9BA012345"
                      value={nowyKlient.vin}
                      onChange={(e) => setNowyKlient({ ...nowyKlient, vin: e.target.value })}
                      required
                    />
                  </div>
                  <button type="submit" className="btn-primary">
                    Zarejestruj pojazd w bazie
                  </button>
                </form>
              </section>

              <section className="card">
                <div className="card-header">
                  <h2>Książka serwisowa pojazdu</h2>
                </div>
                <div className="form-group" style={{ marginBottom: "1rem" }}>
                  <label>Wybierz pojazd z bazy</label>
                  <select
                    value={wybranyPojazdHistoria}
                    onChange={(e) => {
                      setWybranyPojazdHistoria(e.target.value);
                      pobierzHistoriePojazdu(e.target.value);
                    }}
                  >
                    {pojazdy.map((p) => (
                      <option key={p.id_pojazdu} value={p.id_pojazdu}>
                        {p.etykieta}
                      </option>
                    ))}
                  </select>
                </div>

                {historiaPojazdu.length === 0 ? (
                  <p style={{ color: "#64748b", fontSize: "0.9rem" }}>
                    Brak historii wizyt dla wybranego pojazdu.
                  </p>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Zlecenie</th>
                          <th>Data</th>
                          <th>Usterka</th>
                          <th>Status</th>
                          <th>Koszt netto</th>
                        </tr>
                      </thead>
                      <tbody>
                        {historiaPojazdu.map((h) => (
                          <tr key={h.id_zlecenia}>
                            <td>
                              <strong>#{h.id_zlecenia}</strong>
                            </td>
                            <td>{h.data_przyjecia}</td>
                            <td>{h.opis_usterki}</td>
                            <td>
                              <span className={`status-badge status-${h.status}`}>{h.status}</span>
                            </td>
                            <td>
                              <strong>{h.koszt_calkowity.toFixed(2)} zł</strong>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          </>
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
                <span className="kpi-label">Braki / Niski stan</span>
                <span className="kpi-value">{krytyczneCzesci.length}</span>
              </div>
            </div>

            <section className="card">
              <div className="card-header">
                <h2>Kolejka zleceń warsztatowych</h2>
                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                  <input
                    type="text"
                    placeholder="Szukaj nr rej., klienta, usterki..."
                    value={szukajFraza}
                    onChange={(e) => setSzukajFraza(e.target.value)}
                    style={{ width: "230px" }}
                  />
                  <select value={filtrStatus} onChange={(e) => setFiltrStatus(e.target.value)}>
                    <option value="WSZYSTKIE">Wszystkie statusy</option>
                    <option value="NOWE">NOWE</option>
                    <option value="W_TRAKCIE">W_TRAKCIE</option>
                    <option value="ZAKONCZONE">ZAKONCZONE</option>
                    <option value="ANULOWANE">ANULOWANE</option>
                  </select>
                  <button className="btn-secondary btn-sm" onClick={odswiezDane}>
                    Odśwież
                  </button>
                </div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Pojazd / Klient</th>
                      <th>Opis usterki</th>
                      <th>Mechanik</th>
                      <th>Koszt netto</th>
                      <th>Status</th>
                      <th>Akcje</th>
                    </tr>
                  </thead>
                  <tbody>
                    {przefiltrowaneZlecenia.map((z) => (
                      <tr key={z.id_zlecenia}>
                        <td>
                          <strong>#{z.id_zlecenia}</strong>
                        </td>
                        <td>
                          <div>{z.pojazd}</div>
                          <div style={{ fontSize: "0.78rem", color: "#64748b" }}>{z.klient}</div>
                        </td>
                        <td>{z.opis_usterki}</td>
                        <td>{z.mechanik}</td>
                        <td>
                          <strong>{z.koszt_calkowity.toFixed(2)} zł</strong>
                        </td>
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
                  <h2>Dopisz usługę serwisową (robociznę)</h2>
                </div>
                <form onSubmit={handleDodajUsluge} className="form-grid">
                  <div className="form-group">
                    <label>Wybierz aktywne zlecenie</label>
                    <select
                      value={wybraneZlecenieUsluga}
                      onChange={(e) => setWybraneZlecenieUsluga(e.target.value)}
                    >
                      {zlecenia.map((z) => (
                        <option key={z.id_zlecenia} value={z.id_zlecenia}>
                          #{z.id_zlecenia} — {z.pojazd} ({z.status})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Usługa z cennika warsztatu</label>
                    <select
                      value={wybranaUsluga}
                      onChange={(e) => setWybranaUsluga(e.target.value)}
                    >
                      {uslugi.map((u) => (
                        <option key={u.id_uslugi} value={u.id_uslugi}>
                          {u.nazwa} — {u.cena_bazowa.toFixed(2)} zł netto (~{u.czas_szacowany_min} min)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Liczba jednostek usługi</label>
                    <input
                      type="number"
                      min="1"
                      value={iloscUslugi}
                      onChange={(e) => setIloscUslugi(e.target.value)}
                      required
                    />
                  </div>
                  <button type="submit" className="btn-primary">
                    Dolicz usługę do zlecenia
                  </button>
                </form>
              </section>

              <section className="card">
                <div className="card-header">
                  <h2>Pobierz część z magazynu do zlecenia</h2>
                </div>
                <form onSubmit={handleDodajCzesc} className="form-grid">
                  <div className="form-group">
                    <label>Wybierz aktywne zlecenie</label>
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
            </div>

            <section className="card">
              <div className="card-header">
                <h2>Faktury VAT i rozliczenia płatności</h2>
              </div>
              {faktury.length === 0 ? (
                <p style={{ color: "#64748b", fontSize: "0.9rem" }}>
                  Brak wystawionych faktur. Zakończ dowolne zlecenie, aby wyzwalacz Oracle wystawił fakturę.
                </p>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Nr faktury</th>
                        <th>Zlecenie / Pojazd</th>
                        <th>Klient</th>
                        <th>Netto / Brutto</th>
                        <th>Status płatności</th>
                        <th>Akcje</th>
                      </tr>
                    </thead>
                    <tbody>
                      {faktury.map((f) => (
                        <tr key={f.id_faktury}>
                          <td>
                            <strong>{f.numer_faktury}</strong>
                            <div style={{ fontSize: "0.75rem", color: "#64748b" }}>
                              {f.data_wystawienia}
                            </div>
                          </td>
                          <td>
                            #{f.id_zlecenia} — {f.pojazd}
                          </td>
                          <td>{f.klient}</td>
                          <td>
                            <div>{f.kwota_netto.toFixed(2)} zł netto</div>
                            <strong>{f.kwota_brutto.toFixed(2)} zł brutto</strong>
                          </td>
                          <td>
                            <span
                              className={`status-badge ${
                                f.status_platnosci === "OPLACONA"
                                  ? "status-ZAKONCZONE"
                                  : "status-W_TRAKCIE"
                              }`}
                            >
                              {f.status_platnosci}
                            </span>
                          </td>
                          <td>
                            <div className="btn-row">
                              <button
                                className="btn-secondary btn-sm"
                                onClick={() => handlePodgladFakturyPracownik(f.id_zlecenia)}
                              >
                                Podgląd / PDF
                              </button>
                              {f.status_platnosci === "NIEOPLACONA" && (
                                <button
                                  className="btn-primary btn-sm"
                                  onClick={() => handleOplacFakture(f.id_faktury)}
                                >
                                  Oznacz jako opłaconą
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {podgladFakturyPracownik && (
                <div className="invoice-box" style={{ marginTop: "1rem" }}>
                  <div className="invoice-header">
                    <h3>Faktura VAT {podgladFakturyPracownik.numer_faktury}</h3>
                    <div className="btn-row">
                      <button
                        type="button"
                        className="btn-primary btn-sm"
                        onClick={() => window.print()}
                      >
                        Drukuj PDF
                      </button>
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => setPodgladFakturyPracownik(null)}
                      >
                        Zamknij
                      </button>
                    </div>
                  </div>
                  {podgladFakturyPracownik.pozycje &&
                    podgladFakturyPracownik.pozycje.map((poz, idx) => (
                      <div key={idx} className="invoice-row">
                        <span>
                          [{poz.typ}] {poz.nazwa} ({poz.ilosc} x {poz.cena.toFixed(2)} zł)
                        </span>
                        <span>{(poz.ilosc * poz.cena).toFixed(2)} zł</span>
                      </div>
                    ))}
                  <div className="invoice-row invoice-total">
                    <span>Razem brutto (z 23% VAT):</span>
                    <span>{podgladFakturyPracownik.kwota_brutto.toFixed(2)} zł</span>
                  </div>
                </div>
              )}
            </section>

            <div className="grid-2">
              <section className="card">
                <div className="card-header">
                  <h2>Waloryzacja cennika części (PL/SQL)</h2>
                </div>
                <form onSubmit={handleWaloryzacja} className="form-grid">
                  <div className="form-group">
                    <label>Zmiana procentowa cen netto (np. 10 lub -5)</label>
                    <input
                      type="number"
                      step="0.5"
                      value={procentWaloryzacji}
                      onChange={(e) => setProcentWaloryzacji(e.target.value)}
                      required
                    />
                  </div>
                  <button type="submit" className="btn-primary">
                    Zaktualizuj ceny wszystkich części
                  </button>
                </form>
              </section>

              <section className="card">
                <div className="card-header">
                  <h2>Dodaj nową pozycję do magazynu</h2>
                </div>
                <form onSubmit={handleDodajNowaCzescMagazyn} className="form-grid">
                  <div className="grid-2">
                    <div className="form-group">
                      <label>Nazwa części</label>
                      <input
                        type="text"
                        placeholder="np. Świeca zapłonowa NGK"
                        value={nowaCzesc.nazwa}
                        onChange={(e) => setNowaCzesc({ ...nowaCzesc, nazwa: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Numer katalogowy</label>
                      <input
                        type="text"
                        placeholder="np. NGK-94968"
                        value={nowaCzesc.numer_katalogowy}
                        onChange={(e) =>
                          setNowaCzesc({ ...nowaCzesc, numer_katalogowy: e.target.value })
                        }
                        required
                      />
                    </div>
                  </div>
                  <div className="grid-2">
                    <div className="form-group">
                      <label>Stan początkowy (szt.)</label>
                      <input
                        type="number"
                        min="0"
                        value={nowaCzesc.stan_magazynowy}
                        onChange={(e) =>
                          setNowaCzesc({ ...nowaCzesc, stan_magazynowy: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Cena netto (zł)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={nowaCzesc.cena_netto}
                        onChange={(e) =>
                          setNowaCzesc({ ...nowaCzesc, cena_netto: e.target.value })
                        }
                        required
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn-primary">
                    Dodaj część do katalogu
                  </button>
                </form>
              </section>
            </div>

            <div className="grid-2">
              <section className="card">
                <div className="card-header">
                  <h2>Alerty magazynowe (braki i niski stan)</h2>
                </div>
                {krytyczneCzesci.length === 0 ? (
                  <p style={{ color: "#15803d", fontWeight: 500, fontSize: "0.92rem" }}>
                    ✓ Wszystkie części w magazynie mają wystarczający zapas.
                  </p>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Część</th>
                          <th>Stan / Min.</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {krytyczneCzesci.map((c) => (
                          <tr key={c.id_czesci}>
                            <td>
                              <strong>{c.nazwa}</strong>
                              <div style={{ fontSize: "0.78rem", color: "#64748b" }}>
                                {c.numer_katalogowy}
                              </div>
                            </td>
                            <td>
                              <strong>{c.stan_magazynowy}</strong> / {c.stan_minimalny} szt.
                            </td>
                            <td>
                              <span
                                className={`status-badge ${
                                  c.stan_magazynowy === 0 ? "status-ANULOWANE" : "status-W_TRAKCIE"
                                }`}
                              >
                                {c.stan_magazynowy === 0 ? "BRAK (0 szt.)" : "NISKI STAN"}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="card">
                <div className="card-header">
                  <h2>Automatyczne zamówienia do hurtowni</h2>
                </div>
                {zamowieniaMagazynowe.length === 0 ? (
                  <p style={{ color: "#64748b", fontSize: "0.9rem" }}>
                    Brak wygenerowanych zamówień. Wyzwalacz Oracle utworzy je automatycznie, gdy stan
                    części spadnie do minimum.
                  </p>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Część</th>
                          <th>Zamówiono</th>
                          <th>Status</th>
                          <th>Akcja</th>
                        </tr>
                      </thead>
                      <tbody>
                        {zamowieniaMagazynowe.map((zam) => (
                          <tr key={zam.id_zamowienia}>
                            <td>
                              <strong>{zam.nazwa_czesci}</strong>
                              <div style={{ fontSize: "0.75rem", color: "#64748b" }}>
                                {zam.data_zamowienia}
                              </div>
                            </td>
                            <td>
                              <strong>+{zam.ilosc_zamowiona} szt.</strong>
                            </td>
                            <td>
                              <span
                                className={`status-badge ${
                                  zam.status === "OCZEKUJE" ? "status-NOWE" : "status-ZAKONCZONE"
                                }`}
                              >
                                {zam.status}
                              </span>
                            </td>
                            <td>
                              {zam.status === "OCZEKUJE" && (
                                <button
                                  className="btn-primary btn-sm"
                                  onClick={() => handleOdbierzDostawe(zam.id_zamowienia)}
                                >
                                  Przyjmij dostawę
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>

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
                      <th>Aktywne zlecenia</th>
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
          </>
        )}
      </main>
    </>
  );
}