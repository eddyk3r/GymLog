import { Router } from "express";
import { pool } from "../db.js";
import { parseId, valideazaExercitiu } from "../validation.js";

const router = Router();

// Regula de proprietate: fiecare interogare filtrează după req.user.id,
// adică după id-ul din token, niciodată după un user_id trimis de client.

// JOIN cu grupe, ca răspunsul să conțină și numele grupei.
// "grupa" păstrează forma folosită de frontend din etapele anterioare (de exemplu "piept").
const SELECT_EXERCITIU = `
  SELECT e.id, e.exercitiu, e.intensitate, e.facut, e.grupa_id,
         g.nume AS grupa, e.catalog_id AS catalogId, e.created_at
  FROM exercitii e
  LEFT JOIN grupe g ON g.id = e.grupa_id
`;

// Cheile acceptate de valideazaExercitiu -> coloanele din tabelă.
// Numele coloanelor din UPDATE vin doar de aici, niciodată din ce trimite clientul.
const COLOANE = {
  exercitiu: "exercitiu",
  intensitate: "intensitate",
  facut: "facut",
  grupa_id: "grupa_id",
  catalogId: "catalog_id",
};

// MariaDB întoarce BOOLEAN ca 0 sau 1
function mapExercitiu(row) {
  return { ...row, facut: Boolean(row.facut) };
}

async function getExercitiu(id, userId) {
  const [rows] = await pool.query(
    `${SELECT_EXERCITIU} WHERE e.id = ? AND e.user_id = ?`,
    [id, userId]
  );
  return rows.length ? mapExercitiu(rows[0]) : null;
}

// Catalogul trimite numele grupei ("piept"); în tabelă se salvează id-ul ei
async function numeInId(date) {
  if (date.grupa === undefined) return;
  const [rows] = await pool.query("SELECT id FROM grupe WHERE nume = ?", [date.grupa]);
  if (rows.length === 0) {
    const err = new Error("Grupa nu există");
    err.status = 400;
    throw err;
  }
  date.grupa_id = rows[0].id;
  delete date.grupa;
}

// Validează :id și încarcă exercițiul, sau răspunde cu 400 / 404
async function loadExercitiu(req, res) {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Id invalid" });
    return null;
  }
  const exercitiu = await getExercitiu(id, req.user.id);
  if (!exercitiu) {
    res.status(404).json({ error: "Exercițiul nu există" });
    return null;
  }
  return exercitiu;
}

// GET /exercitii (în ordinea adăugării, ca ordinea dintr-un antrenament)
router.get("/", async (req, res) => {
  const [rows] = await pool.query(
    `${SELECT_EXERCITIU} WHERE e.user_id = ? ORDER BY e.id ASC`,
    [req.user.id]
  );
  res.json(rows.map(mapExercitiu));
});

// GET /exercitii/:id
router.get("/:id", async (req, res) => {
  const exercitiu = await loadExercitiu(req, res);
  if (exercitiu) res.json(exercitiu);
});

// POST /exercitii (id-ul îl dă baza de date; un id trimis de client este ignorat)
router.post("/", async (req, res) => {
  const { erori, date } = valideazaExercitiu(req.body ?? {});
  if (erori.length > 0) {
    return res.status(400).json({ error: erori.join("; ") });
  }
  await numeInId(date);

  // Semnele de întrebare țin datele în afara textului SQL: fără SQL injection
  const [result] = await pool.query(
    `INSERT INTO exercitii (user_id, grupa_id, exercitiu, facut, intensitate, catalog_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      req.user.id,
      date.grupa_id,
      date.exercitiu,
      date.facut,
      date.intensitate,
      date.catalogId ?? null,
    ]
  );
  // se întoarce rândul citit din baza de date (cu numele grupei), nu ce s-a trimis
  res.status(201).json(await getExercitiu(result.insertId, req.user.id));
});

// PATCH /exercitii/:id (modificare parțială, de exemplu { facut: true })
router.patch("/:id", async (req, res) => {
  const exercitiu = await loadExercitiu(req, res);
  if (!exercitiu) return;

  const { erori, date } = valideazaExercitiu(req.body ?? {}, { partial: true });
  if (erori.length > 0) {
    return res.status(400).json({ error: erori.join("; ") });
  }
  await numeInId(date);

  const chei = Object.keys(date); // doar câmpurile acceptate de valideazaExercitiu
  if (chei.length === 0) {
    return res.status(400).json({ error: "Nimic de actualizat" });
  }
  const set = chei.map((cheie) => `${COLOANE[cheie]} = ?`).join(", ");
  await pool.query(
    `UPDATE exercitii SET ${set} WHERE id = ? AND user_id = ?`,
    [...chei.map((cheie) => date[cheie]), exercitiu.id, req.user.id]
  );
  res.json(await getExercitiu(exercitiu.id, req.user.id));
});

// DELETE /exercitii/:id
router.delete("/:id", async (req, res) => {
  const exercitiu = await loadExercitiu(req, res);
  if (!exercitiu) return;

  await pool.query("DELETE FROM exercitii WHERE id = ? AND user_id = ?", [
    exercitiu.id,
    req.user.id,
  ]);
  res.status(204).end();
});

export default router;
