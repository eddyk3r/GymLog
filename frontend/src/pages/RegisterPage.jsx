import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { useLimba } from "../i18n/limba.js";
import styles from "./AuthForm.module.css";

const PAROLA_MIN = 8; // aceeași limită ca în backend/src/routes/auth.js
const NUME_MAX = 100;

export default function RegisterPage() {
  const { user, register } = useAuth();
  const { t, mesajEroare } = useLimba();
  const navigate = useNavigate();
  const [nume, setNume] = useState("");
  const [email, setEmail] = useState("");
  const [parola, setParola] = useState("");
  const [confirmare, setConfirmare] = useState("");
  // "" | "nume" | "email" | "parola" | "confirmare" | o eroare de la server
  const [eroare, setEroare] = useState("");
  const [trimite, setTrimite] = useState(false);

  if (user) return <Navigate to="/" replace />;

  function valideaza() {
    if (!nume.trim()) return "nume";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "email";
    if (parola.length < PAROLA_MIN) return "parola";
    if (parola !== confirmare) return "confirmare";
    return "";
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const problema = valideaza();
    if (problema) {
      setEroare(problema);
      return;
    }
    setEroare("");
    setTrimite(true);
    try {
      await register(nume.trim(), email, parola);
      navigate("/", { replace: true });
    } catch (err) {
      setEroare(err);
    } finally {
      setTrimite(false);
    }
  }

  let mesaj = "";
  if (eroare === "nume") mesaj = t("auth.errNume");
  else if (eroare === "email") mesaj = t("auth.errEmail");
  else if (eroare === "parola") mesaj = t("auth.errParola", PAROLA_MIN);
  else if (eroare === "confirmare") mesaj = t("auth.errConfirmare");
  else if (eroare) mesaj = mesajEroare(eroare);

  return (
    <div className="wrap">
      <section className={`panel ${styles.box}`}>
        <h2>{t("auth.registerTitlu")}</h2>
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <label>
            {t("auth.nume")}
            <input
              type="text"
              value={nume}
              onChange={(e) => setNume(e.target.value)}
              maxLength={NUME_MAX}
              autoComplete="name"
              data-testid="register-name"
            />
          </label>
          <label>
            {t("auth.email")}
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              data-testid="register-email"
            />
          </label>
          <label>
            {t("auth.parola")}
            <input
              type="password"
              value={parola}
              onChange={(e) => setParola(e.target.value)}
              autoComplete="new-password"
              data-testid="register-password"
            />
          </label>
          <label>
            {t("auth.confirma")}
            <input
              type="password"
              value={confirmare}
              onChange={(e) => setConfirmare(e.target.value)}
              autoComplete="new-password"
              data-testid="register-confirm"
            />
          </label>
          {mesaj && (
            <p className="error" data-testid="register-error">
              {mesaj}
            </p>
          )}
          <button type="submit" disabled={trimite} data-testid="register-submit">
            {trimite ? t("auth.seCreeaza") : t("auth.creeazaCont")}
          </button>
        </form>
        <p className={styles.alt}>
          {t("auth.aiCont")} <Link to="/login">{t("auth.autentificaTe")}</Link>
        </p>
      </section>
    </div>
  );
}
