import { useRef } from "react";
import styles from "./RiglaSlider.module.css";

const PX_PE_PAS = 12; // distanța dintre două linii ale riglei

// Riglă glisantă: tragi de ea (mouse sau deget), apeși − / + sau săgețile de pe tastatură.
// Este un slider adevărat pentru cititoarele de ecran (role="slider" + aria-*).
export default function RiglaSlider({
  eticheta,
  valoare,
  min,
  max,
  pas,
  unitate,
  majorLa = 10,
  onChange,
  onStart,
  testid,
}) {
  const tragere = useRef(null);

  function seteaza(v) {
    const pasi = Math.round((v - min) / pas);
    const nou = Math.min(max, Math.max(min, min + pasi * pas));
    const rotunjit = Number(nou.toFixed(2));
    if (rotunjit !== valoare) onChange(rotunjit);
  }

  function handlePointerDown(e) {
    onStart?.();
    e.currentTarget.setPointerCapture(e.pointerId);
    tragere.current = { x: e.clientX, v: valoare };
  }

  function handlePointerMove(e) {
    if (!tragere.current) return;
    const dx = e.clientX - tragere.current.x;
    // tragi spre stânga = valoare mai mare, ca la o riglă reală
    seteaza(tragere.current.v - (dx / PX_PE_PAS) * pas);
  }

  function handlePointerUp() {
    tragere.current = null;
  }

  function handleKeyDown(e) {
    const pasi = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 };
    if (e.key in pasi) {
      e.preventDefault();
      onStart?.();
      seteaza(valoare + pasi[e.key] * pas);
    } else if (e.key === "Home") {
      e.preventDefault();
      seteaza(min);
    } else if (e.key === "End") {
      e.preventDefault();
      seteaza(max);
    }
  }

  const pasi = Math.round((max - min) / pas);
  const deplasare = ((valoare - min) / pas) * PX_PE_PAS;

  return (
    <div className={styles.rigla}>
      <div className={styles.cap}>
        <span className={styles.eticheta}>{eticheta}</span>
        <span className={styles.valoare}>
          {valoare}
          <small>{unitate}</small>
        </span>
      </div>
      <div className={styles.rand}>
        <button
          type="button"
          className={styles.buton}
          onClick={() => {
            onStart?.();
            seteaza(valoare - pas);
          }}
          aria-label={`${eticheta} −`}
        >
          −
        </button>
        <div
          className={styles.pista}
          role="slider"
          tabIndex={0}
          aria-label={eticheta}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={valoare}
          aria-valuetext={`${valoare} ${unitate}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={handleKeyDown}
          data-testid={testid}
        >
          <div
            className={styles.linii}
            style={{
              width: `${pasi * PX_PE_PAS + 2}px`,
              transform: `translateX(${-deplasare - 1}px)`,
              "--minor": `${PX_PE_PAS}px`,
              "--major": `${PX_PE_PAS * majorLa}px`,
            }}
          />
          <span className={styles.ac} aria-hidden="true" />
        </div>
        <button
          type="button"
          className={styles.buton}
          onClick={() => {
            onStart?.();
            seteaza(valoare + pas);
          }}
          aria-label={`${eticheta} +`}
        >
          +
        </button>
      </div>
    </div>
  );
}
