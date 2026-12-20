import React from 'react';

export function DocuHubLogoIcon({ className = 'w-12 h-12' }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="dh-bg" x1="10" y1="6" x2="54" y2="58" gradientUnits="userSpaceOnUse">
          <stop stopColor="#38BDF8" />
          <stop offset="0.55" stopColor="#2563EB" />
          <stop offset="1" stopColor="#1D4ED8" />
        </linearGradient>
        <linearGradient id="dh-fold" x1="36" y1="8" x2="52" y2="24" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FDBA74" />
          <stop offset="1" stopColor="#F97316" />
        </linearGradient>
        <filter id="dh-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="4" stdDeviation="5" floodColor="#2563EB" floodOpacity="0.55" />
        </filter>
      </defs>
      <g filter="url(#dh-glow)">
        <path
          d="M16 12C16 9.79086 17.7909 8 20 8H37L50 21V50C50 52.2091 48.2091 54 46 54H20C17.7909 54 16 52.2091 16 50V12Z"
          fill="url(#dh-bg)"
        />
        <path d="M37 8L50 21H40C38.3431 21 37 19.6569 37 18V8Z" fill="url(#dh-fold)" />
        <rect x="23" y="27" width="19" height="3.5" rx="1.75" fill="#E0F2FE" />
        <rect x="23" y="34.5" width="15" height="3.5" rx="1.75" fill="#BAE6FD" />
        <rect x="23" y="42" width="11" height="3.5" rx="1.75" fill="#FDBA74" />
      </g>
    </svg>
  );
}

export function ProjectReportIcon({ className = 'w-20 h-20' }) {
  return (
    <div className={`relative flex items-center justify-center rounded-2xl bg-gradient-to-br from-[#FFF4EB] to-[#FFE6D3] shadow-inner ${className}`}>
      <svg viewBox="0 0 80 80" fill="none" className="w-[78%] h-[78%]" aria-hidden="true">
        <defs>
          <linearGradient id="pr-orange-disc" x1="14" y1="54" x2="64" y2="68" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FF9E3D" />
            <stop offset="1" stopColor="#EA580C" />
          </linearGradient>
          <filter id="pr-doc-shadow" x="10" y="6" width="56" height="62" filterUnits="userSpaceOnUse">
            <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#EA580C" floodOpacity="0.18" />
          </filter>
        </defs>
        {/* Subtle angled orange platform under sheet */}
        <ellipse cx="38" cy="59" rx="24" ry="7" transform="rotate(-12 38 59)" fill="url(#pr-orange-disc)" opacity="0.92" />
        {/* Crisp document sheet */}
        <g filter="url(#pr-doc-shadow)">
          <path
            d="M21 15C21 12.2386 23.2386 10 26 10H45L56 21V54C56 56.7614 53.7614 59 51 59H26C23.2386 59 21 56.7614 21 54V15Z"
            fill="#FFFFFF"
          />
          <path d="M45 10L56 21H47.5C46.1193 21 45 19.8807 45 18.5V10Z" fill="#E2E8F0" />
          <rect x="28" y="25" width="19" height="4" rx="2" fill="#1E293B" />
          <rect x="28" y="33" width="21" height="4" rx="2" fill="#334155" />
          <rect x="28" y="41" width="14" height="4" rx="2" fill="#475569" />
        </g>
        {/* Orange circular upload badge */}
        <circle cx="55" cy="54" r="12" fill="#FFFFFF" />
        <circle cx="55" cy="54" r="10.2" fill="#F97316" />
        <path
          d="M55 58.5V49.5M55 49.5L51.3 53.2M55 49.5L58.7 53.2"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export function PptDocIcon({ className = 'w-20 h-20' }) {
  return (
    <div className={`relative flex items-center justify-center rounded-2xl bg-gradient-to-br from-[#FFF1EE] to-[#FFE1D9] shadow-inner ${className}`}>
      <svg viewBox="0 0 80 80" fill="none" className="w-[78%] h-[78%]" aria-hidden="true">
        <defs>
          <linearGradient id="ppt-card" x1="16" y1="12" x2="62" y2="68" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FF5A36" />
            <stop offset="1" stopColor="#D62828" />
          </linearGradient>
          <linearGradient id="ppt-fold" x1="46" y1="12" x2="62" y2="28" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FBBF24" />
            <stop offset="1" stopColor="#F97316" />
          </linearGradient>
          <filter id="ppt-shadow" x="12" y="10" width="56" height="64" filterUnits="userSpaceOnUse">
            <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#DC2626" floodOpacity="0.24" />
          </filter>
        </defs>
        <g filter="url(#ppt-shadow)">
          <path
            d="M17 19C17 15.6863 19.6863 13 23 13H47L61 27V59C61 62.3137 58.3137 65 55 65H23C19.6863 65 17 62.3137 17 59V19Z"
            fill="url(#ppt-card)"
          />
          <path d="M47 13L61 27H50C48.3431 27 47 25.6569 47 24V13Z" fill="url(#ppt-fold)" />
          {/* Crisp P glyph */}
          <path
            d="M25 50V30H32.5C36.6421 30 39.5 32.6863 39.5 36.5C39.5 40.3137 36.6421 43 32.5 43H29.2V50H25ZM29.2 39.5H32.2C34.2 39.5 35.4 38.3 35.4 36.5C35.4 34.7 34.2 33.5 32.2 33.5H29.2V39.5Z"
            fill="#FFFFFF"
          />
          {/* Pie chart circle */}
          <circle cx="48.5" cy="43.5" r="7.5" fill="rgba(255,255,255,0.28)" />
          <path d="M48.5 43.5V36C52.6421 36 56 39.3579 56 43.5H48.5Z" fill="#FFFFFF" />
          <path d="M47.2 44.8H54.5C53.8 48.2 50.8 50.8 47.2 50.8C43.1 50.8 39.8 47.5 39.8 43.4C39.8 39.8 42.4 36.8 45.9 36.1V43.5C45.9 44.2 46.5 44.8 47.2 44.8Z" fill="#FFFFFF" opacity="0.92" />
        </g>
      </svg>
    </div>
  );
}

export function EmptyFolderArt({ className = 'w-20 h-16' }) {
  return (
    <svg viewBox="0 0 96 76" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="ef-back" x1="16" y1="16" x2="72" y2="62" gradientUnits="userSpaceOnUse">
          <stop stopColor="#94A3B8" />
          <stop offset="1" stopColor="#64748B" />
        </linearGradient>
        <linearGradient id="ef-front" x1="18" y1="28" x2="78" y2="66" gradientUnits="userSpaceOnUse">
          <stop stopColor="#E2E8F0" />
          <stop offset="1" stopColor="#CBD5E1" />
        </linearGradient>
      </defs>
      {/* Sparkle dashes */}
      <path d="M68 18L72 12M75 23L82 20M76 30L81 31" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
      <path
        d="M18 22C18 19.2386 20.2386 17 23 17H37L43 23H67C69.7614 23 72 25.2386 72 28V57C72 59.7614 69.7614 62 67 62H23C20.2386 62 18 59.7614 18 57V22Z"
        fill="url(#ef-back)"
      />
      <path
        d="M16 33C16 30.2386 18.2386 28 21 28H73C75.7614 28 78 30.2386 78 33L73.5 58C73.06 60.35 71.01 62 68.62 62H21C18.2386 62 16 59.7614 16 57V33Z"
        fill="url(#ef-front)"
      />
    </svg>
  );
}

export function HeroGraduationArt({ className = 'w-full h-full' }) {
  return (
    <svg viewBox="0 0 360 210" fill="none" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="hg-ambient" cx="50%" cy="62%" r="48%">
          <stop offset="0%" stopColor="#FB923C" stopOpacity="0.65" />
          <stop offset="55%" stopColor="#EA580C" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#09090D" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hg-book-cover" x1="120" y1="138" x2="255" y2="178" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FDBA74" />
          <stop offset="0.55" stopColor="#F97316" />
          <stop offset="1" stopColor="#C2410C" />
        </linearGradient>
        <linearGradient id="hg-cap-top" x1="135" y1="38" x2="245" y2="95" gradientUnits="userSpaceOnUse">
          <stop stopColor="#3F3F46" />
          <stop offset="0.55" stopColor="#18181B" />
          <stop offset="1" stopColor="#09090B" />
        </linearGradient>
        <linearGradient id="hg-cap-base" x1="150" y1="88" x2="225" y2="128" gradientUnits="userSpaceOnUse">
          <stop stopColor="#27272A" />
          <stop offset="1" stopColor="#09090B" />
        </linearGradient>
        <linearGradient id="hg-tassel" x1="230" y1="78" x2="236" y2="148" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FDE047" />
          <stop offset="1" stopColor="#EA580C" />
        </linearGradient>
        <filter id="hg-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Ambient orange stage glow */}
      <ellipse cx="195" cy="145" rx="145" ry="62" fill="url(#hg-ambient)" />

      {/* Glowing orbital light ring */}
      <ellipse
        cx="192"
        cy="128"
        rx="105"
        ry="31"
        transform="rotate(-7 192 128)"
        stroke="#FB923C"
        strokeWidth="2.2"
        strokeOpacity="0.85"
        filter="url(#hg-glow)"
      />
      <ellipse
        cx="192"
        cy="128"
        rx="105"
        ry="31"
        transform="rotate(-7 192 128)"
        stroke="#FED7AA"
        strokeWidth="0.9"
        strokeOpacity="0.9"
      />

      {/* Academic book beneath cap */}
      <g>
        {/* Bottom orange hardcover */}
        <path
          d="M124 148L206 172C210 173 215 172 219 169L252 141C254 139 253 136 250 135L170 116L124 140V148Z"
          fill="url(#hg-book-cover)"
        />
        {/* Pages block */}
        <path
          d="M127 136L208 159L248 130L170 110L127 136Z"
          fill="#FFF7ED"
        />
        <path
          d="M127 136V145L208 168V159L127 136Z"
          fill="#E2E8F0"
        />
        <path
          d="M208 159V168L248 139V130L208 159Z"
          fill="#CBD5E1"
        />
        {/* Book top surface */}
        <path
          d="M125 133L208 156L250 127L168 106L125 133Z"
          fill="url(#hg-book-cover)"
          stroke="#FED7AA"
          strokeOpacity="0.45"
          strokeWidth="1"
        />
      </g>

      {/* Graduation cap base */}
      <path
        d="M153 84V112C153 121 170 129 191 129C212 129 229 121 229 112V84H153Z"
        fill="url(#hg-cap-base)"
        stroke="#52525B"
        strokeWidth="0.9"
      />
      {/* Mortarboard top diamond */}
      <path
        d="M120 71L191 40L262 71L191 102L120 71Z"
        fill="url(#hg-cap-top)"
        stroke="#71717A"
        strokeWidth="1.2"
      />
      <path
        d="M123 71L191 99L259 71"
        stroke="#FB923C"
        strokeOpacity="0.45"
        strokeWidth="1.2"
      />
      {/* Cap button & golden tassel */}
      <ellipse cx="191" cy="70" rx="5.5" ry="3.2" fill="#FBBF24" />
      <path
        d="M191 70C208 73 226 80 232 95V120"
        stroke="#FACC15"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M227 120H237L239 148C239 150 236 151 232 151C228 151 225 150 225 148L227 120Z"
        fill="url(#hg-tassel)"
      />

      {/* Floating crisp document sheet on right */}
      <g transform="translate(274 52) rotate(11)">
        <rect x="0" y="0" width="52" height="66" rx="7" fill="#FFFFFF" />
        <path d="M36 0L52 16H40C37.79 16 36 14.21 36 12V0Z" fill="#CBD5E1" />
        <rect x="10" y="22" width="26" height="4.5" rx="2.25" fill="#475569" />
        <rect x="10" y="32" width="32" height="4.5" rx="2.25" fill="#64748B" />
        <rect x="10" y="42" width="22" height="4.5" rx="2.25" fill="#94A3B8" />
        <rect x="10" y="52" width="16" height="4" rx="2" fill="#F97316" />
      </g>

      {/* Sparkles */}
      <path d="M135 52L137 46L139 52L145 54L139 56L137 62L135 56L129 54Z" fill="#FDE047" />
      <path d="M268 38L270 33L272 38L277 40L272 42L270 47L268 42L263 40Z" fill="#FED7AA" />
      <circle cx="116" cy="112" r="2.2" fill="#FDBA74" />
      <circle cx="332" cy="128" r="2" fill="#FDE047" />
    </svg>
  );
}
