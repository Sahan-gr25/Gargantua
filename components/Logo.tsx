type LogoProps = {
  id?: string;
  className?: string;
};

export default function Logo({ id = "logo", className = "" }: LogoProps) {
  const gradientId = `${id}-ring`;
  return (
    <span className={`logo ${className}`.trim()}>
      <svg className="logo-mark" viewBox="0 0 48 48" aria-hidden="true">
        <defs>
          <linearGradient
            id={gradientId}
            x1="6"
            y1="6"
            x2="42"
            y2="42"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.48" stopColor="#c9cdd4" />
            <stop offset="1" stopColor="#777c85" />
          </linearGradient>
        </defs>
        <ellipse
          cx="24"
          cy="24"
          rx="21"
          ry="6.4"
          transform="rotate(-24 24 24)"
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <circle cx="24" cy="24" r="9.8" fill="#000000" />
        <circle
          cx="24"
          cy="24"
          r="10.7"
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="2.6"
        />
        <circle cx="39.5" cy="8.5" r="1.5" fill="#ffffff" />
      </svg>
      <span className="logo-text">
        <span className="logo-name">Gargantua</span>
        <span className="logo-sub">Software Solutions</span>
      </span>
    </span>
  );
}
