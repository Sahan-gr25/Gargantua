type LogoProps = {
  id?: string;
  variant?: "compact" | "full";
  className?: string;
};

const ASSET_BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export default function Logo({
  variant = "compact",
  className = "",
}: LogoProps) {
  if (variant === "full") {
    return (
      <span className={`logo logo-full-wrap ${className}`.trim()}>
        <img
          src={`${ASSET_BASE}/brand/gargantua-logo-full.png?v=2`}
          alt="Gargantua Software Solutions"
          width={880}
          height={482}
          className="logo-full-img"
          decoding="async"
        />
      </span>
    );
  }

  return (
    <span className={`logo ${className}`.trim()}>
      <img
        src={`${ASSET_BASE}/brand/gargantua-logo-symbol.png?v=2`}
        alt=""
        aria-hidden="true"
        width={280}
        height={114}
        className="logo-symbol-img"
        decoding="async"
        fetchPriority="high"
      />
      <span className="logo-text">
        <span className="logo-name">GARGANTUA</span>
        <span className="logo-sub">SOFTWARE SOLUTIONS</span>
      </span>
    </span>
  );
}
