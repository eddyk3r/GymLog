import express from "express";
import cors from "cors";
import exercitiiRouter from "./routes/exercitii.js";
import grupeRouter from "./routes/grupe.js";
import istoricRouter from "./routes/istoric.js";
import authRouter from "./routes/auth.js";
import profilRouter from "./routes/profil.js";
import { requireAuth } from "./middleware/auth.js";

const app = express();

// CORS: browserul blochează cererile de pe :5173 către :3001
// dacă serverul nu spune explicit că le permite
app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:5173" }));

// Transformă corpul JSON al cererii în req.body
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// Etapa 11: înregistrare, autentificare, utilizatorul curent
app.use("/auth", authRouter);

// Tot ce e sub /exercitii (jurnalul, resursa din tw.json) și /istoric
// (exercițiile terminate, pentru statistici) cere un token valid
app.use("/exercitii", requireAuth, exercitiiRouter);
app.use("/istoric", requireAuth, istoricRouter);
// Greutatea corporală și sexul, pentru pagina Rank
app.use("/profil", requireAuth, profilRouter);

// Grupele musculare sunt o listă comună, aceeași pentru toți: rămân publice
app.use("/grupe", grupeRouter);

// Rută necunoscută
app.use((req, res) => {
  res.status(404).json({ error: "Ruta nu există" });
});

// Tratare centralizată a erorilor (Express 5 trimite aici și erorile async).
// JSON invalid în corp vine de la express.json() cu status 400.
app.use((err, req, res, next) => {
  // Cheie străină invalidă, de exemplu grupa_id inexistent
  if (err.code === "ER_NO_REFERENCED_ROW_2") {
    return res.status(400).json({ error: "Grupa nu există" });
  }
  const status = err.status || 500;
  if (status === 500) console.error(err);
  let mesaj = err.message;
  if (status === 500) mesaj = "Eroare internă";
  else if (err.type === "entity.parse.failed") mesaj = "Corpul cererii nu este JSON valid";
  res.status(status).json({ error: mesaj });
});

export default app;
