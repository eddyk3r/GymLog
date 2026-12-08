// Sistemul de rank-uri (pagina Rank).
// Din greutate × repetări se estimează 1RM (formula Epley), apoi se compară cu greutatea
// corporală. Pragurile sunt aproximative, după standardele de forță uzuale
// (începător → elită); sunt pentru motivație, nu un test oficial.

// Rangurile, de la cel mai mic la cel mai mare. "start" = poziția pe scara 0–4
// (0 începător, 1 novice, 2 intermediar, 3 avansat, 4 elită) de la care începe rangul.
export const RANGURI = [
  { id: "wood", nume: "Wood", start: -1, culoare: "#8a5a2b", luminos: "#c98b4f" },
  { id: "bronze", nume: "Bronze", start: 0, culoare: "#8c4f2b", luminos: "#d98a5a" },
  { id: "silver", nume: "Silver", start: 0.75, culoare: "#6b7684", luminos: "#c9d1db" },
  { id: "gold", nume: "Gold", start: 1.5, culoare: "#a07a12", luminos: "#f2c94c" },
  { id: "platinum", nume: "Platinum", start: 2, culoare: "#1f7f78", luminos: "#5fe0cf" },
  { id: "diamond", nume: "Diamond", start: 2.5, culoare: "#3f4fb5", luminos: "#8fa2ff" },
  { id: "champion", nume: "Champion", start: 3, culoare: "#7a2fa8", luminos: "#d38bff" },
  { id: "titan", nume: "Titan", start: 3.5, culoare: "#a3161c", luminos: "#ff5a5f" },
  { id: "olympian", nume: "Olympian", start: 4.25, culoare: "#1d6f8f", luminos: "#ffe28a" },
];

const ROMANE = ["I", "II", "III"];

// Nivelurile: fiecare rang are I, II, III (de jos în sus); Olympian e unul singur, vârful.
export const NIVELURI = RANGURI.flatMap((r, i) => {
  if (r.id === "olympian") return [{ rang: r, indexRang: i, sub: 0, eticheta: r.nume, start: r.start }];
  const urm = RANGURI[i + 1].start;
  const pas = (urm - r.start) / 3;
  return ROMANE.map((roman, sub) => ({
    rang: r,
    indexRang: i,
    sub,
    eticheta: `${r.nume} ${roman}`,
    start: r.start + pas * sub,
  }));
});

// Exercițiile cu rank. praguri = 1RM / greutatea corporală la începător, novice,
// intermediar, avansat, elită (bărbați); "corp: true" = exercițiu cu greutatea corpului,
// unde pragurile sunt repetări, iar rigla de kg înseamnă greutate adăugată.
// catalog = id-urile din catalog care contează ca acest exercițiu (pentru istoricul tău).
export const EXERCITII_RANK = [
  { id: "bench-press", nume: "Bench Press", praguri: [0.5, 0.75, 1, 1.5, 2], femei: 0.6,
    catalog: ["bench-press"] },
  { id: "squat", nume: "Squat", img: "full-squat", praguri: [0.75, 1.25, 1.5, 2.25, 2.75], femei: 0.75,
    catalog: ["full-squat", "squat"] },
  { id: "deadlift", nume: "Deadlift", praguri: [1, 1.5, 2, 2.5, 3], femei: 0.75,
    catalog: ["deadlift", "sumo-deadlift"] },
  { id: "overhead-press", nume: "Overhead Press", img: "barbell-standing-military-press",
    praguri: [0.35, 0.55, 0.75, 1, 1.3], femei: 0.6,
    catalog: ["barbell-standing-military-press"] },
  { id: "bent-over-row", nume: "Barbell Row", praguri: [0.5, 0.75, 1, 1.25, 1.6], femei: 0.65,
    catalog: ["bent-over-row"] },
  { id: "barbell-curl", nume: "Barbell Curl", praguri: [0.2, 0.4, 0.6, 0.85, 1.1], femei: 0.6,
    catalog: ["barbell-curl", "ez-barbell-curl"] },
  { id: "pull-up", nume: "Pull-up", corp: true, praguri: [1, 5, 12, 20, 30],
    pragFemei: [1, 3, 7, 12, 20], catalog: ["pull-up"] },
  { id: "push-up", nume: "Push-up", corp: true, praguri: [5, 15, 30, 50, 75],
    pragFemei: [2, 8, 18, 30, 50], catalog: ["push-up"] },
  { id: "chest-dip", nume: "Dips", corp: true, praguri: [2, 8, 15, 25, 40],
    pragFemei: [1, 4, 8, 15, 25], catalog: ["chest-dip"] },
];

// 1RM estimat (Epley); la o singură repetare, 1RM = greutatea
export function unuRM(kg, rep) {
  if (rep <= 0) return 0;
  return rep === 1 ? kg : kg * (1 + rep / 30);
}

// La exercițiile cu greutatea corpului: greutatea adăugată se transformă
// în repetări echivalente doar cu greutatea corpului (tot prin Epley)
export function repEchivalente(corp, extraKg, rep) {
  if (rep <= 0) return 0;
  if (!extraKg) return rep;
  const total = (corp + extraKg) * (1 + rep / 30);
  return Math.max(rep, 30 * (total / corp - 1));
}

// Pragurile pentru sexul ales
function praguriPentru(ex, sex) {
  if (ex.corp) return sex === "f" ? ex.pragFemei : ex.praguri;
  return sex === "f" ? ex.praguri.map((p) => p * ex.femei) : ex.praguri;
}

// Scorul (raport 1RM / corp sau repetări) -> poziția pe scara 0–4, liniar între praguri
function pozitie(scor, praguri) {
  if (scor <= 0) return -1;
  if (scor < praguri[0]) return scor / praguri[0] - 1; // sub începător: Wood
  for (let i = 0; i < 4; i += 1) {
    if (scor < praguri[i + 1]) return i + (scor - praguri[i]) / (praguri[i + 1] - praguri[i]);
  }
  // peste elită: aceeași pantă ca între avansat și elită
  return 4 + (scor - praguri[4]) / (praguri[4] - praguri[3]);
}

// Inversul lui pozitie: ce scor trebuie pentru o poziție
function scorPentru(poz, praguri) {
  if (poz < 0) return (poz + 1) * praguri[0];
  if (poz >= 4) return praguri[4] + (poz - 4) * (praguri[4] - praguri[3]);
  const i = Math.floor(poz);
  return praguri[i] + (poz - i) * (praguri[i + 1] - praguri[i]);
}

function scorul(ex, corp, kg, rep) {
  return ex.corp ? repEchivalente(corp, kg, rep) : unuRM(kg, rep) / corp;
}

// Rangul unui set: nivelul, indexul lui, progresul spre următorul și ce mai lipsește
export function calculeazaRank(ex, { corp, sex }, kg, rep) {
  const praguri = praguriPentru(ex, sex);
  const poz = pozitie(scorul(ex, corp, kg, rep), praguri);

  let index = 0;
  for (let i = 0; i < NIVELURI.length; i += 1) if (poz >= NIVELURI[i].start) index = i;
  const nivel = NIVELURI[index];
  const urmator = NIVELURI[index + 1] ?? null;

  let progres = 1;
  let lipsa = null;
  if (urmator) {
    progres = Math.min(1, Math.max(0, (poz - nivel.start) / (urmator.start - nivel.start)));
    const scorTinta = scorPentru(urmator.start, praguri);
    if (ex.corp) {
      // câte repetări (cu aceeași greutate adăugată) mai trebuie
      let r = rep;
      while (r < 500 && repEchivalente(corp, kg, r) < scorTinta) r += 1;
      lipsa = { rep: Math.max(1, r - rep) };
    } else {
      // câte kg (la aceleași repetări) mai trebuie, rotunjit în sus la 2.5 kg
      const kgTinta = (scorTinta * corp) / (rep === 1 ? 1 : 1 + rep / 30);
      lipsa = { kg: Math.max(2.5, Math.ceil((kgTinta - kg) / 2.5) * 2.5) };
    }
  }

  return { index, nivel, urmator, progres, lipsa, unuRM: ex.corp ? null : unuRM(kg, rep) };
}

// Cel mai bun set din istoric pentru un exercițiu (după 1RM estimat)
export function celMaiBunSet(ex, istoric) {
  let best = null;
  for (const intrare of istoric) {
    if (!intrare.seturi || !ex.catalog.includes(intrare.catalogId)) continue;
    for (const s of intrare.seturi) {
      const valoare = ex.corp ? s.rep + s.kg / 10 : unuRM(s.kg, s.rep);
      if (!best || valoare > best.valoare) best = { kg: s.kg, rep: s.rep, valoare };
    }
  }
  return best;
}
