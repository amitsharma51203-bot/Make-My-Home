import React from 'react';
import { DoorType, StairType, WindowType } from '../types/home';

export const DoorThumbnail: React.FC<{ type: DoorType }> = ({ type }) => {
  return (
    <svg viewBox="0 0 64 64" className="w-10 h-10 shrink-0 text-slate-300" fill="none">
      <rect x="12" y="8" width="40" height="48" stroke="currentColor" strokeWidth="2" rx="1" />
      {type === 'single_panel' && (
        <>
          <rect x="16" y="12" width="32" height="44" fill="#8c5e3c" fillOpacity="0.35" stroke="currentColor" strokeWidth="1.5" />
          <rect x="20" y="17" width="24" height="14" stroke="currentColor" strokeWidth="1" opacity="0.6" />
          <rect x="20" y="35" width="24" height="14" stroke="currentColor" strokeWidth="1" opacity="0.6" />
          <circle cx="43" cy="34" r="2" fill="#f59e0b" />
        </>
      )}
      {type === 'double_french' && (
        <>
          <line x1="32" y1="8" x2="32" y2="56" stroke="currentColor" strokeWidth="2" />
          <rect x="17" y="13" width="11" height="33" fill="#38bdf8" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.2" />
          <rect x="36" y="13" width="11" height="33" fill="#38bdf8" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="29" cy="34" r="1.5" fill="#f59e0b" />
          <circle cx="35" cy="34" r="1.5" fill="#f59e0b" />
        </>
      )}
      {type === 'sliding_glass' && (
        <>
          <rect x="8" y="10" width="48" height="44" stroke="currentColor" strokeWidth="2" />
          <rect x="11" y="13" width="22" height="38" fill="#38bdf8" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.2" />
          <rect x="29" y="13" width="24" height="38" fill="#38bdf8" fillOpacity="0.3" stroke="currentColor" strokeWidth="1.5" />
          <path d="M18 32 H26 M23 29 L26 32 L23 35" stroke="#f59e0b" strokeWidth="1.5" />
        </>
      )}
      {type === 'pivot_luxury' && (
        <>
          <rect x="16" y="11" width="32" height="45" fill="#5c3a21" fillOpacity="0.55" stroke="currentColor" strokeWidth="1.5" />
          <line x1="23" y1="8" x2="23" y2="56" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="2 2" />
          <rect x="38" y="16" width="4" height="32" fill="#38bdf8" fillOpacity="0.4" />
          <line x1="44" y1="22" x2="44" y2="42" stroke="#e2e8f0" strokeWidth="2" />
        </>
      )}
      {type === 'barn_pocket' && (
        <>
          <line x1="6" y1="12" x2="58" y2="12" stroke="#f59e0b" strokeWidth="2.5" />
          <circle cx="22" cy="12" r="2.5" fill="#e2e8f0" />
          <circle cx="42" cy="12" r="2.5" fill="#e2e8f0" />
          <rect x="15" y="15" width="34" height="41" fill="#9a714d" fillOpacity="0.45" stroke="currentColor" strokeWidth="1.5" />
          <line x1="15" y1="35" x2="49" y2="35" stroke="currentColor" strokeWidth="1.5" />
        </>
      )}
      {type === 'arched_entry' && (
        <>
          <path d="M15 56 V28 A17 17 0 0 1 49 28 V56 Z" fill="#6b4423" fillOpacity="0.4" stroke="currentColor" strokeWidth="1.8" />
          <path d="M19 28 A13 13 0 0 1 45 28 Z" fill="#38bdf8" fillOpacity="0.28" stroke="currentColor" strokeWidth="1" />
          <circle cx="42" cy="38" r="1.8" fill="#f59e0b" />
        </>
      )}
    </svg>
  );
};

export const WindowThumbnail: React.FC<{ type: WindowType }> = ({ type }) => {
  return (
    <svg viewBox="0 0 64 64" className="w-10 h-10 shrink-0 text-slate-300" fill="none">
      {type === 'casement' && (
        <>
          <rect x="10" y="14" width="44" height="36" fill="#38bdf8" fillOpacity="0.22" stroke="currentColor" strokeWidth="2" />
          <line x1="32" y1="14" x2="32" y2="50" stroke="currentColor" strokeWidth="2" />
          <line x1="8" y1="52" x2="56" y2="52" stroke="currentColor" strokeWidth="2.5" />
        </>
      )}
      {type === 'sliding' && (
        <>
          <rect x="8" y="16" width="48" height="32" fill="#38bdf8" fillOpacity="0.2" stroke="currentColor" strokeWidth="2" />
          <rect x="28" y="18" width="26" height="28" fill="#38bdf8" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.5" />
          <path d="M16 32 H25 M22 29 L25 32 L22 35" stroke="#f59e0b" strokeWidth="1.5" />
        </>
      )}
      {type === 'picture_floor' && (
        <>
          <rect x="10" y="8" width="44" height="48" fill="#38bdf8" fillOpacity="0.26" stroke="currentColor" strokeWidth="2" />
          <line x1="16" y1="16" x2="26" y2="26" stroke="#bae6fd" strokeWidth="1.5" opacity="0.7" />
          <line x1="18" y1="24" x2="24" y2="30" stroke="#bae6fd" strokeWidth="1.5" opacity="0.5" />
        </>
      )}
      {type === 'bay' && (
        <>
          <polygon points="8,46 18,16 46,16 56,46" fill="#38bdf8" fillOpacity="0.22" stroke="currentColor" strokeWidth="2" />
          <line x1="22" y1="16" x2="20" y2="46" stroke="currentColor" strokeWidth="1.6" />
          <line x1="42" y1="16" x2="44" y2="46" stroke="currentColor" strokeWidth="1.6" />
        </>
      )}
      {type === 'clerestory' && (
        <>
          <rect x="6" y="20" width="52" height="16" fill="#38bdf8" fillOpacity="0.25" stroke="currentColor" strokeWidth="2" />
          <line x1="23" y1="20" x2="23" y2="36" stroke="currentColor" strokeWidth="1.5" />
          <line x1="41" y1="20" x2="41" y2="36" stroke="currentColor" strokeWidth="1.5" />
        </>
      )}
      {type === 'arched_window' && (
        <>
          <path d="M14 50 V28 A18 18 0 0 1 50 28 V50 Z" fill="#38bdf8" fillOpacity="0.24" stroke="currentColor" strokeWidth="2" />
          <line x1="32" y1="10" x2="32" y2="50" stroke="currentColor" strokeWidth="1.4" />
          <line x1="14" y1="29" x2="50" y2="29" stroke="currentColor" strokeWidth="1.4" />
        </>
      )}
    </svg>
  );
};

export const StairThumbnail: React.FC<{ type: StairType }> = ({ type }) => {
  return (
    <svg viewBox="0 0 64 64" className="w-10 h-10 shrink-0 text-sky-400" fill="none">
      {type === 'straight' && (
        <path d="M10 52 H20 V42 H30 V32 H40 V22 H54" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" />
      )}
      {type === 'l_shape' && (
        <>
          <rect x="12" y="14" width="16" height="36" stroke="currentColor" strokeWidth="1.8" />
          <rect x="28" y="34" width="24" height="16" stroke="currentColor" strokeWidth="1.8" />
          <line x1="12" y1="22" x2="28" y2="22" stroke="currentColor" strokeWidth="1.4" />
          <line x1="12" y1="30" x2="28" y2="30" stroke="currentColor" strokeWidth="1.4" />
          <line x1="36" y1="34" x2="36" y2="50" stroke="currentColor" strokeWidth="1.4" />
          <line x1="44" y1="34" x2="44" y2="50" stroke="currentColor" strokeWidth="1.4" />
        </>
      )}
      {type === 'u_shape' && (
        <>
          <rect x="12" y="12" width="18" height="40" stroke="currentColor" strokeWidth="1.6" />
          <rect x="34" y="12" width="18" height="40" stroke="currentColor" strokeWidth="1.6" />
          <rect x="12" y="40" width="40" height="12" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.6" />
          <line x1="12" y1="20" x2="30" y2="20" stroke="currentColor" strokeWidth="1.3" />
          <line x1="12" y1="28" x2="30" y2="28" stroke="currentColor" strokeWidth="1.3" />
          <line x1="34" y1="20" x2="52" y2="20" stroke="currentColor" strokeWidth="1.3" />
          <line x1="34" y1="28" x2="52" y2="28" stroke="currentColor" strokeWidth="1.3" />
        </>
      )}
      {type === 'floating' && (
        <>
          <line x1="14" y1="50" x2="52" y2="16" stroke="#94a3b8" strokeWidth="2.5" />
          <line x1="12" y1="48" x2="24" y2="48" stroke="#f59e0b" strokeWidth="3.5" />
          <line x1="20" y1="39" x2="32" y2="39" stroke="#f59e0b" strokeWidth="3.5" />
          <line x1="28" y1="30" x2="40" y2="30" stroke="#f59e0b" strokeWidth="3.5" />
          <line x1="36" y1="21" x2="48" y2="21" stroke="#f59e0b" strokeWidth="3.5" />
        </>
      )}
      {type === 'spiral' && (
        <>
          <circle cx="32" cy="32" r="20" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="32" cy="32" r="4" fill="#f59e0b" />
          {[0, 40, 80, 120, 160, 200, 240, 280].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1="32"
                y1="32"
                x2={32 + Math.cos(rad) * 20}
                y2={32 + Math.sin(rad) * 20}
                stroke="currentColor"
                strokeWidth="1.4"
              />
            );
          })}
        </>
      )}
    </svg>
  );
};
