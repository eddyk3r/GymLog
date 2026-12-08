import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { useLimba } from "../i18n/limba.js";
import styles from "./AuthForm.module.css";

// Formular controlat, ca în Etapa 7: validează, trimite, afișează eroarea
export default function LoginPage() {
  const { user, login } = useAuth();
  const { t, mesajEroare } = useLimba();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [parola, setParola] = useState("");
  // "" | "gol" | o eroare de la server; textul se alege la afișare, în limba curentă
  const [eroare, setEroare] = useState("");
  const [trimite, setTrimite] = useState(false);

  // Pagina pe care utilizatorul a încercat să o deschidă înainte de redirecționare
  const from = location.state?.from;
  const destinatie = from ? `${from.pathname}${from.search ?? ""}` : "/";

  if (user) return <Navigate to={destinatie} replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email.trim() || !parola) {
      setEroare("gol");
      return;
    }
    setEroare("");
    setTrimite(true);
    try {
      await login(email, parola);
      navigate(destinatie, { replace: true });
    } catch (err) {
      setEroare(err);
    } finally {
      setTrimite(false);
    }
  }

  const mesaj = eroare === "gol" ? t("auth.errGolLogin") : eroare ? mesajEroare(eroare) : "";

  return (
    <div className="wrap">
      <section className={`panel ${styles.box}`}>
        <h2>{t("auth.loginTitlu")}</h2>
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <label>
            {t("auth.email")}
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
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
      </section>
    </div>
  );
}
