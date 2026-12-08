import { useEffect, useRef, useState } from "react";
import { fetchIstoric, fetchProfil, updateProfil } from "../api.js";
import InsignaRank from "../components/InsignaRank.jsx";
import RiglaSlider from "../components/RiglaSlider.jsx";
import { gasesteInCatalog } from "../data/catalog.js";
import { EXERCITII_RANK, RANGURI, calculeazaRank, celMaiBunSet } from "../data/rank.js";
import { useLimba } from "../i18n/limba.js";
import { bip, pornesteSunetul } from "../sunet.js";
import styles from "./RankPage.module.css";

// Valorile de pornire pentru un exercițiu (sau cel mai bun set din istoric, dacă există)
function setDePornire(ex, istoric) {
  const best = celMaiBunSet(ex, istoric);
  if (best) return { kg: best.kg, rep: Math.min(30, Math.max(1, best.rep)) };
  return ex.corp ? { kg: 0, rep: 5 } : { kg: 40, rep: 5 };
}

// Scânteile care zboară la rank up (unghiuri fixe, ca animația să fie aceeași mereu)
const SCANTEI = Array.from({ length: 14 }, (_, i) => i * (360 / 14));

// Pagina Rank: alegi exercițiul, tragi de rigle și vezi rangul setului, cu animație la rank up
export default function RankPage() {
  const { t, numeEx, mesajEroare } = useLimba();
  const [profil, setProfil] = useState(null); // { greutate_kg, sex }
  const [istoric, setIstoric] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [indexEx, setIndexEx] = useState(0);
  const [kg, setKg] = useState(40);
  const [rep, setRep] = useState(5);
  const [anim, setAnim] = useState(null); // { tip: "up" | "rang" | "down", cheie }
  const contorAnim = useRef(0); // cheie nouă la fiecare animație, ca ea să pornească din nou
  const [cautare, setCautare] = useState("");
  // formularul pentru greutatea corporală
  const [editProfil, setEditProfil] = useState(false);
  const [greutateText, setGreutateText] = useState("");
  const [sexAles, setSexAles] = useState("m");
  const [eroareProfil, setEroareProfil] = useState("");
  const [salveaza, setSalveaza] = useState(false);

  useEffect(() => {
    let ignore = false;
    Promise.all([fetchProfil(), fetchIstoric().catch(() => [])])
      .then(([p, ist]) => {
        if (ignore) return;
        setProfil(p);
        setIstoric(ist);
        const start = setDePornire(EXERCITII_RANK[0], ist);
        setKg(start.kg);
        setRep(start.rep);
        // fără greutate corporală, formularul apare direct
        if (p.greutate_kg === null) setEditProfil(true);
        setGreutateText(p.greutate_kg === null ? "" : String(p.greutate_kg));
        setSexAles(p.sex ?? "m");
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
  }, []);

  const ex = EXERCITII_RANK[indexEx];
  const areProfil = profil && profil.greutate_kg !== null;
  const corpProfil = areProfil ? { corp: profil.greutate_kg, sex: profil.sex ?? "m" } : null;
  const rank = corpProfil ? calculeazaRank(ex, corpProfil, kg, rep) : null;

  function numeExercitiu(e) {
    const c = gasesteInCatalog(e.img ?? e.id);
    return c ? numeEx(c) : e.nume;
  }

  // Orice schimbare trece pe aici: se compară rangul vechi cu cel nou, pentru animație
  function schimbaSet(kgNou, repNou, exNou = ex) {
    if (corpProfil) {
      const vechi = calculeazaRank(ex, corpProfil, kg, rep);
      const nou = calculeazaRank(exNou, corpProfil, kgNou, repNou);
      if (exNou === ex && nou.index !== vechi.index) {
        const tip =
          nou.index < vechi.index ? "down" : nou.nivel.indexRang > vechi.nivel.indexRang ? "rang" : "up";
        contorAnim.current += 1;
        setAnim({ tip, cheie: contorAnim.current });
        if (tip === "rang") {
          bip(660, 90);
          setTimeout(() => bip(990, 160), 100);
        } else if (tip === "up") {
          bip(880, 70);
        }
      }
    }
    setKg(kgNou);
    setRep(repNou);
  }

  function alegeExercitiu(i) {
    const nou = EXERCITII_RANK[(i + EXERCITII_RANK.length) % EXERCITII_RANK.length];
    const start = setDePornire(nou, istoric);
    setIndexEx(EXERCITII_RANK.indexOf(nou));
    setAnim(null);
    setCautare("");
    setKg(start.kg);
    setRep(start.rep);
  }

  async function handleProfil(e) {
    e.preventDefault();
    const g = Number(greutateText.replace(",", "."));
    if (!Number.isFinite(g) || g < 30 || g > 250) {
      setEroareProfil(t("rank.errGreutate"));
      return;
    }
    setEroareProfil("");
    setSalveaza(true);
    try {
      setProfil(await updateProfil({ greutate_kg: g, sex: sexAles }));
      setEditProfil(false);
      setAnim(null);
    } catch (err) {
      setEroareProfil(mesajEroare(err));
    } finally {
      setSalveaza(false);
    }
  }

  if (loading) {
    return (
      <div className="wrap">
        <p className="info" data-testid="loading">
          {t("rank.loading")}
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="wrap">
        <p className="error" data-testid="error">
          {mesajEroare(error)}
        </p>
      </div>
    );
  }

  const best = celMaiBunSet(ex, istoric);
  const vecini = [-1, 0, 1].map((d) => (indexEx + d + EXERCITII_RANK.length) % EXERCITII_RANK.length);
  const rezultateCautare = cautare.trim()
    ? EXERCITII_RANK.filter((e) =>
        `${e.nume} ${numeExercitiu(e)}`.toLowerCase().includes(cautare.trim().toLowerCase())
      )
    : [];

  let textLipsa = "";
  if (rank?.urmator && rank.lipsa) {
    textLipsa = rank.lipsa.kg
      ? t("rank.lipsaKg", rank.lipsa.kg, rep, rank.urmator.eticheta)
      : t("rank.lipsaRep", rank.lipsa.rep, rank.urmator.eticheta);
  }

  return (
    <div className={`wrap ${styles.pagina}`}>
      <div className={styles.sus}>
        <h1 className={styles.titlu}>{t("rank.titlu")}</h1>
        <button
          type="button"
          className={`mini ${styles.corp}`}
          onClick={() => setEditProfil((v) => !v)}
          data-testid="rank-profil"
        >
          ⚖{" "}
          {areProfil
            ? `${profil.greutate_kg} kg · ${profil.sex === "f" ? t("rank.femeie") : t("rank.barbat")}`
            : t("rank.seteazaCorp")}
        </button>
      </div>

      {editProfil && (
        <form className={`panel ${styles.profil}`} onSubmit={handleProfil} noValidate>
          <p className={styles.explicatie}>{t("rank.deCe")}</p>
          <div className={styles.campuri}>
            <label>
              {t("rank.greutate")}
              <input
                type="number"
                inputMode="decimal"
                min="30"
                max="250"
                step="0.1"
                value={greutateText}
                onChange={(e) => setGreutateText(e.target.value)}
                placeholder="80"
                data-testid="rank-greutate"
              />
            </label>
            <div className={styles.sex} role="group" aria-label={t("rank.sex")}>
              {["m", "f"].map((s) => (
                <button
                  key={s}
                  type="button"
                  className={s === sexAles ? `${styles.sexBtn} ${styles.sexActiv}` : styles.sexBtn}
                  aria-pressed={s === sexAles}
                  onClick={() => setSexAles(s)}
                >
                  {s === "m" ? t("rank.barbat") : t("rank.femeie")}
                </button>
              ))}
            </div>
            <button type="submit" disabled={salveaza} data-testid="rank-salveaza">
              {salveaza ? t("form.saving") : t("dp.salveaza")}
            </button>
          </div>
          {eroareProfil && <p className="error">{eroareProfil}</p>}
        </form>
      )}

      {/* Alegerea exercițiului: săgeți, vecinii din stânga / dreapta și căutare */}
      <section className={styles.carusel} aria-label={t("rank.exercitiu")}>
        <button type="button" className={styles.sageata} onClick={() => alegeExercitiu(indexEx - 1)} aria-label={t("rank.anterior")}>
          ‹
        </button>
        {vecini.map((i, poz) => {
          const e = EXERCITII_RANK[i];
          const c = gasesteInCatalog(e.img ?? e.id);
          return (
            <button
              key={`${i}-${poz}`}
              type="button"
              className={poz === 1 ? `${styles.exercitiu} ${styles.exCurent}` : styles.exercitiu}
              onClick={() => poz !== 1 && alegeExercitiu(i)}
              aria-current={poz === 1 ? "true" : undefined}
              tabIndex={poz === 1 ? -1 : 0}
            >
              <span className={styles.exNume}>{numeExercitiu(e)}</span>
              {c && <img src={c.imagine} alt="" loading="lazy" />}
            </button>
          );
        })}
        <button type="button" className={styles.sageata} onClick={() => alegeExercitiu(indexEx + 1)} aria-label={t("rank.urmatorul")}>
          ›
        </button>
      </section>

      <div className={styles.cauta}>
        <input
          type="search"
          value={cautare}
          onChange={(e) => setCautare(e.target.value)}
          placeholder={t("rank.cauta")}
          aria-label={t("rank.cauta")}
        />
        {rezultateCautare.length > 0 && (
          <ul className={styles.rezultate}>
            {rezultateCautare.map((e) => (
              <li key={e.id}>
                <button type="button" onClick={() => alegeExercitiu(EXERCITII_RANK.indexOf(e))}>
                  {numeExercitiu(e)}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className={styles.grid}>
        {/* Riglele: greutatea (sau greutatea adăugată) și repetările */}
        <section className={`panel ${styles.rigle}`}>
          <RiglaSlider
            eticheta={ex.corp ? t("rank.extra") : t("rank.greutateSet")}
            valoare={kg}
            min={0}
            max={ex.corp ? 100 : 300}
            pas={ex.corp ? 1.25 : 2.5}
            unitate="kg"
            majorLa={ex.corp ? 8 : 4}
            onChange={(v) => schimbaSet(v, rep)}
            onStart={pornesteSunetul}
            testid="rank-kg"
          />
          <RiglaSlider
            eticheta={t("rank.repetari")}
            valoare={rep}
            min={1}
            max={ex.corp ? 100 : 30}
            pas={1}
            unitate={t("rank.rep")}
            majorLa={5}
            onChange={(v) => schimbaSet(kg, v)}
            onStart={pornesteSunetul}
            testid="rank-rep"
          />
          {ex.corp && <p className={styles.nota}>{t("rank.notaCorp")}</p>}
          {best && (
            <button
              type="button"
              className={`mini ${styles.best}`}
              onClick={() => schimbaSet(best.kg, Math.min(ex.corp ? 100 : 30, Math.max(1, best.rep)))}
            >
              ★ {t("rank.celMaiBun", best.kg, best.rep)}
            </button>
          )}
          {rank?.unuRM && (
            <p className={styles.nota}>
              {t("rank.unuRM")}: <strong>{Math.round(rank.unuRM)} kg</strong>
            </p>
          )}
        </section>

        {/* Cardul cu rangul */}
        {rank ? (
          <section
            key={anim?.tip === "rang" ? anim.cheie : "card"}
            className={`${styles.card} ${anim?.tip === "rang" ? styles.rankUp : ""}`}
            style={{ "--rc": rank.nivel.rang.culoare, "--rl": rank.nivel.rang.luminos }}
            data-testid="rank-card"
            aria-live="polite"
          >
            {anim && (
              <span key={anim.cheie} className={`${styles.banner} ${styles[anim.tip]}`} aria-hidden="true">
                {anim.tip === "down" ? "▼" : anim.tip === "rang" ? "RANK UP!" : "▲"}
              </span>
            )}
            <h2 className={styles.nivel} data-testid="rank-nivel">
              {rank.nivel.eticheta}
            </h2>
            <div key={anim?.cheie ?? "insigna"} className={`${styles.insigna} ${anim ? styles[`ins_${anim.tip}`] : ""}`}>
              {anim?.tip === "rang" &&
                SCANTEI.map((unghi) => (
                  <span key={unghi} className={styles.scanteie} style={{ "--u": `${unghi}deg` }} aria-hidden="true" />
                ))}
              <InsignaRank rang={rank.nivel.rang} indexRang={rank.nivel.indexRang} sub={rank.nivel.sub} marime={230} />
            </div>
            <p className={styles.exTitlu}>{numeExercitiu(ex)}</p>
            <div className={styles.set}>
              <span className={styles.casuta}>{ex.corp ? (kg ? `+${kg}kg` : t("rank.corpul")) : `${kg}kg`}</span>
              <span className={styles.ori}>×</span>
              <span className={`${styles.casuta} ${styles.plina}`}>{rep}</span>
            </div>
            {rank.urmator ? (
              <div className={styles.progres}>
                <div className={styles.bara} role="progressbar" aria-valuenow={Math.round(rank.progres * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={t("rank.progres")}>
                  <span style={{ width: `${rank.progres * 100}%` }} />
                </div>
                <p>{textLipsa}</p>
              </div>
            ) : (
              <p className={styles.varf}>{t("rank.varf")}</p>
            )}
          </section>
        ) : (
          <section className={`${styles.card} ${styles.gol}`}>
            <InsignaRank rang={RANGURI[0]} indexRang={0} marime={180} stinsa />
            <p>{t("rank.faraCorp")}</p>
          </section>
        )}
      </div>

      {/* Scara rangurilor: cele atinse sunt colorate, cele de urcat sunt stinse */}
      <section className={styles.scara} aria-label={t("rank.scara")}>
        {RANGURI.map((r, i) => {
          const curent = rank && rank.nivel.indexRang === i;
          const atins = rank && rank.nivel.indexRang >= i;
          return (
            <div key={r.id} className={curent ? `${styles.treapta} ${styles.treaptaCurenta}` : styles.treapta}>
              <InsignaRank rang={r} indexRang={i} sub={curent ? rank.nivel.sub : 0} marime={curent ? 76 : 58} stinsa={!atins} />
              <span style={curent ? { color: r.luminos } : undefined}>{r.nume}</span>
            </div>
          );
        })}
      </section>

      <p className={styles.disclaimer}>{t("rank.disclaimer")}</p>
    </div>
  );
}
