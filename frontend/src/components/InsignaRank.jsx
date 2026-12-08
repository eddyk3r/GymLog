import { useId } from "react";

// Insigna unui rang, desenată în SVG (design propriu GymLog).
// Forma evoluează cu rangul: Wood = medalion rotund; Bronze–Gold = scut hexagonal;
// Platinum–Diamond = scut cu aripi mici; Champion–Titan = aripi mari; Olympian = lauri și coroană.
// sub = 0 / 1 / 2 (I / II / III), desenat ca diamante mici sub insignă.

const HEX = "M100 22 L148 50 L148 106 L100 134 L52 106 L52 50 Z";
const HEX_INTERIOR = "M100 36 L136 57 L136 99 L100 120 L64 99 L64 57 Z";
const STEA = "M100 56 L108 72 L126 74 L113 87 L116 105 L100 96 L84 105 L87 87 L74 74 L92 72 Z";

// O aripă (partea stângă); cea dreaptă e oglindită
function Aripa({ mare, culoare, margine }) {
  const pene = mare
    ? [
        "M58 62 C36 48 18 44 4 46 C18 54 28 62 34 72 Z",
        "M56 76 C34 70 16 72 2 80 C18 82 30 86 38 94 Z",
        "M58 90 C40 90 24 96 12 108 C28 106 40 106 48 110 Z",
        "M62 104 C48 108 38 116 30 128 C44 122 54 120 62 120 Z",
      ]
    : [
        "M56 70 C42 62 30 62 20 66 C30 70 38 76 42 84 Z",
        "M56 86 C44 84 32 88 24 96 C34 96 42 98 48 102 Z",
        "M60 100 C50 104 42 110 38 118 C46 114 54 114 60 114 Z",
      ];
  return (
    <g fill={culoare} stroke={margine} strokeWidth="1.5" strokeLinejoin="round">
      {pene.map((d) => (
        <path key={d} d={d} />
      ))}
    </g>
  );
}

export default function InsignaRank({ rang, indexRang, sub = 0, marime = 160, stinsa = false }) {
  const id = useId().replace(/:/g, "");
  const { culoare, luminos } = rang;
  const aripi = indexRang >= 6 ? "mari" : indexRang >= 4 ? "mici" : null;
  const olimpian = rang.id === "olympian";

  return (
    <svg
      viewBox="0 0 200 160"
      width={marime}
      height={(marime * 160) / 200}
      role="img"
      aria-label={rang.nume}
      style={stinsa ? { filter: "grayscale(1)", opacity: 0.35 } : undefined}
    >
      <defs>
        <linearGradient id={`m${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={luminos} />
          <stop offset="1" stopColor={culoare} />
        </linearGradient>
        <radialGradient id={`g${id}`} cx="0.5" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="0.35" stopColor={luminos} />
          <stop offset="1" stopColor={culoare} />
        </radialGradient>
      </defs>

      {/* aripile, în spatele scutului */}
      {aripi && (
        <>
          <Aripa mare={aripi === "mari"} culoare="#1b1b1f" margine={culoare} />
          <g transform="translate(200 0) scale(-1 1)">
            <Aripa mare={aripi === "mari"} culoare="#1b1b1f" margine={culoare} />
          </g>
        </>
      )}

      {/* lauri pentru Olympian */}
      {olimpian &&
        [0, 1].map((parte) => (
          <g key={parte} transform={parte ? "translate(200 0) scale(-1 1)" : undefined} fill={luminos}>
            {[0, 1, 2, 3, 4].map((k) => (
              <ellipse
                key={k}
                cx={46 - k * 3}
                cy={120 - k * 18}
                rx="9"
                ry="4.5"
                transform={`rotate(${-50 + k * 14} ${46 - k * 3} ${120 - k * 18})`}
              />
            ))}
          </g>
        ))}

      {/* corpul insignei */}
      {indexRang === 0 ? (
        <>
          <circle cx="100" cy="78" r="54" fill={`url(#m${id})`} stroke="#2a1a0c" strokeWidth="4" />
          <circle cx="100" cy="78" r="40" fill={`url(#g${id})`} stroke="#2a1a0c" strokeWidth="2" opacity="0.9" />
          {/* inelele lemnului */}
          <circle cx="100" cy="78" r="30" fill="none" stroke="#2a1a0c" strokeOpacity="0.25" />
          <circle cx="100" cy="78" r="20" fill="none" stroke="#2a1a0c" strokeOpacity="0.25" />
        </>
      ) : (
        <>
          <path d={HEX} fill={`url(#m${id})`} stroke="#111" strokeWidth="4" strokeLinejoin="round" />
          {indexRang >= 4 && (
            <path d={HEX} fill="none" stroke={luminos} strokeWidth="2" transform="translate(100 78) scale(1.12) translate(-100 -78)" />
          )}
          <path d={HEX_INTERIOR} fill={`url(#g${id})`} stroke="#111" strokeWidth="2.5" strokeLinejoin="round" />
        </>
      )}

      {/* steaua din centru */}
      <path d={STEA} fill="#fff8ec" stroke="#111" strokeWidth="2" strokeLinejoin="round" transform="translate(0 0)" />

      {/* coroana pentru Olympian */}
      {olimpian && (
        <path
          d="M78 22 L84 6 L92 16 L100 2 L108 16 L116 6 L122 22 Z"
          fill={luminos}
          stroke="#111"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}

      {/* I / II / III */}
      {!olimpian &&
        [0, 1, 2].slice(0, sub + 1).map((k) => (
          <path
            key={k}
            d={`M${100 + (k - sub / 2) * 16} 140 l6 7 l-6 7 l-6 -7 Z`}
            fill={luminos}
            stroke="#111"
            strokeWidth="1.5"
          />
        ))}
    </svg>
  );
}
