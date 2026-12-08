import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

// Profilul pentru pagina Rank: greutatea corporală și sexul utilizatorului curent.
// Ca peste tot, utilizatorul vine doar din token (req.user.id).
export const SEXE = ["m", "f"];
const GREUTATE_MIN = 30;
const GREUTATE_MAX = 250;

function mapProfil(row) {
  return {
    // DECIMAL vine ca text din mysql2
    greutate_kg: row.greutate_kg === null ? null : Number(row.greutate_kg),
    sex: row.sex,
  };
}

// GET /profil
router.get("/", async (req, res) => {
  const [rows] = await pool.query("SELECT greutate_kg, sex FROM users WHERE id = ?", [
    req.user.id,
  ]);
  if (rows.length === 0) {
    return res.status(401).json({ error: "Utilizatorul nu mai există" });
  }
  res.json(mapProfil(rows[0]));
});

// PATCH /profil  { greutate_kg?, sex? }
router.patch("/", async (req, res) => {
  const body = req.body ?? {};
  const erori = [];
  const date = {};

  if (body.greutate_kg !== undefined) {
    const g = body.greutate_kg;
    if (typeof g !== "number" || !Number.isFinite(g) || g < GREUTATE_MIN || g > GREUTATE_MAX) {
      erori.push(`greutate_kg trebuie să fie un număr între ${GREUTATE_MIN} și ${GREUTATE_MAX}`);
    } else {
      date.greutate_kg = Math.round(g * 10) / 10;
    }
  }
  if (body.sex !== undefined) {
    if (!SEXE.includes(body.sex)) erori.push("sex trebuie să fie m sau f");
    else date.sex = body.sex;
  }

  if (erori.length > 0) return res.status(400).json({ error: erori.join("; ") });
  // numele coloanelor vin din cheile validate mai sus, valorile rămân parametri
  const coloane = Object.keys(date);
  if (coloane.length === 0) return res.status(400).json({ error: "Nimic de actualizat" });

  await pool.query(
    `UPDATE users SET ${coloane.map((c) => `${c} = ?`).join(", ")} WHERE id = ?`,
    [...coloane.map((c) => date[c]), req.user.id]
  );
  const [rows] = await pool.query("SELECT greutate_kg, sex FROM users WHERE id = ?", [
    req.user.id,
  ]);
  res.json(mapProfil(rows[0]));
});

export default router;
