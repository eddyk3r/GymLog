import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import {
  codCorect,
  coduriRecuperareNoi,
  hashCod,
  normalizeazaCodRecuperare,
  secretNou,
} from "../lib/doiFactori.js";

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RE = /^[a-z0-9._-]{3,30}$/;
const PAROLA_MIN = 8;
const NUME_MAX = 100; // ca în coloana users.nume
const BCRYPT_COST = 10;
const INCERCARI_2FA = 5; // câte coduri greșite se acceptă pentru un token temporar

// Token-ul complet, folosit pentru rutele protejate
function creeazaToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "2h" }
  );
}

// Token-ul temporar dintre parolă și codul 2FA: 5 minute, bun doar pentru /auth/2fa/login
// (requireAuth refuză orice token cu "scop")
function creeazaTokenTemporar(user) {
  return jwt.sign({ sub: user.id, scop: "2fa" }, process.env.JWT_SECRET, { expiresIn: "5m" });
}

// Hash-ul parolei și secretul 2FA nu pleacă niciodată către client
function userPublic(user) {
  return {
    id: user.id,
    nume: user.nume,
    username: user.username,
    email: user.email,
    totp_activ: Boolean(user.totp_activ),
  };
}

// Un nume de utilizator liber, făcut din partea dinaintea @ (dacă nu s-a trimis unul)
async function usernameDinEmail(email) {
  const baza = (email.split("@")[0].toLowerCase().replace(/[^a-z0-9._-]/g, "") || "user").slice(0, 24);
  const radacina = baza.length >= 3 ? baza : `${baza}user`;
  for (let i = 0; i < 1000; i += 1) {
    const incercare = i === 0 ? radacina : `${radacina}${i}`;
    const [rows] = await pool.query("SELECT id FROM users WHERE username = ?", [incercare]);
    if (rows.length === 0) return incercare;
  }
  return `${radacina}${Date.now()}`;
}

// POST /auth/register  { nume, email, parola, username? }
router.post("/register", async (req, res) => {
  const nume = String(req.body?.nume ?? "").trim();
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const parola = String(req.body?.parola ?? "");
  const usernameTrimis = req.body?.username;

  if (!nume) return res.status(400).json({ error: "Numele este obligatoriu" });
  if (nume.length > NUME_MAX) {
    return res.status(400).json({ error: `Numele are maximum ${NUME_MAX} de caractere` });
  }
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: "Email invalid" });
  if (parola.length < PAROLA_MIN) {
    return res
      .status(400)
      .json({ error: `Parola trebuie să aibă minimum ${PAROLA_MIN} caractere` });
  }

  let username;
  if (usernameTrimis === undefined || usernameTrimis === null || usernameTrimis === "") {
    username = await usernameDinEmail(email);
  } else {
    username = String(usernameTrimis).trim().toLowerCase();
    if (!USERNAME_RE.test(username)) {
      return res.status(400).json({
        error: "Numele de utilizator are 3–30 de caractere: litere mici, cifre, . _ -",
      });
    }
  }

  const parolaHash = await bcrypt.hash(parola, BCRYPT_COST);
  try {
    const [result] = await pool.query(
      "INSERT INTO users (nume, username, email, parola_hash) VALUES (?, ?, ?, ?)",
      [nume, username, email, parolaHash]
    );
    const user = { id: result.insertId, nume, username, email, totp_activ: false };
    res.status(201).json({ token: creeazaToken(user), user: userPublic(user) });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      const peUsername = String(err.sqlMessage).includes("username");
      return res.status(409).json({
        error: peUsername
          ? "Numele de utilizator este deja folosit"
          : "Există deja un cont cu acest email",
      });
    }
    throw err;
  }
});

// POST /auth/login  { identificator (email sau nume de utilizator) | email, parola }
router.post("/login", async (req, res) => {
  const identificator = String(req.body?.identificator ?? req.body?.email ?? "")
    .trim()
    .toLowerCase();
  const parola = String(req.body?.parola ?? "");

  const [rows] = await pool.query(
    `SELECT id, nume, username, email, parola_hash, totp_activ
     FROM users WHERE email = ? OR username = ?`,
    [identificator, identificator]
  );
  const user = rows[0];

  // Același mesaj pentru cont inexistent și pentru parolă greșită
  const ok = user ? await bcrypt.compare(parola, user.parola_hash) : false;
  if (!ok) {
    return res.status(401).json({ error: "Email sau parolă greșită" });
  }

  // Cu 2FA activ, parola nu ajunge: se cere și codul din aplicație
  if (user.totp_activ) {
    return res.json({ necesita2fa: true, tokenTemporar: creeazaTokenTemporar(user) });
  }

  res.json({ token: creeazaToken(user), user: userPublic(user) });
});

// Încercările greșite pentru fiecare token temporar (în memorie, ajunge pentru 5 minute)
const incercari = new Map();

// Codul trimis este corect? (TOTP sau un cod de rezervă nefolosit, care se consumă)
async function verificaAlDoileaFactor(user, cod) {
  if (codCorect(user.totp_secret, cod)) return true;
  const recuperare = normalizeazaCodRecuperare(cod);
  if (!/^[0-9a-f]{4}-[0-9a-f]{4}$/.test(recuperare)) return false;
  const [coduri] = await pool.query(
    "SELECT id, cod_hash FROM coduri_recuperare WHERE user_id = ? AND folosit_la IS NULL",
    [user.id]
  );
  for (const c of coduri) {
    if (await bcrypt.compare(recuperare, c.cod_hash)) {
      await pool.query("UPDATE coduri_recuperare SET folosit_la = NOW() WHERE id = ?", [c.id]);
      return true;
    }
  }
  return false;
}

// POST /auth/2fa/login  { tokenTemporar, cod }: al doilea pas al autentificării
router.post("/2fa/login", async (req, res) => {
  const tokenTemporar = String(req.body?.tokenTemporar ?? "");
  let payload;
  try {
    payload = jwt.verify(tokenTemporar, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: "Sesiunea a expirat, autentifică-te din nou" });
  }
  if (payload.scop !== "2fa") {
    return res.status(401).json({ error: "Token invalid" });
  }

  const greseli = incercari.get(tokenTemporar) ?? 0;
  if (greseli >= INCERCARI_2FA) {
    return res.status(429).json({ error: "Prea multe încercări, autentifică-te din nou" });
  }

  const [rows] = await pool.query(
    "SELECT id, nume, username, email, totp_secret, totp_activ FROM users WHERE id = ?",
    [payload.sub]
  );
  const user = rows[0];
  if (!user || !user.totp_activ) {
    return res.status(401).json({ error: "Autentifică-te din nou" });
  }

  if (!(await verificaAlDoileaFactor(user, req.body?.cod))) {
    incercari.set(tokenTemporar, greseli + 1);
    setTimeout(() => incercari.delete(tokenTemporar), 5 * 60 * 1000).unref();
    return res.status(401).json({ error: "Cod greșit" });
  }

  incercari.delete(tokenTemporar);
  res.json({ token: creeazaToken(user), user: userPublic(user) });
});

// GET /auth/me (verifică token-ul și întoarce utilizatorul curent)
router.get("/me", requireAuth, async (req, res) => {
  const [rows] = await pool.query(
    "SELECT id, nume, username, email, totp_activ FROM users WHERE id = ?",
    [req.user.id]
  );
  if (rows.length === 0) {
    return res.status(401).json({ error: "Utilizatorul nu mai există" });
  }
  res.json(userPublic(rows[0]));
});

// POST /auth/2fa/setup: secret nou + cod QR (2FA nu e activ până la primul cod corect)
router.post("/2fa/setup", requireAuth, async (req, res) => {
  const [rows] = await pool.query("SELECT email, totp_activ FROM users WHERE id = ?", [
    req.user.id,
  ]);
  if (rows.length === 0) return res.status(401).json({ error: "Utilizatorul nu mai există" });
  if (rows[0].totp_activ) {
    return res.status(400).json({ error: "Autentificarea în doi pași este deja activă" });
  }
  const { secret, otpauth, qr } = await secretNou(rows[0].email);
  await pool.query("UPDATE users SET totp_secret = ? WHERE id = ?", [secret, req.user.id]);
  res.json({ secret, otpauth, qr });
});

// POST /auth/2fa/activeaza  { cod }: primul cod din aplicație confirmă că a fost scanat corect
router.post("/2fa/activeaza", requireAuth, async (req, res) => {
  const [rows] = await pool.query("SELECT totp_secret, totp_activ FROM users WHERE id = ?", [
    req.user.id,
  ]);
  const user = rows[0];
  if (!user?.totp_secret) {
    return res.status(400).json({ error: "Pornește întâi configurarea (scanează codul QR)" });
  }
  if (user.totp_activ) {
    return res.status(400).json({ error: "Autentificarea în doi pași este deja activă" });
  }
  if (!codCorect(user.totp_secret, req.body?.cod)) {
    return res.status(400).json({ error: "Cod greșit" });
  }

  const coduri = coduriRecuperareNoi();
  const hashuri = await Promise.all(coduri.map(hashCod));
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query("UPDATE users SET totp_activ = TRUE WHERE id = ?", [req.user.id]);
    await conn.query("DELETE FROM coduri_recuperare WHERE user_id = ?", [req.user.id]);
    await conn.query("INSERT INTO coduri_recuperare (user_id, cod_hash) VALUES ?", [
      hashuri.map((h) => [req.user.id, h]),
    ]);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
  // codurile în clar apar doar acum, o singură dată
  res.json({ totp_activ: true, coduriRecuperare: coduri });
});

// POST /auth/2fa/dezactiveaza  { parola, cod }: cere și parola, și un cod
router.post("/2fa/dezactiveaza", requireAuth, async (req, res) => {
  const [rows] = await pool.query(
    "SELECT id, parola_hash, totp_secret, totp_activ FROM users WHERE id = ?",
    [req.user.id]
  );
  const user = rows[0];
  if (!user?.totp_activ) {
    return res.status(400).json({ error: "Autentificarea în doi pași nu este activă" });
  }
  const parolaOk = await bcrypt.compare(String(req.body?.parola ?? ""), user.parola_hash);
  if (!parolaOk || !(await verificaAlDoileaFactor(user, req.body?.cod))) {
    return res.status(400).json({ error: "Parola sau codul sunt greșite" });
  }
  await pool.query("UPDATE users SET totp_activ = FALSE, totp_secret = NULL WHERE id = ?", [
    req.user.id,
  ]);
  await pool.query("DELETE FROM coduri_recuperare WHERE user_id = ?", [req.user.id]);
  res.json({ totp_activ: false });
});

export default router;
