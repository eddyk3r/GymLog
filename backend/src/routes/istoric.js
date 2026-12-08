import { Router } from "express";
import { pool } from "../db.js";
import { valideazaIstoric } from "../validation.js";

const router = Router();

// Regula de proprietate: ca în routes/exercitii.js, utilizatorul vine doar din token
// (req.user.id, pus de requireAuth); fiecare interogare are user_id = ?.

// Istoricul exercițiilor terminate (pentru statistici, harta musculară și progres).
// Seturile (kg, rep) stau în tabela istoric_seturi, legată prin istoric_id.
const SELECT_ISTORIC = `
  SELECT i.id, i.exercitiu_id AS exercitiuId, i.catalog_id AS catalogId,
         i.exercitiu, g.nume AS grupa, i.serii, i.data
  FROM istoric i
  LEFT JOIN grupe g ON g.id = i.grupa_id
`;

// Pune seturile lângă intrările lor, în aceeași formă ca înainte: seturi: [{ kg, rep }]
async function cuSeturi(intrari, userId) {
  if (intrari.length === 0) return intrari;
  const [seturi] = await pool.query(
    `SELECT s.istoric_id, s.kg, s.rep
     FROM istoric_seturi s
     JOIN istoric i ON i.id = s.istoric_id
     WHERE i.user_id = ?
     ORDER BY s.istoric_id, s.ordine`,
    [userId]
  );
  const pe = new Map();
  for (const s of seturi) {
    if (!pe.has(s.istoric_id)) pe.set(s.istoric_id, []);
    // DECIMAL vine ca text din mysql2
    pe.get(s.istoric_id).push({ kg: Number(s.kg), rep: s.rep });
  }
  return intrari.map((i) => (pe.has(i.id) ? { ...i, seturi: pe.get(i.id) } : i));
}

// GET /istoric
router.get("/", async (req, res) => {
  const [rows] = await pool.query(
    `${SELECT_ISTORIC} WHERE i.user_id = ? ORDER BY i.data ASC, i.id ASC`,
    [req.user.id]
  );
  res.json(await cuSeturi(rows, req.user.id));
});

// POST /istoric
router.post("/", async (req, res) => {
  const { erori, date } = valideazaIstoric(req.body ?? {});
  if (erori.length > 0) {
    return res.status(400).json({ error: erori.join("; ") });
  }

  // Intrarea și seturile ei se salvează împreună: ori toate, ori nimic (tranzacție)
  const conn = await pool.getConnection();
  let id;
  try {
    await conn.beginTransaction();
    // grupa vine ca nume și exercitiuId poate fi al unui exercițiu șters între timp:
    // subinterogările dau id-ul grupei și păstrează legătura doar dacă exercițiul
    // există și este al utilizatorului (altfel NULL)
    const [result] = await conn.query(
      `INSERT INTO istoric (user_id, exercitiu_id, grupa_id, exercitiu, catalog_id, serii, data)
       VALUES (
         ?,
         (SELECT id FROM exercitii WHERE id = ? AND user_id = ?),
         (SELECT id FROM grupe WHERE nume = ?),
         ?, ?, ?, ?
       )`,
      [
        req.user.id,
        date.exercitiuId,
        req.user.id,
        date.grupa,
        date.exercitiu,
        date.catalogId,
        date.serii,
        new Date(date.data),
      ]
    );
    id = result.insertId;

    if (date.seturi) {
      // VALUES ? cu o listă de rânduri: tot parametrizat, câte un rând pentru fiecare set
      await conn.query("INSERT INTO istoric_seturi (istoric_id, ordine, kg, rep) VALUES ?", [
        date.seturi.map((s, index) => [id, index + 1, s.kg, s.rep]),
      ]);
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  const [rows] = await pool.query(`${SELECT_ISTORIC} WHERE i.id = ?`, [id]);
  const intrare = { ...rows[0], ...(date.seturi ? { seturi: date.seturi } : {}) };
  res.status(201).json(intrare);
});

export default router;
