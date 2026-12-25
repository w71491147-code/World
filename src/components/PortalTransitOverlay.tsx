import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { PortalEnergyColor } from '../types/multiverse';

interface PortalTransitOverlayProps {
  portalName: string;
  originName?: string;
  destinationName: string;
  color: PortalEnergyColor;
}

const COLOR_STYLES: Record<PortalEnergyColor, { ring: string; glow: string; text: string }> = {
  violet: {
    ring: 'border-t-violet-400 border-r-fuchsia-400 border-b-indigo-500/40 border-l-violet-500/30',
    glow: 'radial-gradient(circle, rgba(168,85,247,0.42) 0%, rgba(79,70,229,0.18) 50%, transparent 74%)',
    text: 'text-violet-300',
  },
  'electric-blue': {
    ring: 'border-t-sky-300 border-r-blue-500 border-b-indigo-500/40 border-l-sky-400/30',
    glow: 'radial-gradient(circle, rgba(56,189,248,0.42) 0%, rgba(59,130,246,0.18) 50%, transparent 74%)',
    text: 'text-sky-300',
  },
  cyan: {
    ring: 'border-t-teal-300 border-r-cyan-400 border-b-blue-500/40 border-l-teal-400/30',
    glow: 'radial-gradient(circle, rgba(45,212,191,0.42) 0%, rgba(6,182,212,0.18) 50%, transparent 74%)',
    text: 'text-cyan-300',
  },
  amber: {
    ring: 'border-t-amber-300 border-r-orange-400 border-b-violet-500/40 border-l-amber-400/30',
    glow: 'radial-gradient(circle, rgba(245,158,11,0.38) 0%, rgba(124,58,237,0.18) 50%, transparent 74%)',
    text: 'text-amber-300',
  },
};

export const PortalTransitOverlay: React.FC<PortalTransitOverlayProps> = ({
  portalName,
  originName,
  destinationName,
  color,
}) => {
  const style = COLOR_STYLES[color];

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#04050c]/96 backdrop-blur-md px-6 text-center overflow-hidden"
    >
      {/* Expanding lightweight warp ring */}
      <div
        aria-hidden="true"
        className="pz-particle-layer pointer-events-none absolute h-72 w-72 rounded-full border border-sky-400/45 animate-pz-warp"
      />
      <div
        aria-hidden="true"
        className="pz-particle-layer pointer-events-none absolute h-56 w-56 rounded-full border border-violet-400/50 animate-pz-warp"
        style={{ animationDelay: '0.45s' }}
      />

      {/* Portal Vortex Core */}
      <div className="relative flex h-48 w-48 items-center justify-center animate-pz-portal-zoom">
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full pz-portal-glow-ring animate-pz-spin-fast"
        />
        <div
          aria-hidden="true"
          className={`absolute inset-4 rounded-full border-[3px] ${style.ring} animate-pz-spin-reverse`}
        />
        <div
          aria-hidden="true"
          className="absolute inset-7 rounded-full"
          style={{ background: style.glow }}
        />
        <div className="relative h-20 w-20 rounded-full bg-[#050714] ring-1 ring-white/25" />
      </div>

      <p className={`mt-7 text-xs font-semibold tracking-[0.22em] ${style.text}`}>
        {portalName}
      </p>
      <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white">
        {destinationName}
      </h2>
      {originName && (
        <div className="mt-2.5 inline-flex items-center gap-2 text-xs text-slate-300/85">
          <span>{originName}</span>
          <ArrowRight className="h-3.5 w-3.5 text-sky-400" />
          <span className="text-white font-medium">{destinationName}</span>
        </div>
      )}
    </div>
  );
};
