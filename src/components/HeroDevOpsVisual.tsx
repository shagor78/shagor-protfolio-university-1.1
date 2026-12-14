import React, { useId } from 'react';
import { HeroStackTile } from '../data/resumeData';
import { HeroOrbitSlot, selectHeroOrbitTiles } from '../utils/portfolioLogic';
import { StackLogoIcon } from './TechIcons';

interface HeroDevOpsVisualProps {
  heroStackTiles: HeroStackTile[];
  onSelectStackSkill: (skillCategoryTitle: string) => void;
  decorative?: boolean;
}

const SLOT_POSITION_CLASSES: Record<HeroOrbitSlot, string> = {
  'top-left': 'left-[13%] top-[3%] sm:left-[14%] sm:top-[2%] hero-orbit-float-a',
  'mid-left': 'left-[1%] top-[34%] sm:left-[2%] sm:top-[35%] hero-orbit-float-b',
  'top-right': 'right-[4%] top-[6%] sm:right-[5%] sm:top-[5%] hero-orbit-float-c',
  'mid-right': 'right-[0%] top-[37%] sm:right-[1%] sm:top-[38%] hero-orbit-float-d',
};

export function HeroDevOpsVisual({
  heroStackTiles,
  onSelectStackSkill,
  decorative = false,
}: HeroDevOpsVisualProps) {
  const rawUid = useId();
  const uid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');
  const orbitCards = selectHeroOrbitTiles(heroStackTiles);

  const ids = {
    cloudBodyGrad: `${uid}-cloudBodyGrad`,
    cloudRimGrad: `${uid}-cloudRimGrad`,
    cloudInnerHighlight: `${uid}-cloudInnerHighlight`,
    infinityGrad: `${uid}-infinityGrad`,
    beamGrad: `${uid}-beamGrad`,
    rackBodyFront: `${uid}-rackBodyFront`,
    rackBodySide: `${uid}-rackBodySide`,
    rackTopFace: `${uid}-rackTopFace`,
    laptopScreenGrad: `${uid}-laptopScreenGrad`,
    laptopBezelGrad: `${uid}-laptopBezelGrad`,
    laptopBaseGrad: `${uid}-laptopBaseGrad`,
    orbitRingGrad: `${uid}-orbitRingGrad`,
    diagOrbitGrad: `${uid}-diagOrbitGrad`,
    softNeonGlow: `${uid}-softNeonGlow`,
    cloudShadow: `${uid}-cloudShadow`,
  };

  return (
    <div
      data-testid={decorative ? 'hero-devops-mobile-backdrop' : 'hero-devops-showcase'}
      aria-hidden={decorative || undefined}
      className="relative mx-auto w-full max-w-[560px] aspect-[560/430] select-none lg:max-w-[600px]"
    >
      {/* Ambient Radial Halo behind the Cloud & Server Cluster */}
      <div
        className="pointer-events-none absolute inset-[6%_10%_12%_10%] rounded-full bg-gradient-to-tr from-cyan-400/35 via-indigo-500/35 to-fuchsia-500/40 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute left-[28%] top-[12%] h-[46%] w-[46%] rounded-full bg-sky-400/25 blur-2xl"
        aria-hidden="true"
      />

      {/* Main 3D-Styled DevOps Cloud, Data Streams, Server Racks & Laptop SVG */}
      <svg
        viewBox="0 0 600 460"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 h-full w-full overflow-visible drop-shadow-[0_18px_42px_rgba(24,42,120,0.32)]"
        aria-hidden="true"
      >
        <defs>
          {/* Cloud Volumetric Gradients */}
          <radialGradient id={ids.cloudBodyGrad} cx="44%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#67E8F9" />
            <stop offset="28%" stopColor="#3B82F6" />
            <stop offset="68%" stopColor="#2E279D" />
            <stop offset="100%" stopColor="#4C1D95" />
          </radialGradient>
          <linearGradient id={ids.cloudRimGrad} x1="170" y1="68" x2="435" y2="232" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#A5F3FC" />
            <stop offset="48%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#E879F9" />
          </linearGradient>
          <linearGradient id={ids.cloudInnerHighlight} x1="250" y1="78" x2="360" y2="205" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.6" />
            <stop offset="55%" stopColor="#38BDF8" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#818CF8" stopOpacity="0" />
          </linearGradient>

          {/* Infinity Neon Gradient */}
          <linearGradient id={ids.infinityGrad} x1="230" y1="138" x2="375" y2="188" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="50%" stopColor="#67E8F9" />
            <stop offset="100%" stopColor="#C4B5FD" />
          </linearGradient>

          {/* Data Stream Beams */}
          <linearGradient id={ids.beamGrad} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#67E8F9" stopOpacity="0.92" />
            <stop offset="70%" stopColor="#38BDF8" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#6366F1" stopOpacity="0.05" />
          </linearGradient>

          {/* Server Chassis Gradients */}
          <linearGradient id={ids.rackBodyFront} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E3A8A" />
            <stop offset="45%" stopColor="#0F2167" />
            <stop offset="100%" stopColor="#08123D" />
          </linearGradient>
          <linearGradient id={ids.rackBodySide} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#172B75" />
            <stop offset="100%" stopColor="#060E30" />
          </linearGradient>
          <linearGradient id={ids.rackTopFace} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#6366F1" stopOpacity="0.45" />
          </linearGradient>

          {/* Laptop Gradients */}
          <linearGradient id={ids.laptopScreenGrad} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1D4ED8" />
            <stop offset="52%" stopColor="#0F256E" />
            <stop offset="100%" stopColor="#07123B" />
          </linearGradient>
          <linearGradient id={ids.laptopBezelGrad} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="50%" stopColor="#93C5FD" />
            <stop offset="100%" stopColor="#A78BFA" />
          </linearGradient>
          <linearGradient id={ids.laptopBaseGrad} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="45%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#020617" />
          </linearGradient>

          {/* Orbital Platform Gradients */}
          <linearGradient id={ids.orbitRingGrad} x1="40" y1="360" x2="560" y2="360" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.1" />
            <stop offset="25%" stopColor="#22D3EE" stopOpacity="0.82" />
            <stop offset="50%" stopColor="#818CF8" stopOpacity="0.92" />
            <stop offset="75%" stopColor="#E879F9" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#A855F7" stopOpacity="0.1" />
          </linearGradient>

          <linearGradient id={ids.diagOrbitGrad} x1="75" y1="295" x2="535" y2="145" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.18" />
            <stop offset="45%" stopColor="#E0F2FE" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#F0ABFC" stopOpacity="0.22" />
          </linearGradient>

          {/* Soft Glow Filters */}
          <filter id={ids.softNeonGlow} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id={ids.cloudShadow} x="-15%" y="-15%" width="130%" height="145%">
            <feDropShadow dx="0" dy="16" stdDeviation="14" floodColor="#1E3A8A" floodOpacity="0.48" />
          </filter>
        </defs>

        {/* Sweeping Diagonal Orbital Energy Rings & Sparkles */}
        <g opacity="0.85">
          <ellipse
            cx="306"
            cy="228"
            rx="246"
            ry="74"
            transform="rotate(-11 306 228)"
            stroke={`url(#${ids.diagOrbitGrad})`}
            strokeWidth="1.6"
          />
          <ellipse
            cx="302"
            cy="232"
            rx="214"
            ry="96"
            transform="rotate(9 302 232)"
            stroke={`url(#${ids.diagOrbitGrad})`}
            strokeWidth="1.2"
            strokeDasharray="6 7"
            opacity="0.7"
          />
          <circle cx="96" cy="272" r="3" fill="#BAE6FD" filter={`url(#${ids.softNeonGlow})`} />
          <circle cx="526" cy="186" r="3" fill="#F5D0FE" filter={`url(#${ids.softNeonGlow})`} />
          <circle cx="292" cy="40" r="2.2" fill="#E0F2FE" />
          <circle cx="222" cy="54" r="1.6" fill="#BAE6FD" />
          <circle cx="404" cy="64" r="2" fill="#F0ABFC" />
          <circle cx="478" cy="252" r="2.2" fill="#93C5FD" />
          <circle cx="116" cy="176" r="1.8" fill="#A5F3FC" />
        </g>

        {/* Concentric Glowing Base Orbital Rings */}
        <g>
          <ellipse cx="300" cy="396" rx="262" ry="44" fill="#1E3A8A" fillOpacity="0.16" />
          <ellipse
            cx="300"
            cy="396"
            rx="258"
            ry="42"
            stroke={`url(#${ids.orbitRingGrad})`}
            strokeWidth="2.2"
          />
          <ellipse
            cx="300"
            cy="396"
            rx="214"
            ry="33"
            stroke={`url(#${ids.orbitRingGrad})`}
            strokeWidth="1.6"
            opacity="0.85"
          />
          <ellipse
            cx="300"
            cy="398"
            rx="164"
            ry="24"
            stroke="#67E8F9"
            strokeOpacity="0.68"
            strokeWidth="1.5"
          />
          <ellipse
            cx="300"
            cy="401"
            rx="118"
            ry="15"
            fill="#22D3EE"
            fillOpacity="0.14"
          />
        </g>

        {/* Vertical Data Streams Connecting Cloud -> Servers & Laptop */}
        <g>
          <rect x="262" y="216" width="2" height="106" fill={`url(#${ids.beamGrad})`} />
          <rect x="278" y="220" width="2.4" height="114" fill={`url(#${ids.beamGrad})`} />
          <rect x="299" y="222" width="3" height="118" fill={`url(#${ids.beamGrad})`} filter={`url(#${ids.softNeonGlow})`} />
          <rect x="320" y="220" width="2.4" height="114" fill={`url(#${ids.beamGrad})`} />
          <rect x="336" y="216" width="2" height="106" fill={`url(#${ids.beamGrad})`} />
          {/* Side telemetry lines to racks */}
          <path d="M242 214V250L196 270V295" stroke="#67E8F9" strokeOpacity="0.5" strokeWidth="1.6" />
          <path d="M358 214V250L404 270V295" stroke="#93C5FD" strokeOpacity="0.5" strokeWidth="1.6" />
          <circle cx="279" cy="252" r="2.2" fill="#E0F2FE" />
          <circle cx="300.5" cy="274" r="2.8" fill="#67E8F9" filter={`url(#${ids.softNeonGlow})`} />
          <circle cx="321" cy="246" r="2.2" fill="#A5F3FC" />
        </g>

        {/* Central Volumetric 3D Cloud + Glowing Infinity Emblem */}
        <g filter={`url(#${ids.cloudShadow})`}>
          <path
            d="M214 218H396C429 218 455 193 455 161C455 132 433 108 404 105C394 70 361 46 322 46C285 46 254 68 242 100C236 98 229 97 222 97C186 97 157 125 157 160C157 193 182 218 214 218Z"
            fill={`url(#${ids.cloudBodyGrad})`}
            stroke={`url(#${ids.cloudRimGrad})`}
            strokeWidth="2.8"
          />
          {/* Inner glossy highlight puff */}
          <path
            d="M220 206H392C419 206 441 185 441 159C441 135 422 115 397 113C388 83 359 61 324 61C291 61 264 81 253 109C246 106 237 105 227 105C196 105 171 129 171 157C171 184 193 206 220 206Z"
            fill={`url(#${ids.cloudInnerHighlight})`}
          />
          {/* Neon Infinity (∞) DevOps Loop */}
          <path
            d="M276 135C259 135 247 146 247 160C247 174 259 185 276 185C294 185 307 164 316 151C324 140 335 135 347 135C364 135 376 146 376 160C376 174 364 185 347 185C331 185 320 174 313 163"
            stroke="#38BDF8"
            strokeOpacity="0.45"
            strokeWidth="16"
            strokeLinecap="round"
            filter={`url(#${ids.softNeonGlow})`}
          />
          <path
            d="M276 135C259 135 247 146 247 160C247 174 259 185 276 185C295 185 308 164 317 150C325 139 335 135 347 135C364 135 376 146 376 160C376 174 364 185 347 185C328 185 315 164 306 150C298 139 288 135 276 135Z"
            stroke={`url(#${ids.infinityGrad})`}
            strokeWidth="8.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter={`url(#${ids.softNeonGlow})`}
          />
          <path
            d="M276 135C259 135 247 146 247 160C247 174 259 185 276 185C295 185 308 164 317 150C325 139 335 135 347 135C364 135 376 146 376 160C376 174 364 185 347 185C328 185 315 164 306 150C298 139 288 135 276 135Z"
            stroke="#FFFFFF"
            strokeOpacity="0.88"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Left Server Cluster (3 stepped perspective racks receding left) */}
        <g>
          {/* Rack L3 (smallest far left) */}
          <g>
            <polygon points="82,315 104,310 116,314 94,319" fill={`url(#${ids.rackTopFace})`} />
            <rect x="82" y="315" width="22" height="66" rx="2" fill={`url(#${ids.rackBodyFront})`} stroke="#38BDF8" strokeOpacity="0.45" />
            <polygon points="104,310 116,314 116,377 104,381" fill={`url(#${ids.rackBodySide})`} />
            <g fill="#38BDF8">
              <rect x="86" y="324" width="14" height="2.4" rx="1" />
              <rect x="86" y="331" width="14" height="2.4" rx="1" />
              <rect x="86" y="344" width="14" height="2.4" rx="1" />
              <rect x="86" y="351" width="14" height="2.4" rx="1" />
              <rect x="86" y="364" width="14" height="2.4" rx="1" />
            </g>
          </g>

          {/* Rack L2 (medium left) */}
          <g>
            <polygon points="109,288 142,282 158,287 125,293" fill={`url(#${ids.rackTopFace})`} />
            <rect x="109" y="288" width="33" height="98" rx="3" fill={`url(#${ids.rackBodyFront})`} stroke="#60A5FA" strokeOpacity="0.55" />
            <polygon points="142,282 158,287 158,381 142,386" fill={`url(#${ids.rackBodySide})`} />
            <g fill="#38BDF8">
              <rect x="115" y="299" width="21" height="3" rx="1.2" />
              <rect x="115" y="307" width="21" height="3" rx="1.2" />
              <rect x="115" y="315" width="14" height="2.5" rx="1" fill="#93C5FD" />
              <rect x="115" y="331" width="21" height="3" rx="1.2" />
              <rect x="115" y="339" width="21" height="3" rx="1.2" />
              <rect x="115" y="355" width="21" height="3" rx="1.2" />
              <rect x="115" y="363" width="21" height="3" rx="1.2" />
            </g>
          </g>

          {/* Rack L1 (tall foreground left) */}
          <g>
            <polygon points="148,256 202,248 224,255 170,263" fill={`url(#${ids.rackTopFace})`} />
            <rect x="148" y="256" width="54" height="136" rx="4" fill={`url(#${ids.rackBodyFront})`} stroke="#67E8F9" strokeOpacity="0.65" strokeWidth="1.2" />
            <polygon points="202,248 224,255 224,385 202,392" fill={`url(#${ids.rackBodySide})`} stroke="#38BDF8" strokeOpacity="0.25" />
            {/* Server Bays */}
            {[268, 310, 352].map((bayY, idx) => (
              <g key={idx}>
                <rect x="155" y={bayY} width="40" height="32" rx="2.5" fill="#071236" stroke="#3B82F6" strokeOpacity="0.45" />
                <rect x="160" y={bayY + 6} width="24" height="3.2" rx="1.5" fill="#38BDF8" />
                <rect x="160" y={bayY + 13} width="24" height="3.2" rx="1.5" fill="#60A5FA" />
                <rect x="160" y={bayY + 20} width="18" height="3.2" rx="1.5" fill="#22D3EE" />
                <circle cx="189" cy={bayY + 7.5} r="1.8" fill="#67E8F9" />
                <circle cx="189" cy={bayY + 14.5} r="1.8" fill="#38BDF8" />
                <circle cx="189" cy={bayY + 21.5} r="1.8" fill="#A5F3FC" />
              </g>
            ))}
          </g>
        </g>

        {/* Right Server Cluster (2 stepped perspective racks receding right) */}
        <g>
          {/* Rack R2 (smaller far right) */}
          <g>
            <polygon points="484,310 510,315 496,320 470,315" fill={`url(#${ids.rackTopFace})`} />
            <rect x="484" y="314" width="26" height="68" rx="2.5" fill={`url(#${ids.rackBodyFront})`} stroke="#818CF8" strokeOpacity="0.5" />
            <polygon points="470,315 484,310 484,382 470,377" fill={`url(#${ids.rackBodySide})`} />
            <g fill="#60A5FA">
              <rect x="489" y="324" width="16" height="2.6" rx="1" />
              <rect x="489" y="331" width="16" height="2.6" rx="1" />
              <rect x="489" y="345" width="16" height="2.6" rx="1" />
              <rect x="489" y="352" width="16" height="2.6" rx="1" />
              <rect x="489" y="365" width="16" height="2.6" rx="1" />
            </g>
          </g>

          {/* Rack R1 (tall foreground right) */}
          <g>
            <polygon points="396,248 456,256 434,263 374,255" fill={`url(#${ids.rackTopFace})`} />
            <rect x="396" y="256" width="60" height="136" rx="4" fill={`url(#${ids.rackBodyFront})`} stroke="#A78BFA" strokeOpacity="0.65" strokeWidth="1.2" />
            <polygon points="374,255 396,248 396,392 374,385" fill={`url(#${ids.rackBodySide})`} stroke="#60A5FA" strokeOpacity="0.25" />
            {[268, 310, 352].map((bayY, idx) => (
              <g key={idx}>
                <rect x="404" y={bayY} width="44" height="32" rx="2.5" fill="#071236" stroke="#6366F1" strokeOpacity="0.45" />
                <rect x="410" y={bayY + 6} width="26" height="3.2" rx="1.5" fill="#38BDF8" />
                <rect x="410" y={bayY + 13} width="26" height="3.2" rx="1.5" fill="#60A5FA" />
                <rect x="410" y={bayY + 20} width="20" height="3.2" rx="1.5" fill="#38BDF8" />
                <circle cx="441" cy={bayY + 7.5} r="1.8" fill="#67E8F9" />
                <circle cx="441" cy={bayY + 14.5} r="1.8" fill="#93C5FD" />
                <circle cx="441" cy={bayY + 21.5} r="1.8" fill="#E879F9" />
              </g>
            ))}
          </g>
        </g>

        {/* Front Center Open Laptop Displaying </> Code Emblem */}
        <g>
          {/* Laptop Screen Lid */}
          <polygon
            points="232,296 368,296 359,374 241,374"
            fill={`url(#${ids.laptopScreenGrad})`}
            stroke={`url(#${ids.laptopBezelGrad})`}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <polygon
            points="239,303 361,303 353,367 247,367"
            fill="#071547"
            fillOpacity="0.88"
          />
          {/* Subtle screen reflection sheen */}
          <polygon
            points="239,303 305,303 276,367 247,367"
            fill="#38BDF8"
            fillOpacity="0.1"
          />
          {/* Glowing </> Code Brackets */}
          <g filter={`url(#${ids.softNeonGlow})`} stroke="#38BDF8" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M284 323L270 335L284 347" />
            <path d="M316 323L330 335L316 347" />
            <path d="M306 318L294 352" stroke="#67E8F9" />
          </g>

          {/* Laptop Keyboard Deck & Base */}
          <polygon
            points="240,374 360,374 388,399 212,399"
            fill={`url(#${ids.laptopBaseGrad})`}
            stroke="#60A5FA"
            strokeOpacity="0.7"
            strokeWidth="1.5"
          />
          {/* Keyboard illuminated strips */}
          <line x1="252" y1="380" x2="348" y2="380" stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="1.8" strokeDasharray="7 3" />
          <line x1="246" y1="385" x2="354" y2="385" stroke="#60A5FA" strokeOpacity="0.4" strokeWidth="1.8" strokeDasharray="8 3" />
          <line x1="241" y1="390" x2="359" y2="390" stroke="#818CF8" strokeOpacity="0.35" strokeWidth="1.8" strokeDasharray="10 3" />
          {/* Trackpad */}
          <polygon points="282,392 318,392 321,397 279,397" fill="#1E3A8A" stroke="#67E8F9" strokeOpacity="0.4" strokeWidth="0.8" />
          {/* Front metallic lip */}
          <rect x="211" y="399" width="178" height="4.5" rx="2.2" fill="#1E293B" stroke="#67E8F9" strokeOpacity="0.55" strokeWidth="0.8" />
        </g>
      </svg>

      {/* Four Frosted-Glass Orbital Tech Tiles around the Cloud */}
      {orbitCards.map((card) =>
        decorative ? (
          <div
            key={card.iconKey}
            className={`hero-orbit-tile glass-stack-tile absolute z-20 flex h-14 w-14 items-center justify-center rounded-2xl p-2 sm:h-[78px] sm:w-[78px] ${SLOT_POSITION_CLASSES[card.slot]}`}
          >
            <div className="flex scale-[0.82] items-center justify-center sm:scale-105">
              <StackLogoIcon iconKey={card.iconKey} />
            </div>
          </div>
        ) : (
          <button
            key={card.iconKey}
            type="button"
            onClick={() => onSelectStackSkill(card.targetSkillCategory)}
            aria-label={`Explore ${card.label} skills`}
            title={`Explore ${card.label} skills`}
            className={`hero-orbit-tile glass-stack-tile group absolute z-20 flex h-14 w-14 items-center justify-center rounded-2xl p-2 transition-all duration-200 hover:-translate-y-1 hover:scale-105 hover:border-sky-300/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 cursor-pointer sm:h-[78px] sm:w-[78px] lg:h-[84px] lg:w-[84px] ${SLOT_POSITION_CLASSES[card.slot]}`}
          >
            <div className="flex scale-[0.82] items-center justify-center sm:scale-105">
              <StackLogoIcon iconKey={card.iconKey} />
            </div>
          </button>
        ),
      )}
    </div>
  );
}
