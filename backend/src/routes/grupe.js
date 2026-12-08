import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

// GET /grupe (lista comună, folosită de select-ul din formular).
// Ordonată după id, ca în bara de grupe din frontend.
router.get("/", async (req, res) => {
  const [rows] = await pool.query("SELECT id, nume FROM grupe ORDER BY id");
  res.json(rows);
});

export default router;
