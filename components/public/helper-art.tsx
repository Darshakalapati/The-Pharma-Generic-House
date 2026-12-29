import * as React from 'react';

/**
 * The drawings on the two helper cards: a prescription being photographed
 * (Medicines page) and a calendar with a capsule (refill reminder, home page).
 *
 * Decoration only. Each card hides its drawing from screen readers and says
 * what it does in words beside it.
 */
export function HelperArt({ kind }: { kind: 'rx' | 'refill' }) {
  if (kind === 'rx') {
    return (
      <svg viewBox="0 0 170 170" role="presentation">
          <ellipse cx="86" cy="159" rx="64" ry="7" fill="#10302C" opacity=".12" />
          <g transform="rotate(-7 70 80)">
            <rect x="20" y="12" width="98" height="130" rx="9" fill="#fff" stroke="#10302C" strokeOpacity=".14" />
            <path d="M20 21 a9 9 0 0 1 9 -9 h80 a9 9 0 0 1 9 9 v15 h-98z" fill="#6B2C5F" />
            <path d="M33 24 h10 M38 19 v10" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
            <rect x="50" y="21" width="40" height="6" rx="3" fill="#fff" opacity=".55" />
            <rect x="33" y="52" width="72" height="6" rx="3" fill="#CFE3DF" />
            <rect x="33" y="66" width="56" height="6" rx="3" fill="#CFE3DF" />
            <rect x="33" y="80" width="66" height="6" rx="3" fill="#CFE3DF" />
            <rect x="33" y="94" width="44" height="6" rx="3" fill="#CFE3DF" />
            <path
              d="M62 124 c6 -11 10 8 16 -2 s8 6 15 -5"
              fill="none"
              stroke="#0E6B61"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </g>
          <g transform="rotate(8 124 112)">
            <rect x="92" y="56" width="64" height="110" rx="13" fill="#10302C" />
            <rect x="97" y="64" width="54" height="82" rx="6" fill="#EAF5F2" />
            <rect x="108" y="74" width="32" height="46" rx="3" fill="#fff" stroke="#10302C" strokeOpacity=".14" />
            <rect x="108" y="74" width="32" height="8" rx="3" fill="#6B2C5F" />
            <rect x="113" y="88" width="22" height="3" rx="1.5" fill="#CFE3DF" />
            <rect x="113" y="95" width="17" height="3" rx="1.5" fill="#CFE3DF" />
            <rect x="113" y="102" width="20" height="3" rx="1.5" fill="#CFE3DF" />
            <path
              d="M102 79 v-9 h9 M146 79 v-9 h-9 M102 124 v9 h9 M146 124 v9 h-9"
              fill="none"
              stroke="#0E6B61"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="124" cy="156" r="6" fill="#fff" />
          </g>
        </svg>
    );
  }
  return (
    <svg viewBox="0 0 170 170" role="presentation">
        <ellipse cx="84" cy="159" rx="62" ry="7" fill="#10302C" opacity=".12" />
        <rect x="22" y="30" width="116" height="114" rx="13" fill="#fff" stroke="#10302C" strokeOpacity=".14" />
        <path d="M22 43 a13 13 0 0 1 13 -13 h90 a13 13 0 0 1 13 13 v17 h-116z" fill="#6B2C5F" />
        <rect x="49" y="19" width="9" height="24" rx="4.5" fill="#45183E" />
        <rect x="102" y="19" width="9" height="24" rx="4.5" fill="#45183E" />
        {[0, 1, 2].map((row) =>
          [0, 1, 2, 3].map((col) => (
            <rect
              key={`${row}-${col}`}
              x={37 + col * 23}
              y={72 + row * 22}
              width="16"
              height="14"
              rx="4"
              fill="#E3EFEC"
            />
          ))
        )}
        <circle cx="91" cy="101" r="15" fill="#fff" stroke="#0E6B61" strokeWidth="4" />
        <path
          d="M84 101 l5 5 l9 -10"
          fill="none"
          stroke="#0E6B61"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <g transform="rotate(-20 130 136)">
          <path d="M111 124 H132 V148 H111 A12 12 0 0 1 111 124Z" fill="#0E6B61" />
          <path d="M132 124 H153 A12 12 0 0 1 153 148 H132Z" fill="#F4FAF8" />
          <rect x="99.5" y="124.5" width="65" height="23" rx="11.5" fill="none" stroke="#10302C" strokeOpacity=".16" />
          <rect x="110" y="127.5" width="44" height="3" rx="1.5" fill="#fff" opacity=".45" />
        </g>
      </svg>
  );
}
