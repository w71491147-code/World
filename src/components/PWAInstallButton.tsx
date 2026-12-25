import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-lg bg-violet-600/90 hover:bg-violet-500 px-3.5 py-2 text-xs font-semibold text-white transition whitespace-nowrap shrink-0 min-h-[40px] ${className}`}
      >
        <Download className="h-4 w-4" />
        <span>{compact ? 'Install' : 'Install App'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-lg border border-indigo-400/30 bg-indigo-950/60 hover:bg-indigo-900/60 px-3 py-2 text-xs font-medium text-indigo-100 transition whitespace-nowrap shrink-0 min-h-[40px] ${className}`}
        >
          <Smartphone className="h-4 w-4" />
          <span>{compact ? 'Install' : 'Add to Home'}</span>
        </button>

        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <div className="pz-glass w-full max-w-sm rounded-2xl p-6 text-left">
              <div className="flex items-start justify-between gap-4">
                <h3 className="font-display text-lg font-semibold text-white">
                  Install PROJECT ZERO
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Close install guide"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-3 text-sm text-slate-300 leading-relaxed list-decimal list-inside">
                <li>Tap the Share icon in Safari.</li>
                <li>Choose Add to Home Screen.</li>
                <li>Confirm Add to launch PROJECT ZERO in standalone mode.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-5 w-full rounded-xl bg-violet-600 hover:bg-violet-500 py-2.5 text-sm font-semibold text-white transition"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
