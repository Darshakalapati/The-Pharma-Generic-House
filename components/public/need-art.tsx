import * as React from 'react';

/**
 * The drawings on the home page's "What do you need today?" tiles, in tile
 * order: a tablet pack for medicines, a stethoscope for doctors, sample tubes
 * for lab tests, and a mortar and pestle for questions.
 *
 * Each is one SVG on a 220 × 132 canvas, so it scales with its tile and needs
 * no sizes of its own. They are decoration: the tile hides them from screen
 * readers and says what it does in words underneath.
 */
export function NeedArt({ index }: { index: number }) {
  switch (index) {
    case 0:
      return (
        <svg viewBox="0 0 220 132" role="presentation">
          <defs>
            <linearGradient id="nt-foil" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#F3F6F8" />
              <stop offset=".26" stopColor="#C6CFD6" />
              <stop offset=".5" stopColor="#F0F3F5" />
              <stop offset=".76" stopColor="#B5C0C9" />
              <stop offset="1" stopColor="#E6EBEE" />
            </linearGradient>
            <radialGradient id="nt-tab" cx=".34" cy=".28" r=".8">
              <stop offset="0" stopColor="#fff" />
              <stop offset=".52" stopColor="#FAF1F8" />
              <stop offset="1" stopColor="#E7D3E2" />
            </radialGradient>
            <pattern
              id="nt-hatch"
              width="6"
              height="6"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="1" height="6" fill="#fff" opacity=".35" />
            </pattern>
          </defs>
          <ellipse cx="98" cy="118" rx="76" ry="7" fill="#10302C" opacity=".14" />
          <g transform="rotate(-9 94 62)">
            <rect x="26" y="14" width="136" height="94" rx="11" fill="url(#nt-foil)" />
            <rect x="26" y="14" width="136" height="94" rx="11" fill="url(#nt-hatch)" />
            <rect
              x="26.5"
              y="14.5"
              width="135"
              height="93"
              rx="10.5"
              fill="none"
              stroke="#fff"
              strokeOpacity=".8"
            />
            {[42, 80].map((cy) =>
              [56, 94, 132].map((cx) => (
                <g key={`${cx}-${cy}`}>
                  <circle cx={cx} cy={cy + 2.5} r="17" fill="#46545E" opacity=".28" />
                  <circle cx={cx} cy={cy} r="19" fill="#788792" opacity=".3" />
                  <circle cx={cx} cy={cy} r="18" fill="#fff" opacity=".7" />
                  <circle cx={cx} cy={cy} r="15" fill="url(#nt-tab)" />
                </g>
              ))
            )}
          </g>
          <g transform="rotate(-22 172 106)">
            <ellipse cx="172" cy="122" rx="28" ry="4" fill="#10302C" opacity=".16" />
            <path d="M152.5 93.5 H172 V118.5 H152.5 A12.5 12.5 0 0 1 152.5 93.5Z" fill="#0E6B61" />
            <path d="M172 93.5 H191.5 A12.5 12.5 0 0 1 191.5 118.5 H172Z" fill="#F4FAF8" />
            <rect x="151" y="96.5" width="42" height="3" rx="1.5" fill="#fff" opacity=".4" />
            <rect
              x="140.5"
              y="94"
              width="63"
              height="24"
              rx="12"
              fill="none"
              stroke="#10302C"
              strokeOpacity=".14"
            />
          </g>
        </svg>
      );
    case 1:
      return (
        <svg viewBox="0 0 220 132" role="presentation">
          <g transform="translate(11 2) scale(.9)">
            <path
              d="M60 18 C60 70 78 92 100 92 C122 92 140 70 140 18"
              fill="none"
              stroke="#0E6B61"
              strokeWidth="9"
              strokeLinecap="round"
            />
            <path
              d="M100 92 V112 C100 140 152 142 166 116 C171 106 172 98 172 92"
              fill="none"
              stroke="#10302C"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <circle cx="172" cy="72" r="21" fill="#DCE5EA" stroke="#8D9AA5" strokeWidth="5" />
            <circle cx="172" cy="72" r="9" fill="#6B2C5F" />
            <circle cx="60" cy="14" r="8" fill="#10302C" />
            <circle cx="140" cy="14" r="8" fill="#10302C" />
          </g>
        </svg>
      );
    case 2:
      return (
        <svg viewBox="0 0 220 132" role="presentation">
          {[
            { x: 60, turn: -7, cap: '#6B2C5F', liquid: '#86427A', level: 66 },
            { x: 110, turn: 0, cap: '#0E6B61', liquid: '#15897C', level: 78 },
            { x: 160, turn: 7, cap: '#6B2C5F', liquid: '#C98A2B', level: 59 },
          ].map((tube) => (
            <g key={tube.x} transform={`rotate(${tube.turn} ${tube.x} 74)`}>
              <path
                d={`M${tube.x - 15} 30 V109 A15 15 0 0 0 ${tube.x + 15} 109 V30Z`}
                fill="#fff"
                opacity=".6"
              />
              <path
                d={`M${tube.x - 15} ${tube.level} V109 A15 15 0 0 0 ${tube.x + 15} 109 V${tube.level}Z`}
                fill={tube.liquid}
              />
              <path
                d={`M${tube.x - 15} 30 V109 A15 15 0 0 0 ${tube.x + 15} 109 V30`}
                fill="none"
                stroke="#10302C"
                strokeOpacity=".24"
                strokeWidth="3"
              />
              <path
                d={`M${tube.x - 8} 38 V104`}
                stroke="#fff"
                strokeOpacity=".55"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <rect x={tube.x - 22} y="17" width="44" height="15" rx="5" fill={tube.cap} />
            </g>
          ))}
        </svg>
      );
    case 3:
      return (
        <svg viewBox="0 0 220 132" role="presentation">
          <g transform="translate(11 3) scale(.9)">
            <rect
              x="120"
              y="0"
              width="22"
              height="92"
              rx="11"
              transform="rotate(32 131 46)"
              fill="#0E6B61"
            />
            <path
              d="M40 66 H180 C180 108 150 132 110 132 C70 132 40 108 40 66Z"
              fill="#6B2C5F"
            />
            <rect x="30" y="56" width="160" height="16" rx="8" fill="#86427A" />
            <rect x="82" y="130" width="56" height="11" rx="5.5" fill="#45183E" />
            <path
              d="M58 84 C62 104 76 118 96 122"
              fill="none"
              stroke="#fff"
              strokeOpacity=".3"
              strokeWidth="6"
              strokeLinecap="round"
            />
          </g>
        </svg>
      );
    default:
      return null;
  }
}
