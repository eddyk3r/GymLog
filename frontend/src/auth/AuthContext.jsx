import { createContext, useCallback, useContext, useEffect, useState } from "react";
import * as api from "../api.js";

const AuthContext = createContext(null);

// Ține utilizatorul curent și îl face disponibil în toată aplicația
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // cât timp se verifică un token salvat, rutele private nu decid încă nimic
  const [verificare, setVerificare] = useState(Boolean(api.getToken()));

  // true după „Ieșire”: atunci ruta privată nu mai reține pagina curentă, ca următorul
  // utilizator să nu ajungă pe pagina celui dinainte
  const [iesire, setIesire] = useState(false);

  // Sesiunea a expirat (401 sau token invalid la pornire): după autentificare
  // utilizatorul revine pe pagina la care era
  const expira = useCallback(() => {
    api.setToken(null);
    setUser(null);
  }, []);

  // Ieșire voluntară, din butonul din antet
  const logout = useCallback(() => {
    api.setToken(null);
    setUser(null);
    setIesire(true);
  }, []);

  // La pornire: dacă există token salvat, se verifică dacă mai este valid (GET /auth/me)
  useEffect(() => {
    api.setUnauthorizedHandler(expira);
    if (!api.getToken()) return;
    api
      .fetchMe()
      .then(setUser)
      .catch(expira)
      .finally(() => setVerificare(false));
  }, [expira]);

  // Primul pas: parola. Cu 2FA activ, întoarce { necesita2fa, tokenTemporar } și
  // utilizatorul nu e încă autentificat; altfel îl autentifică direct.
  async function login(identificator, parola) {
    const raspuns = await api.login(identificator, parola);
    if (raspuns.necesita2fa) return raspuns;
    api.setToken(raspuns.token);
    setUser(raspuns.user);
    setIesire(false);
    return { necesita2fa: false };
  }

  // Al doilea pas: codul din aplicația de autentificare (sau un cod de rezervă)
  async function confirma2fa(tokenTemporar, cod) {
    const { token, user } = await api.login2fa(tokenTemporar, cod);
    api.setToken(token);
    setUser(user);
    setIesire(false);
  }

  async function register(nume, email, parola, username) {
    const { token, user } = await api.register(nume, email, parola, username);
    api.setToken(token);
    setUser(user);
    setIesire(false);
  }

  // După activarea / dezactivarea 2FA, utilizatorul din context se actualizează
  const actualizeaza = useCallback((campuri) => {
    setUser((prev) => (prev ? { ...prev, ...campuri } : prev));
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, verificare, iesire, login, confirma2fa, register, logout, actualizeaza }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Hook-ul stă lângă context; regula de lint de mai jos privește doar Fast Refresh
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth trebuie folosit în interiorul <AuthProvider>");
  return ctx;
}
