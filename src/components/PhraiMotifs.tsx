import { useState } from 'react';

const BASE_URL = import.meta.env.BASE_URL || './';
export const PHRAI_LOGO_SRC = `${BASE_URL}assets/aistudio/image_6d47427b_1d41b1ad.jpg`;
export const PHRAI_ANIME_SRC = `${BASE_URL}src/assets/images/phrai_krasip_anime_1796483985037.jpg`;

export function PhraiLogoMark({ size = 40 }: { size?: number }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span
        style={{ width: size, height: size }}
        className="inline-flex shrink-0 items-center justify-center rounded-xl border border-[#E5C170]/65 bg-[#1B1338] text-[#F5DC9B] shadow-[0_0_18px_rgba(229,193,112,0.22)]"
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M20.5 6.5A10 10 0 1 0 25.5 21a8 8 0 0 1-5-14.5Z" />
          <path d="M16 12c1.8 2.2 1.8 4.4 0 6.5-1.8-2.1-1.8-4.3 0-6.5Z" />
        </svg>
      </span>
    );
  }

  return (
    <span
      style={{ width: size, height: size }}
      className="relative inline-flex shrink-0 overflow-hidden rounded-xl border border-[#E5C170]/70 bg-[#1B123B] shadow-[0_0_20px_rgba(229,193,112,0.25),0_0_28px_rgba(103,232,249,0.14)]"
    >
      <img
        src={PHRAI_LOGO_SRC}
        alt="โลโก้พรายกระซิบ"
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full scale-[1.56] object-cover"
      />
    </span>
  );
}

/**
 * Shimmering metallic gold Thai kanok & lucky coin corner ornament.
 */
export function CornerFiligree({ position }: { position: 'tl' | 'tr' | 'bl' | 'br' }) {
  const rotateMap = {
    tl: '',
    tr: 'scale-x-[-1]',
    bl: 'scale-y-[-1]',
    br: 'scale-x-[-1] scale-y-[-1]',
  };
  const posMap = {
    tl: 'top-2.5 left-2.5',
    tr: 'top-2.5 right-2.5',
    bl: 'bottom-2.5 left-2.5',
    br: 'bottom-2.5 right-2.5',
  };

  return (
    <svg
      viewBox="0 0 56 56"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none absolute h-10 w-10 text-[#E8C472]/75 ${posMap[position]} ${rotateMap[position]}`}
    >
      <path d="M3 36V9a6 6 0 0 1 6-6h27" stroke="currentColor" strokeWidth="1.4" />
      <path d="M7.5 27V11.5a4 4 0 0 1 4-4H27" stroke="currentColor" strokeWidth="0.85" strokeOpacity="0.6" />
      <circle cx="12.5" cy="12.5" r="5" fill="#F5DC9B" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.15" />
      <rect x="10.7" y="10.7" width="3.6" height="3.6" stroke="currentColor" strokeWidth="1" />
      <path d="M21 12c4 0 7-2 9.5-5" stroke="currentColor" strokeWidth="1.05" strokeLinecap="round" />
      <path d="M12 21c0 4-2 7-5 9.5" stroke="currentColor" strokeWidth="1.05" strokeLinecap="round" />
      <path
        d="M27.5 14l1.4-3 1.4 3 3 1.4-3 1.4-1.4 3-1.4-3-3-1.4 3-1.4Z"
        fill="#FCEAB7"
        fillOpacity="0.85"
      />
    </svg>
  );
}

/**
 * Slim metallic gold shimmer hairline divider with central auspicious coin & Thai kanok flourishes.
 */
export function WealthDivider() {
  return (
    <div className="my-3.5 flex items-center justify-center gap-3" aria-hidden="true">
      <span className="h-px w-16 bg-gradient-to-r from-transparent via-[#DFB45F]/65 to-[#FCEAB7]" />
      <svg viewBox="0 0 64 24" fill="none" className="h-5 w-14 text-[#E8C472]">
        <path
          d="M2 12c5-5 11-5 15 0-4 5-10 5-15 0Z"
          fill="#F5DC9B"
          fillOpacity="0.24"
          stroke="currentColor"
          strokeWidth="1"
        />
        <path
          d="M62 12c-5-5-11-5-15 0 4 5 10 5 15 0Z"
          fill="#F5DC9B"
          fillOpacity="0.24"
          stroke="currentColor"
          strokeWidth="1"
        />
        <circle cx="32" cy="12" r="8.5" fill="#E8C472" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.25" />
        <circle cx="32" cy="12" r="6.2" stroke="currentColor" strokeWidth="0.7" strokeDasharray="2 2" />
        <rect x="29.3" y="9.3" width="5.4" height="5.4" fill="#171033" stroke="currentColor" strokeWidth="1.1" />
      </svg>
      <span className="h-px w-16 bg-gradient-to-l from-transparent via-[#DFB45F]/65 to-[#FCEAB7]" />
    </div>
  );
}

/**
 * Midnight Royal Indigo, Ethereal Spirit Cyan & Shimmering 24K Gold Fortune Page Backdrop.
 * Harmonizes directly with the Phrai Krasip emblem: velvet indigo ground, soft cyan spirit halo,
 * gilded gold-leaf sheen waves, interlocking fortune coins, gold ingots, and Thai Lai Kanok filigree.
 */
export function PhraiPageBackdrop() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-gradient-to-b from-[#0B081B] via-[#130D2B] to-[#1B1239]"
      aria-hidden="true"
    >
      {/* Luminous spirit-cyan & shimmering gold dual crown aura */}
      <div
        className="absolute -top-32 left-1/2 h-[540px] w-[960px] -translate-x-1/2 rounded-full"
        style={{
          background:
            'radial-gradient(ellipse at 50% 34%, rgba(103, 232, 249, 0.14) 0%, rgba(232, 196, 114, 0.16) 36%, rgba(88, 56, 168, 0.12) 62%, transparent 78%)',
        }}
      />

      {/* Subtle diagonal shimmering gold sheen ("เหลือบทอง") across the velvet indigo canvas */}
      <div
        className="absolute inset-0 opacity-70"
        style={{
          background:
            'linear-gradient(125deg, rgba(247, 224, 158, 0.08) 0%, transparent 28%, rgba(232, 196, 114, 0.07) 52%, transparent 74%, rgba(247, 224, 158, 0.09) 100%)',
        }}
      />

      {/* Interlocking Golden Fortune Coin & Gold Ingot Wealth Lattice */}
      <svg className="absolute inset-0 h-full w-full opacity-[0.13]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="midnightGoldLeaf" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FCEBB8" />
            <stop offset="50%" stopColor="#DFB45F" />
            <stop offset="100%" stopColor="#9C6E21" />
          </linearGradient>
          <pattern id="midnight-fortune-coins" width="144" height="144" patternUnits="userSpaceOnUse">
            <circle cx="0" cy="0" r="36" fill="none" stroke="url(#midnightGoldLeaf)" strokeWidth="1" />
            <circle cx="144" cy="0" r="36" fill="none" stroke="url(#midnightGoldLeaf)" strokeWidth="1" />
            <circle cx="0" cy="144" r="36" fill="none" stroke="url(#midnightGoldLeaf)" strokeWidth="1" />
            <circle cx="144" cy="144" r="36" fill="none" stroke="url(#midnightGoldLeaf)" strokeWidth="1" />

            {/* Auspicious ancient gold coin */}
            <circle
              cx="72"
              cy="72"
              r="30"
              fill="#E8C472"
              fillOpacity="0.09"
              stroke="url(#midnightGoldLeaf)"
              strokeWidth="1.2"
            />
            <circle
              cx="72"
              cy="72"
              r="24"
              fill="none"
              stroke="url(#midnightGoldLeaf)"
              strokeWidth="0.7"
              strokeDasharray="3.5 3"
            />
            <rect x="64" y="64" width="16" height="16" fill="none" stroke="url(#midnightGoldLeaf)" strokeWidth="1.15" />

            {/* 4 Gold floral petals */}
            <path d="M72 35l4 7-4 4-4-4 4-7Z" fill="#F5DC9B" fillOpacity="0.45" />
            <path d="M72 109l4-7-4-4-4 4 4 7Z" fill="#F5DC9B" fillOpacity="0.45" />
            <path d="M35 72l7-4 4 4-4 4-7-4Z" fill="#F5DC9B" fillOpacity="0.45" />
            <path d="M109 72l-7-4-4 4 4 4 7-4Z" fill="#F5DC9B" fillOpacity="0.45" />

            {/* Mini gold ingot */}
            <path
              d="M61 13c3.5 5 18.5 5 22 0l-3 9c-4 2.5-12 2.5-16 0l-3-9Z"
              fill="#F5DC9B"
              fillOpacity="0.2"
              stroke="url(#midnightGoldLeaf)"
              strokeWidth="0.85"
            />
            <ellipse cx="72" cy="12.5" rx="5.5" ry="2.5" fill="#FCEBB8" fillOpacity="0.3" stroke="url(#midnightGoldLeaf)" strokeWidth="0.75" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#midnight-fortune-coins)" />
      </svg>

      {/* Top-Right Shimmering Gold Mandala, Kanok Flames & Gold Ingot */}
      <svg
        viewBox="0 0 540 540"
        fill="none"
        className="absolute -top-24 -right-28 h-[450px] w-[450px] opacity-[0.34] sm:h-[540px] sm:w-[540px]"
      >
        <defs>
          <linearGradient id="trMidnightGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFF0C4" />
            <stop offset="48%" stopColor="#E4BA60" />
            <stop offset="100%" stopColor="#9A6C1D" />
          </linearGradient>
        </defs>
        <circle cx="290" cy="250" r="210" stroke="url(#trMidnightGold)" strokeWidth="1.6" strokeDasharray="8 6" />
        <circle cx="290" cy="250" r="172" stroke="url(#trMidnightGold)" strokeWidth="2" />
        <circle cx="290" cy="250" r="142" fill="#E8C472" fillOpacity="0.09" stroke="url(#trMidnightGold)" strokeWidth="1.1" />
        <rect x="252" y="212" width="76" height="76" stroke="url(#trMidnightGold)" strokeWidth="2" />
        <path
          d="M290 66c22 44 22 92 0 136-22-44-22-92 0-136ZM290 298c22 44 22 92 0 136-22-44-22-92 0-136ZM106 250c44-22 92-22 136 0-44 22-92 22-136 0ZM338 250c44-22 92-22 136 0-44 22-92 22-136 0Z"
          fill="#F5DC9B"
          fillOpacity="0.14"
          stroke="url(#trMidnightGold)"
          strokeWidth="1.3"
        />
        <path
          d="M174 374c14 18 68 18 82 0l-10 30c-16 10-46 10-62 0l-10-30Z"
          fill="#E8C472"
          fillOpacity="0.24"
          stroke="url(#trMidnightGold)"
          strokeWidth="1.6"
        />
        <ellipse cx="215" cy="372" rx="22" ry="11" fill="#FFF0C4" fillOpacity="0.34" stroke="url(#trMidnightGold)" strokeWidth="1.4" />
        <path d="M114 146l6-16 6 16 16 6-16 6-6 16-6-16-16-6 16-6Z" fill="url(#trMidnightGold)" />
        <path d="M162 292l4-11 4 11 11 4-11 4-4 11-4-11-11-4 11-4Z" fill="#67E8F9" fillOpacity="0.6" />
      </svg>

      {/* Bottom-Left Gilded Spirit Mist, Gold Ingots & Ancient Fortune Coin */}
      <svg
        viewBox="0 0 560 520"
        fill="none"
        className="absolute -bottom-24 -left-24 h-[420px] w-[460px] opacity-[0.34] sm:h-[490px] sm:w-[540px]"
      >
        <defs>
          <linearGradient id="blMidnightGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFF0C4" />
            <stop offset="52%" stopColor="#DFB45F" />
            <stop offset="100%" stopColor="#9A6C1D" />
          </linearGradient>
        </defs>
        <circle cx="210" cy="310" r="144" fill="#E8C472" fillOpacity="0.09" stroke="url(#blMidnightGold)" strokeWidth="2" />
        <circle cx="210" cy="310" r="118" stroke="url(#blMidnightGold)" strokeWidth="1.1" strokeDasharray="6 6" />
        <rect x="174" y="274" width="72" height="72" stroke="url(#blMidnightGold)" strokeWidth="1.9" />
        <path
          d="M278 368c18 22 92 22 110 0l-14 40c-22 14-60 14-82 0l-14-40Z"
          fill="#E8C472"
          fillOpacity="0.24"
          stroke="url(#blMidnightGold)"
          strokeWidth="1.8"
        />
        <ellipse cx="333" cy="365" rx="28" ry="13" fill="#FFF0C4" fillOpacity="0.36" stroke="url(#blMidnightGold)" strokeWidth="1.5" />
        {/* Ethereal spirit cyan + gold kanok flowing mist */}
        <path
          d="M40 390c76-48 152 34 228-14s138 28 208-22"
          stroke="#67E8F9"
          strokeOpacity="0.38"
          strokeWidth="1.8"
        />
        <path
          d="M64 426c72-42 146 30 220-12s132 24 196-18"
          stroke="url(#blMidnightGold)"
          strokeWidth="2.1"
        />
        <path d="M356 270l5-14 5 14 14 5-14 5-5 14-5-14-14-5 14-5Z" fill="url(#blMidnightGold)" />
      </svg>

      {/* Bottom-Right Subtle Golden Coin Cluster */}
      <svg
        viewBox="0 0 360 360"
        fill="none"
        className="absolute -right-16 -bottom-16 hidden h-[300px] w-[300px] opacity-[0.28] lg:block"
      >
        <defs>
          <linearGradient id="brMidnightGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFF0C4" />
            <stop offset="100%" stopColor="#B6842A" />
          </linearGradient>
        </defs>
        <circle cx="220" cy="220" r="96" fill="#E8C472" fillOpacity="0.1" stroke="url(#brMidnightGold)" strokeWidth="1.8" />
        <rect x="195" y="195" width="50" height="50" stroke="url(#brMidnightGold)" strokeWidth="1.6" />
        <circle cx="118" cy="252" r="46" fill="#E8C472" fillOpacity="0.1" stroke="url(#brMidnightGold)" strokeWidth="1.5" />
        <rect x="106" y="240" width="24" height="24" stroke="url(#brMidnightGold)" strokeWidth="1.3" />
        <path d="M138 148l5-12 5 12 12 5-12 5-5 12-5-12-12-5 12-5Z" fill="url(#brMidnightGold)" />
      </svg>
    </div>
  );
}
