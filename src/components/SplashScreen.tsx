import React, { useEffect, useRef, useState } from 'react';
import { BrandMark } from './BrandMark';

interface SplashScreenProps {
  fast?: boolean;
  onFinish: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ fast = false, onFinish }) => {
  const [closing, setClosing] = useState(false);
  const skipTimerRef = useRef<number | null>(null);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    const duration = fast ? 900 : 1900;
    const closeTimer = window.setTimeout(() => setClosing(true), duration);
    const finishTimer = window.setTimeout(() => onFinishRef.current(), duration + 340);
    return () => {
      window.clearTimeout(closeTimer);
      window.clearTimeout(finishTimer);
      if (skipTimerRef.current !== null) {
        window.clearTimeout(skipTimerRef.current);
      }
    };
  }, [fast]);

  const handleSkip = () => {
    if (skipTimerRef.current !== null) return;
    setClosing(true);
    skipTimerRef.current = window.setTimeout(() => {
      skipTimerRef.current = null;
      onFinishRef.current();
    }, 180);
  };

  return (
    <button
      type="button"
      onClick={handleSkip}
      aria-label="Skip intro"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#04050c] text-center transition-opacity duration-300 ${
        closing ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Hero multiverse background */}
      <img
        src="/images/hero-multiverse.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover opacity-42"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#04050c]/88 via-[#070b1e]/68 to-[#04050c]/96"
      />

      {/* Animated portal vortex ring + upgraded faceted Z */}
      <div className="relative z-10 flex flex-col items-center px-6">
        <div className="relative flex h-52 w-52 items-center justify-center animate-pz-portal-zoom">
          {/* Outer rotating electric-blue/violet conic ring */}
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full pz-portal-glow-ring animate-pz-spin opacity-90"
          />
          <div
            aria-hidden="true"
            className="absolute inset-3.5 rounded-full border border-violet-400/55 border-b-sky-300/80 animate-pz-spin-reverse"
          />
          <div
            aria-hidden="true"
            className="absolute inset-6 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(124,58,237,0.42) 0%, rgba(56,189,248,0.16) 52%, transparent 72%)',
            }}
          />
          <div className="relative flex h-32 w-32 items-center justify-center rounded-full bg-[#060917]/92 ring-1 ring-indigo-200/30 shadow-[0_0_54px_rgba(99,102,241,0.5)]">
            <BrandMark size={86} withOrb />
          </div>
        </div>

        <h1 className="mt-7 font-display text-3xl sm:text-4xl font-bold tracking-[0.14em] text-white">
          PROJECT{' '}
          <span className="bg-gradient-to-r from-violet-400 via-indigo-300 to-sky-300 bg-clip-text text-transparent">
            ZERO
          </span>
        </h1>
        <p className="mt-2 text-xs sm:text-sm font-medium tracking-[0.26em] text-slate-200/90">
          CREATE BEYOND REALITY
        </p>

        <div className="mt-10 flex flex-col items-center gap-3">
          <div className="h-8 w-8 rounded-full border-2 border-slate-700/80 border-t-sky-400 border-r-violet-400 animate-pz-spin-fast" />
          <span className="text-xs text-slate-300/90 tracking-wide">
            Entering the Multiverse…
          </span>
        </div>
      </div>

      <span className="absolute bottom-8 z-10 text-xs text-slate-400/80">
        Tap anywhere to continue
      </span>
    </button>
  );
};
