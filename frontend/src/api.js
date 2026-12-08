// Toate cererile HTTP stau aici; componentele nu apelează fetch direct.
export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

// Etapa 11: token-ul JWT primit la autentificare stă în localStorage
const TOKEN_KEY = "gymlog_token";

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null; // localStorage indisponibil (de exemplu, mod privat strict)
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // fără localStorage, sesiunea ține doar până la reîncărcarea paginii
  }
}

// AuthProvider înregistrează aici o funcție de ieșire din cont, pentru 401
let onUnauthorized = () => {};
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

// Funcție comună: trimite JSON (și token-ul, dacă există) și aruncă eroare dacă răspunsul nu este 2xx
async function request(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!res.ok) {
    // API-ul propriu (backend/, Express) răspunde cu { error: "..." }
    const body = await res.json().catch(() => ({}));
    // Token expirat sau invalid pe o rută protejată: ieșire din cont
    if (res.status === 401 && token && !path.startsWith("/auth/")) {
      onUnauthorized();
    }
    const err = new Error(body.error || `Eroare server: ${res.status}`);
    err.status = res.status;
    err.serverMessage = body.error ?? null; // mesajul trimis de server, dacă există
    throw err;
  }
  // 204 No Content nu are corp
  return res.status === 204 ? null : res.json();
}

// Etapa 11: autentificare
// identificator = emailul sau numele de utilizator.
// Răspunsul: { token, user } sau, cu 2FA activ, { necesita2fa: true, tokenTemporar }
export function login(identificator, parola) {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ identificator, parola }),
  });
}

export function register(nume, email, parola, username) {
  return request("/auth/register", {
    method: "POST",
    body: JSON.stringify({ nume, email, parola, username }),
  });
}

// Autentificare în doi pași (TOTP: Google / Microsoft Authenticator)
export function login2fa(tokenTemporar, cod) {
  return request("/auth/2fa/login", {
    method: "POST",
    body: JSON.stringify({ tokenTemporar, cod }),
  });
}

export function setup2fa() {
  return request("/auth/2fa/setup", { method: "POST" });
}

export function activeaza2fa(cod) {
  return request("/auth/2fa/activeaza", {
    method: "POST",
    body: JSON.stringify({ cod }),
  });
}

export function dezactiveaza2fa(parola, cod) {
  return request("/auth/2fa/dezactiveaza", {
    method: "POST",
    body: JSON.stringify({ parola, cod }),
  });
}

export function fetchMe() {
  return request("/auth/me");
}

// Pagina Rank: greutatea corporală și sexul utilizatorului curent
export function fetchProfil() {
  return request("/profil");
}

export function updateProfil(changes) {
  return request("/profil", {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
}

export function fetchExercitii() {
  return request("/exercitii");
}

// Etapa 8: un singur exercițiu, pentru pagina de detaliu
export function fetchExercitiu(id) {
  return request(`/exercitii/${id}`);
}

export function createExercitiu(exercitiu) {
  return request("/exercitii", {
    method: "POST",
    body: JSON.stringify(exercitiu),
  });
}

export function updateExercitiu(id, changes) {
  return request(`/exercitii/${id}`, {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
}

export function deleteExercitiu(id) {
  return request(`/exercitii/${id}`, { method: "DELETE" });
}

// Etapa 10: grupele musculare, din tabela grupe (pentru select-ul din formular)
export function fetchGrupe() {
  return request("/grupe");
}

// Istoricul: o intrare pentru fiecare exercițiu terminat, cu data.
// Din el se calculează statisticile și harta musculară.
export function fetchIstoric() {
  return request("/istoric");
}

export function createIstoric(intrare) {
  return request("/istoric", {
    method: "POST",
    body: JSON.stringify(intrare),
  });
}

// Intrarea de istoric pentru un exercițiu terminat.
// seturi: [{ kg, rep }, ...] (opțional); serii = câte seturi au fost.
export function intrareIstoric(exercitiu, { serii = null, seturi = null } = {}) {
  return {
    exercitiuId: exercitiu.id,
    catalogId: exercitiu.catalogId ?? null,
    exercitiu: exercitiu.exercitiu,
    grupa: exercitiu.grupa,
    serii: seturi ? seturi.length : serii,
    ...(seturi ? { seturi } : {}),
    data: new Date().toISOString(),
  };
}

// Când un exercițiu din jurnal devine „făcut”, se notează în istoric.
// O eroare aici nu oprește bifarea: istoricul este doar pentru statistici.
export async function noteazaInIstoric(exercitiu, detalii) {
  try {
    return await createIstoric(intrareIstoric(exercitiu, detalii));
  } catch {
    return null; // fără istoric, statisticile nu includ acest exercițiu
  }
}
