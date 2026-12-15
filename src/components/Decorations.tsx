export function HeroBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <svg
        className="absolute -right-24 -top-24 h-[520px] w-[520px] opacity-60"
        viewBox="0 0 520 520"
        fill="none"
      >
        <defs>
          <radialGradient id="topsul-warm-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#C5AE74" stopOpacity="0.30" />
            <stop offset="65%" stopColor="#EDE7DC" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#F6F3ED" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="260" cy="260" r="260" fill="url(#topsul-warm-glow)" />
      </svg>

      <svg
        className="absolute -left-24 bottom-0 h-[380px] w-[380px] opacity-40"
        viewBox="0 0 380 380"
        fill="none"
      >
        <circle cx="190" cy="190" r="160" stroke="#C5AE74" strokeWidth="0.9" strokeDasharray="6 6" />
        <circle cx="190" cy="190" r="115" stroke="#DDD5C7" strokeWidth="0.9" />
      </svg>

      <svg
        className="absolute inset-0 h-full w-full opacity-[0.38]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="topsul-panel-lines"
            width="64"
            height="64"
            patternUnits="userSpaceOnUse"
          >
            <path d="M 64 0 L 64 64" stroke="#DDD5C7" strokeWidth="0.8" />
            <path
              d="M 0 64 L 64 64"
              stroke="#DDD5C7"
              strokeWidth="0.45"
              strokeDasharray="3 5"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#topsul-panel-lines)" />
      </svg>
    </div>
  );
}

export function UpholsteryPattern() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden opacity-55"
    >
      <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern
            id="topsul-diamond-stitch"
            width="48"
            height="48"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M24 0 L48 24 L24 48 L0 24 Z"
              fill="none"
              stroke="#DDD5C7"
              strokeWidth="0.75"
            />
            <circle cx="24" cy="24" r="1.4" fill="#C5AE74" fillOpacity="0.55" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#topsul-diamond-stitch)" />
      </svg>
    </div>
  );
}

export function CurtainArchPattern() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden opacity-45"
    >
      <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern
            id="topsul-curtain-arches"
            width="96"
            height="96"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M0 96 C24 36, 72 36, 96 96"
              fill="none"
              stroke="#DDD5C7"
              strokeWidth="0.9"
            />
            <path
              d="M0 48 C24 12, 72 12, 96 48"
              fill="none"
              stroke="#C5AE74"
              strokeOpacity="0.35"
              strokeWidth="0.75"
              strokeDasharray="3 4"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#topsul-curtain-arches)" />
      </svg>
    </div>
  );
}

export function OrganicWaveBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden opacity-40"
    >
      <svg
        className="h-full w-full"
        viewBox="0 0 1200 400"
        preserveAspectRatio="none"
        fill="none"
      >
        <path
          d="M0 120 C 300 40, 600 200, 900 110 C 1050 65, 1140 90, 1200 130"
          stroke="#C5AE74"
          strokeOpacity="0.35"
          strokeWidth="1.4"
        />
        <path
          d="M0 240 C 280 310, 620 150, 940 240 C 1070 275, 1150 250, 1200 220"
          stroke="#DDD5C7"
          strokeWidth="1.2"
        />
      </svg>
    </div>
  );
}

export function EditorialDivider() {
  return (
    <div aria-hidden="true" className="mx-auto flex max-w-6xl items-center gap-4 px-4 sm:px-6">
      <span className="h-px flex-1 bg-areia-borda" />
      <svg
        viewBox="0 0 36 20"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-4 w-7 text-madeira"
      >
        <path
          d="M6 17L3 4L11.5 11L18 2L24.5 11L33 4L30 17H6Z"
          stroke="#B59653"
          strokeWidth="1.6"
          strokeLinejoin="miter"
        />
      </svg>
      <span className="h-px flex-1 bg-areia-borda" />
    </div>
  );
}
