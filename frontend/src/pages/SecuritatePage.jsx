import { useState } from "react";
import { activeaza2fa, dezactiveaza2fa, setup2fa } from "../api.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { useLimba } from "../i18n/limba.js";
import styles from "./SecuritatePage.module.css";

// Securitatea contului: datele contului și autentificarea în doi pași (2FA, TOTP).
// Pașii: Activează -> scanezi codul QR -> scrii primul cod -> primești codurile de rezervă.
export default function SecuritatePage() {
  const { user, actualizeaza } = useAuth();
  const { t, mesajEroare } = useLimba();
  const [configurare, setConfigurare] = useState(null); // { qr, secret } în timpul activării
  const [coduri, setCoduri] = useState(null); // codurile de rezervă, afișate o singură dată
  const [cod, setCod] = useState("");
  const [parola, setParola] = useState("");
  const [eroare, setEroare] = useState(null);
  const [trimite, setTrimite] = useState(false);
  const [copiat, setCopiat] = useState(false);

  async function ruleaza(actiune) {
    setEroare(null);
    setTrimite(true);
    try {
      await actiune();
    } catch (err) {
      setEroare(mesajEroare(err));
    } finally {
      setTrimite(false);
    }
  }

  function handleStart() {
    ruleaza(async () => {
      setConfigurare(await setup2fa());
      setCod("");
    });
  }

  function handleActiveaza(e) {
    e.preventDefault();
    if (!/^\d{6}$/.test(cod.replace(/\s/g, ""))) {
      setEroare(t("sec.errCod"));
      return;
    }
    ruleaza(async () => {
      const r = await activeaza2fa(cod);
      setCoduri(r.coduriRecuperare);
      setConfigurare(null);
      setCod("");
      actualizeaza({ totp_activ: true });
    });
  }

  function handleDezactiveaza(e) {
    e.preventDefault();
    if (!parola || !cod.trim()) {
      setEroare(t("sec.errDezactivare"));
      return;
    }
    ruleaza(async () => {
      await dezactiveaza2fa(parola, cod);
      setParola("");
      setCod("");
      actualizeaza({ totp_activ: false });
    });
  }

  async function handleCopiaza() {
    try {
      await navigator.clipboard.writeText(coduri.join("\n"));
      setCopiat(true);
    } catch {
      setCopiat(false); // fără acces la clipboard, codurile rămân pe ecran
    }
  }

  return (
    <div className="wrap">
      <section className={`panel ${styles.box}`}>
        <h2>{t("sec.titlu")}</h2>

        <dl className={styles.cont}>
          <div>
            <dt>{t("auth.nume")}</dt>
            <dd>{user.nume}</dd>
          </div>
          <div>
            <dt>{t("auth.username")}</dt>
            <dd>@{user.username}</dd>
          </div>
          <div>
            <dt>{t("auth.email")}</dt>
            <dd>{user.email}</dd>
          </div>
          <div>
            <dt>{t("sec.parola")}</dt>
            <dd>{t("sec.parolaHash")}</dd>
          </div>
        </dl>

        <h3 className={styles.sub}>
          {t("sec.titlu2fa")}{" "}
          <span
            className={user.totp_activ ? `${styles.stare} ${styles.activ}` : styles.stare}
            data-testid="2fa-status"
          >
            {user.totp_activ ? t("sec.activ") : t("sec.inactiv")}
          </span>
        </h3>
        <p className={styles.text}>{t("sec.explicatie")}</p>

        {eroare && (
          <p className="error" data-testid="2fa-error">
            {eroare}
          </p>
        )}

        {/* 1. Codurile de rezervă, imediat după activare */}
        {coduri && (
          <div className={styles.coduri} data-testid="2fa-recovery">
            <p>
              <strong>{t("sec.coduriTitlu")}</strong> {t("sec.coduriText")}
            </p>
            <ul>
              {coduri.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
            <div className={styles.butoane}>
              <button type="button" className="mini" onClick={handleCopiaza}>
                {copiat ? `✓ ${t("sec.copiat")}` : t("sec.copiaza")}
              </button>
              <button type="button" className="mini" onClick={() => setCoduri(null)}>
                {t("sec.amSalvat")}
              </button>
            </div>
          </div>
        )}

        {/* 2. 2FA inactiv: butonul de pornire, apoi codul QR și primul cod */}
        {!user.totp_activ && !configurare && (
          <button type="button" onClick={handleStart} disabled={trimite} data-testid="2fa-start">
            {t("sec.activeaza")}
          </button>
        )}

        {!user.totp_activ && configurare && (
          <form className={styles.configurare} onSubmit={handleActiveaza} noValidate>
            <ol className={styles.pasi}>
              <li>{t("sec.pas1")}</li>
              <li>{t("sec.pas2")}</li>
              <li>{t("sec.pas3")}</li>
            </ol>
            <div className={styles.qrRand}>
              <img src={configurare.qr} alt={t("sec.qrAlt")} width="200" height="200" data-testid="2fa-qr" />
              <div>
                <p className={styles.text}>{t("sec.manual")}</p>
                <code className={styles.secret} data-testid="2fa-secret">
                  {configurare.secret.match(/.{1,4}/g).join(" ")}
                </code>
              </div>
            </div>
            <label className={styles.camp}>
              {t("auth.cod")}
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={cod}
                onChange={(e) => setCod(e.target.value)}
                placeholder="123456"
                maxLength={7}
                data-testid="2fa-code"
              />
            </label>
            <div className={styles.butoane}>
              <button type="submit" disabled={trimite} data-testid="2fa-confirm">
                {trimite ? t("auth.seVerifica") : t("sec.confirma")}
              </button>
              <button
                type="button"
                className="mini"
                onClick={() => {
                  setConfigurare(null);
                  setEroare(null);
                }}
              >
                {t("dp.renunta")}
              </button>
            </div>
          </form>
        )}

        {/* 3. 2FA activ: dezactivarea cere parola și un cod */}
        {user.totp_activ && !coduri && (
          <form className={styles.configurare} onSubmit={handleDezactiveaza} noValidate>
            <p className={styles.text}>{t("sec.dezactivareText")}</p>
            <div className={styles.randCampuri}>
              <label className={styles.camp}>
                {t("auth.parola")}
                <input
                  type="password"
                  value={parola}
                  onChange={(e) => setParola(e.target.value)}
                  autoComplete="current-password"
                />
              </label>
              <label className={styles.camp}>
                {t("auth.cod")}
                <input
                  type="text"
                  autoComplete="one-time-code"
                  value={cod}
                  onChange={(e) => setCod(e.target.value)}
                  placeholder="123456"
                  maxLength={12}
                />
              </label>
            </div>
            <button type="submit" className={styles.pericol} disabled={trimite} data-testid="2fa-disable">
              {t("sec.dezactiveaza")}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
