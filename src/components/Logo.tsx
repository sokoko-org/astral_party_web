export function Logo({ size = 28 }: { size?: number }) {
  const ticks = Array.from({ length: 24 }, (_, i) => i * 15);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden
      className="logo"
    >
      <defs>
        <linearGradient id="logo-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6e3a8" />
          <stop offset="1" stopColor="#d4a24c" />
        </linearGradient>
      </defs>
      <circle
        cx="24"
        cy="24"
        r="21"
        fill="none"
        stroke="url(#logo-gold)"
        strokeWidth="2"
      />
      <circle
        cx="24"
        cy="24"
        r="14"
        fill="none"
        stroke="url(#logo-gold)"
        strokeWidth="1"
        opacity="0.6"
      />
      {ticks.map((a) => (
        <line
          key={a}
          x1="24"
          y1="4.5"
          x2="24"
          y2={a % 90 === 0 ? 9 : 7}
          stroke="url(#logo-gold)"
          strokeWidth="1.2"
          transform={`rotate(${a} 24 24)`}
        />
      ))}
      <line
        x1="10"
        y1="34"
        x2="38"
        y2="14"
        stroke="url(#logo-gold)"
        strokeWidth="1.5"
      />
      <path
        d="M24 15.5l2.2 6.3 6.3 2.2-6.3 2.2L24 32.5l-2.2-6.3-6.3-2.2 6.3-2.2z"
        fill="url(#logo-gold)"
      />
    </svg>
  );
}
