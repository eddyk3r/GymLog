import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  deleteExercitiu,
  fetchExercitiu,
  fetchGrupe,
  noteazaInIstoric,
  updateExercitiu,
} from "../api.js";
import { catalogPentru, numeAfisat } from "../data/catalog.js";
import { useLimba } from "../i18n/limba.js";
import ExercitiuDetalii from "../components/ExercitiuDetalii.jsx";
import ExercitiuForm from "../components/ExercitiuForm.jsx";
import ProgresExercitiu from "../components/ProgresExercitiu.jsx";
import styles from "./ExercitiuDetaliuPage.module.css";

// Pagina unui exercițiu din jurnal: /exercitii/3
// Etapa 10: are două moduri, afișare și editare (același formular ca la adăugare),
// plus ștergere. Cu ele, CRUD-ul este complet din interfață.
export default function ExercitiuDetaliuPage() {
  const { t, limba, numeGrupa, numeEx, mesajEroare } = useLimba();
  const { id } = useParams(); // text din URL, de exemplu "3"
  const navigate = useNavigate();
  const [exercitiu, setExercitiu] = useState(null);
  const [grupe, setGrupe] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [eroareActiune, setEroareActiune] = useState(null); // bifare sau ștergere eșuată
  const [editare, setEditare] = useState(false);

  // Se reîncarcă dacă se schimbă id-ul din adresă; exercițiul și grupele vin în paralel
  useEffect(() => {
    let ignore = false;

    Promise.all([fetchExercitiu(id), fetchGrupe()])
      .then(([dateExercitiu, dateGrupe]) => {
        if (!ignore) {
          setExercitiu(dateExercitiu);
          setGrupe(dateGrupe);
          setError(null); // o eroare de la un id anterior nu mai este valabilă
        }
      })
      .catch((err) => {
        if (!ignore) setError(err);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [id]);

  async function handleToggle() {
    try {
      const actualizat = await updateExercitiu(exercitiu.id, {
        facut: !exercitiu.facut,
      });
      setExercitiu(actualizat);
      setEroareActiune(null);
      if (actualizat.facut) noteazaInIstoric(actualizat); // pentru statistici
    } catch (err) {
      setEroareActiune(err);
    }
  }

  // După ce notezi seturi, exercițiul devine „făcut” (istoricul l-a primit deja)
  async function handleNotat() {
    if (exercitiu.facut) return;
    try {
      setExercitiu(await updateExercitiu(exercitiu.id, { facut: true }));
    } catch (err) {
      setEroareActiune(err);
    }
  }

  // „Modifică” din CRUD: PATCH cu valorile din formular, apoi înapoi la afișare.
  // Fără try: o eroare ajunge în formular, care o afișează lângă câmpuri.
  async function handleSave(modificari) {
    // Formularul pornește cu numele afișat (pentru catalog, tradus): dacă a rămas
    // neschimbat, nu se trimite, ca intrarea să rămână legată de numele din catalog
    const { exercitiu: numeNou, ...rest } = modificari;
    const schimbari = numeNou === numeAfisat(exercitiu, numeEx) ? rest : modificari;
    const actualizat = await updateExercitiu(exercitiu.id, schimbari);
    if (actualizat.facut && !exercitiu.facut) noteazaInIstoric(actualizat);
    setExercitiu(actualizat);
    setEroareActiune(null);
    setEditare(false);
  }

  async function handleDelete() {
    if (!window.confirm(t("dp.confirmSterge", numeAfisat(exercitiu, numeEx)))) return;
    try {
      await deleteExercitiu(exercitiu.id);
      navigate("/"); // înapoi la jurnal: pagina exercițiului tocmai a dispărut
    } catch (err) {
      setEroareActiune(err);
    }
  }

  if (loading) {
    return (
      <div className="wrap">
        <p className={`info ${styles.loading}`} data-testid="loading">
          {t("dp.loading")}
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="wrap">
        <section className={`panel ${styles.detail}`}>
          <p className="error" data-testid="error">
            {t("dp.eroare", mesajEroare(error))}
          </p>
          <Link to="/" className="back">
            {t("dp.inapoi")}
          </Link>
        </section>
      </div>
    );
  }

  const dinCatalog = catalogPentru(exercitiu);
  // același nume ca în cardul din listă
  const nume = numeAfisat(exercitiu, numeEx);

  if (editare) {
    return (
      <div className="wrap">
        <section className={`panel ${styles.detail}`} data-testid="detail">
          <Link to="/" className="back">
            {t("dp.inapoi")}
          </Link>
          <h2 className={styles.editTitlu}>{t("dp.editTitlu")}</h2>
          <ExercitiuForm
            grupe={grupe}
            initial={{ ...exercitiu, exercitiu: nume }}
            onSubmit={handleSave}
            submitLabel={t("dp.salveaza")}
            resetDupaSalvare={false}
            arataStatus
          />
          <button type="button" className={styles.cancel} onClick={() => setEditare(false)}>
            {t("dp.renunta")}
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="wrap">
      <section className={`panel ${styles.detail}`} data-testid="detail">
        <Link to="/" className="back">
          {t("dp.inapoi")}
        </Link>

        <div className={styles.titleRow}>
          <h2
            className={exercitiu.facut ? styles.done : undefined}
            data-testid="detail-title"
          >
            {nume}
          </h2>
          <button type="button" className="mini" onClick={handleToggle}>
            {exercitiu.facut ? t("dp.deFacutBtn") : t("dp.facutBtn")}
          </button>
        </div>

        <dl className={styles.fields}>
          <div>
            <dt>{t("dp.grupa")}</dt>
            <dd>{numeGrupa(exercitiu.grupa)}</dd>
          </div>
          <div>
            <dt>{t("dp.intensitate")}</dt>
            <dd>
              <span className={`badge badge-${exercitiu.intensitate}`}>
                {t(`int.${exercitiu.intensitate}`)}
              </span>
            </dd>
          </div>
          <div>
            <dt>{t("dp.status")}</dt>
            <dd>{exercitiu.facut ? t("dp.facut") : t("dp.deFacut")}</dd>
          </div>
          <div>
            <dt>{t("dp.sursa")}</dt>
            <dd>{exercitiu.catalogId ? t("dp.catalog") : t("dp.manual")}</dd>
          </div>
          <div>
            <dt>{t("dp.creat")}</dt>
            <dd>
              {new Date(exercitiu.created_at).toLocaleString(limba === "ro" ? "ro-RO" : "en-GB", {
                dateStyle: "short",
                timeStyle: "short",
              })}
            </dd>
          </div>
          <div>
            <dt>{t("dp.id")}</dt>
            <dd>{exercitiu.id}</dd>
          </div>
        </dl>

        {eroareActiune && (
          <p className="error" data-testid="error">
            {mesajEroare(eroareActiune)}
          </p>
        )}

        <div className={styles.actions}>
          <button
            type="button"
            className="mini"
            onClick={() => setEditare(true)}
            data-testid="detail-edit"
          >
            {t("dp.editeaza")}
          </button>
          <button
            type="button"
            className={`mini ${styles.danger}`}
            onClick={handleDelete}
            data-testid="detail-delete"
          >
            {t("dp.sterge")}
          </button>
        </div>

        <ProgresExercitiu exercitiu={exercitiu} onNotat={handleNotat} />

        {dinCatalog ? (
          <ExercitiuDetalii ex={dinCatalog} />
        ) : (
          <p className={styles.fara}>
            {t("dp.faraVideo")}{" "}
            <Link to={`/catalog?grupa=${exercitiu.grupa}`}>
              {t("dp.veziGrupa", numeGrupa(exercitiu.grupa))}
            </Link>
          </p>
        )}
      </section>
    </div>
  );
}
