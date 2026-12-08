import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { useLimba } from "../i18n/limba.js";
import styles from "./AuthForm.module.css";

// Formular controlat, ca în Etapa 7: validează, trimite, afișează eroarea.
// Doi pași când contul are 2FA: întâi parola, apoi codul din aplicația de autentificare.
export default function LoginPage() {
  const { user, login, confirma2fa } = useAuth();
  const { t, mesajEroare } = useLimba();
  const navigate = useNavigate();
  const location = useLocation();
  const [identificator, setIdentificator] = useState("");
  const [parola, setParola] = useState("");
  const [tokenTemporar, setTokenTemporar] = useState(null); // != null = pasul 2 (codul)
  const [cod, setCod] = useState("");
  // "" | "gol" | "golCod" | o eroare de la server; textul se alege la afișare, în limba curentă
  const [eroare, setEroare] = useState("");
  const [trimite, setTrimite] = useState(false);

  // Pagina pe care utilizatorul a încercat să o deschidă înainte de redirecționare
  const from = location.state?.from;
  const destinatie = from ? `${from.pathname}${from.search ?? ""}` : "/";

  if (user) return <Navigate to={destinatie} replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!identificator.trim() || !parola) {
      setEroare("gol");
      return;
    }
    setEroare("");
    setTrimite(true);
    try {
      const raspuns = await login(identificator, parola);
      if (raspuns.necesita2fa) {
        setTokenTemporar(raspuns.tokenTemporar);
        setCod("");
      } else {
        navigate(destinatie, { replace: true });
      }
    } catch (err) {
      setEroare(err);
    } finally {
      setTrimite(false);
    }
  }

  async function handleCod(e) {
    e.preventDefault();
    if (!cod.trim()) {
      setEroare("golCod");
      return;
    }
    setEroare("");
    setTrimite(true);
    try {
      await confirma2fa(tokenTemporar, cod);
      navigate(destinatie, { replace: true });
    } catch (err) {
      // sesiune expirată sau prea multe încercări: înapoi la parolă
      if (err.status === 429 || err.serverMessage?.includes("din nou")) setTokenTemporar(null);
      setEroare(err);
    } finally {
      setTrimite(false);
    }
  }

  let mesaj = "";
  if (eroare === "gol") mesaj = t("auth.errGolLogin");
  else if (eroare === "golCod") mesaj = t("auth.errGolCod");
  else if (eroare) mesaj = mesajEroare(eroare);

  if (tokenTemporar) {
    return (
      <div className="wrap">
        <section className={`panel ${styles.box}`}>
          <h2>{t("auth.titlu2fa")}</h2>
          <p className={styles.text}>{t("auth.text2fa")}</p>
          <form className={styles.form} onSubmit={handleCod} noValidate>
            <label>
              {t("auth.cod")}
              <input
                type="text"
                inputMode="text"
                autoComplete="one-time-code"
                value={cod}
                onChange={(e) => setCod(e.target.value)}
                placeholder="123456"
                maxLength={12}
                className={styles.cod}
                autoFocus
                data-testid="login-2fa-code"
              />
            </label>
            {mesaj && (
              <p className="error" data-testid="login-error">
                {mesaj}
              </p>
            )}
            <button type="submit" disabled={trimite} data-testid="login-2fa-submit">
              {trimite ? t("auth.seVerifica") : t("auth.confirma2fa")}
            </button>
          </form>
          <p className={styles.alt}>{t("auth.recuperareHint")}</p>
          <button
            type="button"
            className={`mini ${styles.inapoi}`}
            onClick={() => {
              setTokenTemporar(null);
              setEroare("");
            }}
          >
            ← {t("auth.inapoi")}
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="wrap">
      <section className={`panel ${styles.box}`}>
        <h2>{t("auth.loginTitlu")}</h2>
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <label>
            {t("auth.identificator")}
            <input
              type="text"
              value={identificator}
              onChange={(e) => setIdentificator(e.target.value)}
              autoComplete="username"
              data-testid="login-email"
            />
          </label>
          <label>
            {t("auth.parola")}
            <input
              type="password"
              value={parola}
              onChange={(e) => setParola(e.target.value)}
              autoComplete="current-password"
              data-testid="login-password"
            />
          </label>
          {mesaj && (
            <p className="error" data-testid="login-error">
              {mesaj}
            </p>
          )}
          <button type="submit" disabled={trimite} data-testid="login-submit">
            {trimite ? t("auth.seVerifica") : t("auth.intra")}
          </button>
        </form>
        <p className={styles.alt}>
          {t("auth.faraCont")} <Link to="/register">{t("auth.creeazaUnul")}</Link>
        </p>
        <Link to="/catalog" className={styles.vizitator} data-testid="visitor-link">
          {t("auth.vizitator")} →
        </Link>
      </section>
    </div>
  );
}
