export default function HeroIllustration() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#17362d] p-4 shadow-xl">
      <svg
        viewBox="0 0 460 280"
        className="h-auto w-full"
        role="img"
        aria-label="Illustration of a driving route and instructor pickup point"
      >
        <defs>
          <linearGradient id="mapBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1b3f34" />
            <stop offset="100%" stopColor="#132e26" />
          </linearGradient>
          <radialGradient id="pinGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#d5f267" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#d5f267" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="460" height="280" rx="14" fill="url(#mapBg)" />

        {/* Subtle topographic curves */}
        <path
          d="M-20 75 C 90 35, 160 110, 270 65 C 350 32, 410 70, 480 40"
          fill="none"
          stroke="#255144"
          strokeWidth="1.5"
        />
        <path
          d="M-20 120 C 80 90, 175 155, 290 105 C 375 70, 430 105, 480 85"
          fill="none"
          stroke="#255144"
          strokeWidth="1.5"
        />
        <path
          d="M-20 215 C 95 190, 210 245, 320 205 C 390 180, 440 210, 480 190"
          fill="none"
          stroke="#255144"
          strokeWidth="1.5"
        />

        {/* Road */}
        <path
          d="M-10 270 C 90 250, 145 145, 220 95 C 295 45, 395 52, 470 55"
          fill="none"
          stroke="#0b1f19"
          strokeWidth="54"
          strokeLinecap="round"
        />
        <path
          d="M-10 270 C 90 250, 145 145, 220 95 C 295 45, 395 52, 470 55"
          fill="none"
          stroke="#e5ece7"
          strokeOpacity="0.65"
          strokeWidth="2.5"
          strokeDasharray="12 12"
          strokeLinecap="round"
        />

        {/* Car rotated along the road */}
        <g transform="translate(178 130) rotate(-42)">
          <rect x="-34" y="-19" width="68" height="38" rx="14" fill="#d5f267" />
          <rect x="-15" y="-14" width="32" height="28" rx="6" fill="#102921" opacity="0.88" />
          <rect x="-6" y="-11" width="16" height="22" rx="4" fill="#d5f267" />
          <circle cx="29" cy="-11" r="3" fill="#f7ffbc" />
          <circle cx="29" cy="11" r="3" fill="#f7ffbc" />
        </g>

        {/* Destination / pickup pin */}
        <circle cx="352" cy="148" r="28" fill="url(#pinGlow)" />
        <path
          d="M352 122 c-10 0-18 8-18 18 0 13 18 30 18 30s18-17 18-30c0-10-8-18-18-18z"
          fill="#d5f267"
        />
        <circle cx="352" cy="140" r="6.5" fill="#102921" />
      </svg>
    </div>
  );
}
