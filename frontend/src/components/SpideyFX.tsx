/** Hanging web threads and corner web decoration (no click effects). */
export function SpideyFX() {
  return (
    <>
      {/* hanging web threads in the corners */}
      <svg
        className="spidey-thread pointer-events-none fixed -top-2 left-6 z-[1] h-56 w-24 text-foreground/35"
        viewBox="0 0 100 220"
        fill="none"
        aria-hidden="true"
      >
        <path d="M50 0 V200" stroke="currentColor" strokeWidth="1.2" />
        <path d="M50 40 l-26 14 M50 40 l26 14 M50 90 l-30 16 M50 90 l30 16 M50 145 l-22 12 M50 145 l22 12" stroke="currentColor" strokeWidth="1" />
        <circle cx="50" cy="204" r="7" fill="currentColor" />
        <path d="M43 210 l-8 8 M57 210 l8 8 M44 200 l-10 -4 M56 200 l10 -4" stroke="currentColor" strokeWidth="1.4" />
      </svg>

      <svg
        className="pointer-events-none fixed right-0 top-0 z-[1] h-64 w-64 text-foreground/25"
        viewBox="0 0 200 200"
        fill="none"
        aria-hidden="true"
      >
        {[30, 60, 95, 130, 168].map((r) => (
          <path
            key={r}
            d={`M200 ${r} Q ${200 - r * 0.72} ${r * 0.72} ${200 - r} 0`}
            stroke="currentColor"
            strokeWidth="1.1"
          />
        ))}
        {[0, 18, 36, 54, 72, 90].map((a) => {
          const rad = (a * Math.PI) / 180;
          return (
            <line
              key={a}
              x1="200"
              y1="0"
              x2={200 - Math.cos(rad) * 200}
              y2={Math.sin(rad) * 200}
              stroke="currentColor"
              strokeWidth="1"
            />
          );
        })}
      </svg>
    </>
  );
}
