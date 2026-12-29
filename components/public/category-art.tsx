import * as React from 'react';
import type { DIRECTORY_CATEGORIES } from '@/lib/constants';

type CategoryValue = (typeof DIRECTORY_CATEGORIES)[number]['value'];

/**
 * The drawn objects on the Medicines page's category shelf: a tablet pack for
 * Medicines, a dropper bottle for Herbal, a bandage roll for Surgical, bath and
 * skin care for Wellness, and health foods for General. Each group shows what
 * that category mostly holds.
 *
 * They are decoration: the shelf hides them from screen readers and puts the
 * category's name, description and count in words underneath. Sizes and
 * positions live in fresh-clinic.css under `.fc .rack`.
 */
export function CategoryArt({ value }: { value: CategoryValue }) {
  switch (value) {
    case 'medicine':
      return (
        <>
          <span className="a-pack">
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="a-pill" />
        </>
      );
    case 'herbal':
      return (
        <>
          <span className="a-dropper" />
          <span className="a-bottle" />
          <span className="a-label">
            <svg className="lf" viewBox="0 0 40 40" width="34" height="34">
            <path d="M6 34 C6 14 18 6 34 6 C34 22 26 34 6 34Z" fill="#2F7D4F" />
            <path d="M8 32 C14 22 20 16 30 10" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </span>
        </>
      );
    case 'surgical':
      return (
        <svg className="a-surgical" viewBox="0 0 200 150" width="190" height="142">
        <path d="M92 112 H176 V132 H92Z" fill="#F1ECE0" />
        <path d="M56 34 H130 A24 48 0 0 1 130 130 H56Z" fill="#F7F3EA" />
        <path d="M130 34 A24 48 0 0 1 130 130" fill="none" stroke="#DDD6C6" strokeWidth="2" />
        <path d="M70 36 V128 M88 35 V129 M106 34 V130" stroke="#EBE5D6" strokeWidth="2" />
        <ellipse cx="56" cy="82" rx="24" ry="48" fill="#FFFDF8" stroke="#D8D2C2" strokeWidth="2" />
        <ellipse cx="56" cy="82" rx="15" ry="32" fill="none" stroke="#D8D2C2" strokeWidth="2" />
        <ellipse cx="56" cy="82" rx="6" ry="14" fill="#E3DCCB" />
        <g transform="rotate(-14 150 40)">
        <rect x="112" y="26" width="80" height="26" rx="13" fill="#E9B98F" />
        <rect x="138" y="29" width="28" height="20" rx="4" fill="#F6DCC2" />
        </g>
        </svg>
      );
    case 'wellness':
      return (
        <svg className="a-wellness" viewBox="0 0 224 200" width="200" height="179">
        <defs>
        <linearGradient id="wlw" x1="0" x2="1">
        <stop offset="0" stopColor="#E1E8EB" />
        <stop offset=".3" stopColor="#fff" />
        <stop offset=".65" stopColor="#F4F7F8" />
        <stop offset="1" stopColor="#C6D1D6" />
        </linearGradient>
        <linearGradient id="wlt" x1="0" x2="1">
        <stop offset="0" stopColor="#0A574F" />
        <stop offset=".3" stopColor="#15897C" />
        <stop offset=".6" stopColor="#0E6B61" />
        <stop offset="1" stopColor="#074039" />
        </linearGradient>
        <linearGradient id="wlp" x1="0" x2="1">
        <stop offset="0" stopColor="#45183E" />
        <stop offset=".3" stopColor="#86427A" />
        <stop offset=".6" stopColor="#6B2C5F" />
        <stop offset="1" stopColor="#3A1334" />
        </linearGradient>
        </defs>
        <rect x="26" y="12" width="42" height="12" rx="6" fill="url(#wlp)" />
        <rect x="55" y="22" width="8" height="22" fill="#9AA7B0" />
        <rect x="45" y="42" width="28" height="15" rx="3" fill="url(#wlp)" />
        <rect x="50" y="57" width="18" height="12" fill="#DCE5EA" />
        <path d="M24 94 C24 78 36 68 50 68 H68 C82 68 94 78 94 94 V188 C94 195 89 200 82 200 H36 C29 200 24 195 24 188Z" fill="url(#wlw)" stroke="rgba(16,48,44,.14)" strokeWidth="1.5" />
        <rect x="24.8" y="108" width="68.4" height="62" fill="url(#wlt)" />
        <circle cx="59" cy="139" r="17" fill="rgba(255,255,255,.16)" />
        <path d="M59 126 C66 136 68 140 68 144 A9 9 0 0 1 50 144 C50 140 52 136 59 126Z" fill="#fff" />
        <rect x="110" y="50" width="64" height="13" rx="2" fill="#C6D1D6" />
        <path d="M112 63 H172 L165 177 H119Z" fill="url(#wlw)" stroke="rgba(16,48,44,.14)" strokeWidth="1.5" />
        <path d="M114.3 92 H169.7 L166.6 142 H117.4Z" fill="url(#wlp)" />
        <rect x="128" y="108" width="28" height="5" rx="2.5" fill="rgba(255,255,255,.85)" />
        <rect x="132" y="120" width="20" height="4" rx="2" fill="rgba(255,255,255,.5)" />
        <rect x="123" y="177" width="38" height="23" rx="5" fill="url(#wlt)" />
        <rect x="152" y="162" width="68" height="38" rx="14" fill="#EAD7E5" stroke="#CFAEC7" strokeWidth="1.5" />
        <rect x="162" y="171" width="48" height="20" rx="9" fill="none" stroke="#fff" strokeWidth="2.2" />
        <circle cx="200" cy="146" r="8" fill="rgba(255,255,255,.75)" stroke="#B5D2CC" strokeWidth="1.5" />
        <circle cx="214" cy="130" r="4.5" fill="rgba(255,255,255,.75)" stroke="#B5D2CC" strokeWidth="1.5" />
        <circle cx="188" cy="134" r="3" fill="rgba(255,255,255,.75)" stroke="#B5D2CC" strokeWidth="1.2" />
        </svg>
      );
    case 'general':
      return (
        <svg className="a-general" viewBox="0 0 232 200" width="204" height="176">
        <defs>
        <linearGradient id="gnw" x1="0" x2="1">
        <stop offset="0" stopColor="#E1E8EB" />
        <stop offset=".3" stopColor="#fff" />
        <stop offset=".65" stopColor="#F4F7F8" />
        <stop offset="1" stopColor="#C6D1D6" />
        </linearGradient>
        <linearGradient id="gnt" x1="0" x2="1">
        <stop offset="0" stopColor="#0A574F" />
        <stop offset=".3" stopColor="#15897C" />
        <stop offset=".6" stopColor="#0E6B61" />
        <stop offset="1" stopColor="#074039" />
        </linearGradient>
        <linearGradient id="gnp" x1="0" x2="1">
        <stop offset="0" stopColor="#45183E" />
        <stop offset=".3" stopColor="#86427A" />
        <stop offset=".6" stopColor="#6B2C5F" />
        <stop offset="1" stopColor="#3A1334" />
        </linearGradient>
        <linearGradient id="gnh" x1="0" x2="1">
        <stop offset="0" stopColor="#B57616" />
        <stop offset=".3" stopColor="#F2B846" />
        <stop offset=".62" stopColor="#DE9C2C" />
        <stop offset="1" stopColor="#A56812" />
        </linearGradient>
        </defs>
        <rect x="10" y="58" width="86" height="26" rx="7" fill="#3A1334" />
        <path d="M22 60 V82 M34 60 V82 M46 60 V82 M58 60 V82 M70 60 V82 M82 60 V82" stroke="rgba(255,255,255,.14)" strokeWidth="2" />
        <rect x="14" y="82" width="78" height="118" rx="11" fill="url(#gnp)" />
        <rect x="14" y="108" width="78" height="62" fill="#FBFEFC" />
        <circle cx="37" cy="139" r="13" fill="#0E6B61" />
        <path d="M31 139 L36 144 L44 134" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="56" y="128" width="28" height="6" rx="3" fill="#6B2C5F" />
        <rect x="56" y="140" width="22" height="5" rx="2.5" fill="#C6D1D6" />
        <rect x="56" y="150" width="16" height="5" rx="2.5" fill="#C6D1D6" />
        <rect x="105" y="98" width="56" height="20" rx="6" fill="url(#gnt)" />
        <path d="M109 118 H157 C165 123 168 131 168 140 V186 C168 194 162 200 154 200 H112 C104 200 98 194 98 186 V140 C98 131 101 123 109 118Z" fill="url(#gnh)" />
        <path d="M109 136 V186" stroke="rgba(255,255,255,.45)" strokeWidth="5" strokeLinecap="round" />
        <rect x="116" y="140" width="38" height="38" rx="7" fill="#FFF8E6" />
        <path d="M135 147 L145.4 153 V165 L135 171 L124.6 165 V153Z" fill="#DE9C2C" />
        <path d="M135 153 L140.2 156 V162 L135 165 L129.8 162 V156Z" fill="#FFF8E6" />
        <path d="M176 90 H220 L226 192 C226 197 223 200 218 200 H178 C173 200 170 197 170 192Z" fill="url(#gnt)" />
        <rect x="176" y="90" width="44" height="11" fill="#074039" />
        <circle cx="198" cy="150" r="19" fill="#FBF3DF" />
        <ellipse cx="191" cy="145" rx="5" ry="3" fill="#C49A5A" transform="rotate(-30 191 145)" />
        <ellipse cx="204" cy="143" rx="5" ry="3" fill="#A87C3E" transform="rotate(25 204 143)" />
        <ellipse cx="197" cy="153" rx="5" ry="3" fill="#C49A5A" transform="rotate(8 197 153)" />
        <ellipse cx="207" cy="156" rx="5" ry="3" fill="#A87C3E" transform="rotate(-40 207 156)" />
        <ellipse cx="188" cy="157" rx="5" ry="3" fill="#A87C3E" transform="rotate(50 188 157)" />
        <rect x="186" y="112" width="24" height="5" rx="2.5" fill="rgba(255,255,255,.8)" />
        </svg>
      );
    default:
      return null;
  }
}
