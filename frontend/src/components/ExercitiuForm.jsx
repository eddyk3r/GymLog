import { useState } from "react";
import { INTENSITATI } from "../constants.js";
import { useLimba } from "../i18n/limba.js";
import styles from "./ExercitiuForm.module.css";

const EXERCITIU_MAX = 60;
const GOL = { exercitiu: "", intensitate: "medie", grupa_id: null, facut: false };

// Formular controlat: state-ul React este sursa de adevăr pentru câmpuri.
// Etapa 10: același formular e folosit la adăugare (pagina Jurnal) și la editare
// (pagina de detaliu): primește valorile de pornire și funcția de salvare.
export default function ExercitiuForm({
  grupe = [], // din GET /grupe: [{ id, nume }]
  initial = GOL,
  onSubmit,
  submitLabel,
  resetDupaSalvare = true,
  arataStatus = false,
}) {
  const { t, numeGrupa, mesajEroare } = useLimba();
  const [exercitiu, setExercitiu] = useState(initial.exercitiu);
  const [intensitate, setIntensitate] = useState(initial.intensitate);
  const [grupaId, setGrupaId] = useState(initial.grupa_id);
  const [facut, setFacut] = useState(initial.facut);
  // "" | "gol" | "max" | "grupa" | o eroare de la server; textul se alege la afișare, în limba curentă
  const [eroare, setEroare] = useState("");
  const [trimite, setTrimite] = useState(false);

  // Grupele vin de la server după prima randare; până alegi una, e selectată prima
  const grupaAleasa = grupaId ?? grupe[0]?.id ?? null;

  function valideaza() {
    const text = exercitiu.trim();
    if (text === "") return "gol";
    if (text.length > EXERCITIU_MAX) return "max";
    if (grupaAleasa === null) return "grupa";
    return "";
  }

  async function handleSubmit(e) {
    e.preventDefault(); // oprește reîncărcarea paginii

    const problema = valideaza();
    if (problema) {
      setEroare(problema);
      return;
    }

    setEroare("");
    setTrimite(true);
    try {
      await onSubmit({
        exercitiu: exercitiu.trim(),
        intensitate,
        grupa_id: grupaAleasa,
        facut,
      });
      // golim câmpurile doar dacă salvarea a reușit (și doar la adăugare)
      if (resetDupaSalvare) {
        setExercitiu(GOL.exercitiu);
        setIntensitate(GOL.intensitate);
        setGrupaId(GOL.grupa_id);
        setFacut(GOL.facut);
      }
    } catch (err) {
      setEroare(err);
    } finally {
      setTrimite(false);
    }
  }

  let mesaj = "";
  if (eroare === "gol") mesaj = t("form.errGol");
  else if (eroare === "max") mesaj = t("form.errMax", EXERCITIU_MAX);
  else if (eroare === "grupa") mesaj = t("form.errGrupa");
  else if (eroare) mesaj = mesajEroare(eroare);

  return (
    <form
      className={styles.form}
      onSubmit={handleSubmit}
      noValidate
      data-testid="form"
    >
      <label>
        {t("form.exercitiu")}
        <input
          type="text"
          value={exercitiu}
          onChange={(e) => setExercitiu(e.target.value)}
          placeholder={t("form.placeholder")}
          maxLength={EXERCITIU_MAX}
          aria-invalid={eroare === "gol" || eroare === "max"}
          data-testid="form-title"
        />
      </label>

      <label>
        {t("form.intensitate")}
        <select
          value={intensitate}
          onChange={(e) => setIntensitate(e.target.value)}
          data-testid="form-intensitate"
        >
          {INTENSITATI.map((i) => (
            <option key={i} value={i}>
              {t(`int.${i}`)}
            </option>
          ))}
        </select>
      </label>

      <label>
        {t("form.grupa")}
        {/* valorile din select sunt text; se convertesc înapoi în număr (id-ul grupei) */}
        <select
          value={grupaAleasa ?? ""}
          onChange={(e) => setGrupaId(Number(e.target.value))}
          data-testid="form-grupa_id"
        >
          {grupe.map((g) => (
            <option key={g.id} value={g.id}>
              {numeGrupa(g.nume)}
            </option>
          ))}
        </select>
      </label>

      {arataStatus && (
        <label className={styles.checkbox}>
          <input
            type="checkbox"
            checked={facut}
            onChange={(e) => setFacut(e.target.checked)}
            data-testid="form-facut"
          />
          {t("form.facut")}
        </label>
      )}

      {mesaj && (
        <p className="error" data-testid="form-error">
          {mesaj}
        </p>
      )}

      <button type="submit" disabled={trimite} data-testid="form-submit">
        {trimite ? t("form.saving") : (submitLabel ?? t("form.submit"))}
      </button>
    </form>
  );
}
