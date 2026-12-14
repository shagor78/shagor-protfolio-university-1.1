import React, { useId } from 'react';
import { HeroStackTile } from '../data/resumeData';

export function ShagorLogoMark({ className = 'w-8 h-8' }: { className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const gradId = `${uid}-shagorMarkGrad`;

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--logo-stop-1, #38BDF8)" />
          <stop offset="50%" stopColor="var(--logo-stop-2, #6366F1)" />
          <stop offset="100%" stopColor="var(--logo-stop-3, #D946EF)" />
        </linearGradient>
      </defs>
      <path
        d="M27.5 8.5H15.5C11.3579 8.5 8 11.8579 8 16C8 20.1421 11.3579 23.5 15.5 23.5H24.5C26.433 23.5 28 25.067 28 27C28 28.933 26.433 30.5 24.5 30.5H10.5"
        stroke={`url(#${gradId})`}
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.5 15.5H24.5"
        stroke="var(--logo-accent, #7DD3FC)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />
    </svg>
  );
}

export function StackLogoIcon({ iconKey }: { iconKey: HeroStackTile['iconKey'] }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const grafanaGradId = `${uid}-grafanaGrad`;
  switch (iconKey) {
    case 'aws':
      return (
        <svg viewBox="0 0 64 42" className="w-14 h-9" aria-hidden="true">
          <text
            x="32"
            y="22"
            textAnchor="middle"
            fill="currentColor"
            fontSize="21"
            fontWeight="700"
            fontFamily="Plus Jakarta Sans, sans-serif"
            letterSpacing="-0.5"
          >
            aws
          </text>
          <path
            d="M11 28.5C22 36 41 36.5 52 29"
            stroke="#FF9900"
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M47.5 26.5L53 28.8L49.8 33.6"
            stroke="#FF9900"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>
      );

    case 'docker':
      return (
        <svg viewBox="0 0 64 44" className="w-11 h-8" aria-hidden="true">
          <g fill="#2496ED">
            <rect x="16" y="13" width="6" height="5" rx="1" />
            <rect x="23" y="13" width="6" height="5" rx="1" />
            <rect x="30" y="13" width="6" height="5" rx="1" />
            <rect x="23" y="7" width="6" height="5" rx="1" />
            <rect x="30" y="7" width="6" height="5" rx="1" />
            <rect x="9" y="19" width="6" height="5" rx="1" />
            <rect x="16" y="19" width="6" height="5" rx="1" />
            <rect x="23" y="19" width="6" height="5" rx="1" />
            <rect x="30" y="19" width="6" height="5" rx="1" />
            <rect x="37" y="19" width="6" height="5" rx="1" />
            <path d="M56.5 23.2C54.8 22 51.3 21.8 49 22.4C48.5 19.6 46.4 17.5 44.5 16.2L43.6 15.6L43 16.5C41.8 18.4 41.5 21.3 42.3 23.5C41.2 24.1 39.2 24.8 36.5 24.8H6.5L6.2 26C5.6 29.8 7.5 36.8 15.2 40C20.2 42.1 28.4 42.6 36.3 39.2C44.5 35.6 50.8 29.5 53.7 25.3C55.4 25.4 57.3 24.9 58.3 23.8L56.5 23.2Z" />
          </g>
          <circle cx="17" cy="31" r="1.5" fill="#0B1B4A" />
        </svg>
      );

    case 'kubernetes':
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <polygon
            points="24,4 40,12 44,29 33,43 15,43 4,29 8,12"
            fill="#326CE5"
            stroke="#93C5FD"
            strokeWidth="1.4"
          />
          <circle cx="24" cy="24" r="7.5" fill="none" stroke="#FFFFFF" strokeWidth="2.4" />
          <circle cx="24" cy="24" r="2.6" fill="#FFFFFF" />
          <path
            d="M24 10V16.5M24 31.5V38M11.5 18L17.2 21.3M30.8 26.7L36.5 30M36.5 18L30.8 21.3M17.2 26.7L11.5 30M15.5 34.5L19.5 29.5"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'linux':
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <ellipse cx="24" cy="27" rx="11" ry="14" fill="#111827" stroke="#94A3B8" strokeWidth="1" />
          <ellipse cx="24" cy="29" rx="7" ry="10" fill="#F8FAFC" />
          <circle cx="24" cy="14" r="7" fill="#111827" />
          <circle cx="21.5" cy="13" r="1.6" fill="#FFFFFF" />
          <circle cx="26.5" cy="13" r="1.6" fill="#FFFFFF" />
          <circle cx="21.7" cy="13" r="0.8" fill="#0F172A" />
          <circle cx="26.3" cy="13" r="0.8" fill="#0F172A" />
          <path d="M21 16.5L24 19.5L27 16.5Z" fill="#F59E0B" />
          <ellipse cx="18" cy="41" rx="4.5" ry="2.2" fill="#F59E0B" />
          <ellipse cx="30" cy="41" rx="4.5" ry="2.2" fill="#F59E0B" />
        </svg>
      );

    case 'bash':
      return (
        <svg viewBox="0 0 48 42" className="w-11 h-9" aria-hidden="true">
          <path
            d="M11 11L22 21L11 31"
            stroke="currentColor"
            strokeWidth="4.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <path
            d="M24 31H37"
            stroke="currentColor"
            strokeWidth="4.4"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'github':
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            fill="currentColor"
            d="M24 6C14.05 6 6 14.06 6 24.02C6 31.98 11.16 38.73 18.31 41.12C19.21 41.28 19.54 40.73 19.54 40.25C19.54 39.82 19.52 38.68 19.52 37.18C14.51 38.27 13.45 34.77 13.45 34.77C12.63 32.69 11.45 32.14 11.45 32.14C9.82 31.02 11.57 31.05 11.57 31.05C13.38 31.17 14.33 32.9 14.33 32.9C15.93 35.65 18.54 34.86 19.57 34.4C19.73 33.24 20.2 32.45 20.71 32C16.71 31.55 12.5 30 12.5 23.09C12.5 21.12 13.2 19.51 14.36 18.25C14.17 17.79 13.55 15.95 14.53 13.46C14.53 13.46 16.04 12.97 19.49 15.3C20.93 14.9 22.47 14.7 24 14.69C25.53 14.7 27.07 14.9 28.51 15.3C31.95 12.97 33.46 13.46 33.46 13.46C34.45 15.95 33.83 17.79 33.64 18.25C34.8 19.51 35.5 21.12 35.5 23.09C35.5 30.02 31.28 31.54 27.27 31.99C27.91 32.54 28.48 33.63 28.48 35.3C28.48 37.69 28.46 39.62 28.46 40.25C28.46 40.74 28.78 41.3 29.7 41.12C36.84 38.73 42 31.98 42 24.02C42 14.06 33.94 6 24 6Z"
          />
        </svg>
      );

    case 'grafana':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9" aria-hidden="true">
          <defs>
            <linearGradient id={grafanaGradId} x1="10" y1="8" x2="38" y2="40" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#EA580C" />
            </linearGradient>
          </defs>
          <path
            d="M36.5 21.5C36.5 14.6 30.9 9 24 9C17.1 9 11.5 14.6 11.5 21.5C11.5 28.4 17.1 34 24 34C27.2 34 30.1 32.8 32.3 30.8"
            stroke={`url(#${grafanaGradId})`}
            strokeWidth="4.2"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="24" cy="21.5" r="5" stroke={`url(#${grafanaGradId})`} strokeWidth="3.2" fill="none" />
          <path
            d="M24 6V10M24 33V37M9 21.5H13M35 21.5H39M13.5 11L16.5 14M31.5 29L34.5 32M34.5 11L31.5 14M16.5 29L13.5 32"
            stroke="#F59E0B"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'terraform':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9" aria-hidden="true">
          <polygon points="10,9 21,15.5 21,28 10,21.5" fill="#7B42BC" />
          <polygon points="23,16.5 34,23 34,35.5 23,29" fill="#844FBA" />
          <polygon points="36,16.5 44,12 44,24.5 36,29" fill="#A78BFA" />
          <polygon points="23,31 34,37.5 34,46 23,39.5" fill="#6D28D9" />
        </svg>
      );
  }
}

export function ServerSkylineBackdrop() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const towerGrad1Id = `${uid}-towerGrad1`;
  const towerGrad2Id = `${uid}-towerGrad2`;
  const cloudGlowId = `${uid}-cloudGlow`;

  return (
    <svg
      viewBox="0 0 420 210"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full pointer-events-none select-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={towerGrad1Id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0.92" />
        </linearGradient>
        <linearGradient id={towerGrad2Id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#312E81" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id={cloudGlowId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.22" />
          <stop offset="50%" stopColor="#818CF8" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#C084FC" stopOpacity="0.28" />
        </linearGradient>
      </defs>

      {/* Server towers */}
      <rect x="148" y="65" width="44" height="115" rx="4" fill={`url(#${towerGrad1Id})`} stroke="#7DD3FC" strokeOpacity="0.4" />
      <rect x="202" y="28" width="54" height="152" rx="5" fill={`url(#${towerGrad2Id})`} stroke="#93C5FD" strokeOpacity="0.55" />
      <rect x="266" y="48" width="46" height="132" rx="4" fill={`url(#${towerGrad1Id})`} stroke="#7DD3FC" strokeOpacity="0.4" />
      <rect x="322" y="78" width="38" height="102" rx="4" fill={`url(#${towerGrad2Id})`} stroke="#A78BFA" strokeOpacity="0.4" />

      {/* Glowing server rack blades */}
      <g fill="#BAE6FD" fillOpacity="0.68">
        <rect x="157" y="80" width="26" height="3" rx="1.5" />
        <rect x="157" y="90" width="26" height="3" rx="1.5" />
        <rect x="157" y="100" width="26" height="3" rx="1.5" />
        <rect x="157" y="110" width="26" height="3" rx="1.5" />
        <rect x="157" y="120" width="26" height="3" rx="1.5" />

        <rect x="213" y="44" width="32" height="3.5" rx="1.5" />
        <rect x="213" y="56" width="32" height="3.5" rx="1.5" />
        <rect x="213" y="68" width="32" height="3.5" rx="1.5" />
        <rect x="213" y="80" width="32" height="3.5" rx="1.5" />
        <rect x="213" y="92" width="32" height="3.5" rx="1.5" />
        <rect x="213" y="104" width="32" height="3.5" rx="1.5" />
        <rect x="213" y="116" width="32" height="3.5" rx="1.5" />

        <rect x="275" y="64" width="28" height="3" rx="1.5" />
        <rect x="275" y="75" width="28" height="3" rx="1.5" />
        <rect x="275" y="86" width="28" height="3" rx="1.5" />
        <rect x="275" y="97" width="28" height="3" rx="1.5" />
        <rect x="275" y="108" width="28" height="3" rx="1.5" />

        <rect x="330" y="92" width="22" height="3" rx="1.5" />
        <rect x="330" y="102" width="22" height="3" rx="1.5" />
        <rect x="330" y="112" width="22" height="3" rx="1.5" />
      </g>

      {/* Soft atmospheric clouds at the base */}
      <path
        d="M25 188C45 154 88 150 112 164C128 138 175 136 196 156C222 130 278 134 298 160C325 144 374 148 398 182L415 208H10L25 188Z"
        fill={`url(#${cloudGlowId})`}
      />
    </svg>
  );
}
