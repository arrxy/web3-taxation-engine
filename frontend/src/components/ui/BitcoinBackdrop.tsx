"use client";

export default function BitcoinBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 z-[4] flex items-center justify-center" aria-hidden>
      <svg
        viewBox="0 0 900 900"
        className="w-[min(62vmin,560px)] h-[min(62vmin,560px)] opacity-[0.22]"
        fill="none"
      >
        <defs>
          <radialGradient id="btc-coin" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--cyan)" stopOpacity="0.34" />
            <stop offset="70%" stopColor="var(--cyan)" stopOpacity="0.1" />
            <stop offset="100%" stopColor="var(--cyan)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g transform="translate(450 450)">
          <circle r="172" fill="url(#btc-coin)" />
          <circle r="172" stroke="var(--cyan)" strokeOpacity="0.5" strokeWidth="3" />
          <circle r="148" stroke="var(--cyan)" strokeOpacity="0.34" strokeWidth="2" />
          <path d="M -34 -88 L -34 88 M 34 -88 L 34 88" stroke="var(--cyan)" strokeOpacity="0.74" strokeWidth="6" />
          <path
            d="M -56 -62 L 34 -62 C 67 -62 67 -18 34 -18 L -56 -18 L 25 -18 C 61 -18 61 28 25 28 L -56 28"
            stroke="var(--cyan)"
            strokeOpacity="0.84"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    </div>
  );
}
