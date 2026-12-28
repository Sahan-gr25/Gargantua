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
          src={`${ASSET_BASE}/brand/gargantua-logo-full.png?v=3`}
          alt="Gargantua Software Solutions"
          width={728}
          height={246}
          className="logo-full-img"
          decoding="async"
        />
      </span>
    );
  }

  return (
    <span className={`logo ${className}`.trim()}>
      <img
        src={`${ASSET_BASE}/brand/gargantua-logo-horizontal.png`}
        alt="Gargantua Software Solutions"
        width={790}
        height={120}
        className="logo-horizontal-img"
        decoding="async"
        fetchPriority="high"
      />
    </span>
  );
}
