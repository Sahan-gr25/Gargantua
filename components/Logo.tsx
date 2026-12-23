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
          src={`${ASSET_BASE}/brand/gargantua-logo-full.png`}
          alt="Gargantua Software Solutions"
          width={720}
          height={449}
          className="logo-full-img"
          decoding="async"
        />
      </span>
    );
  }

  return (
    <span className={`logo ${className}`.trim()}>
      <img
        src={`${ASSET_BASE}/brand/gargantua-logo-symbol.png`}
        alt=""
        aria-hidden="true"
        width={280}
        height={136}
        className="logo-symbol-img"
        decoding="async"
        fetchPriority="high"
      />
      <span className="logo-text">
        <span className="logo-name">Gargantua</span>
        <span className="logo-sub">Software Solutions</span>
      </span>
    </span>
  );
}
