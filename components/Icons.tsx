import type { ReactNode, SVGProps } from "react";

export type IconName =
  | "web"
  | "mobile"
  | "ai"
  | "cloud"
  | "design"
  | "custom"
  | "arrowRight"
  | "arrowUpRight"
  | "arrowUp"
  | "mail"
  | "phone"
  | "pin"
  | "check"
  | "quote"
  | "github"
  | "linkedin"
  | "x";

type IconProps = SVGProps<SVGSVGElement> & {
  name: IconName;
  size?: number;
};

const shapes: Record<IconName, ReactNode> = {
  web: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <path d="M3 9h18" />
      <path d="m9.6 12.6-2 2 2 2" />
      <path d="m14.4 12.6 2 2-2 2" />
    </>
  ),
  mobile: (
    <>
      <rect x="7" y="2.5" width="10" height="19" rx="2.6" />
      <path d="M10.6 18.6h2.8" />
      <path d="M10.5 6h3" />
    </>
  ),
  ai: (
    <>
      <path d="M11 3.5 12.6 8l4.5 1.6-4.5 1.6L11 15.7 9.4 11.2 4.9 9.6 9.4 8 11 3.5Z" />
      <path d="m18.5 14 .8 2.1 2.2.8-2.2.8-.8 2.1-.8-2.1-2.2-.8 2.2-.8.8-2.1Z" />
      <path d="M5 16.5v3" />
      <path d="M3.5 18h3" />
    </>
  ),
  cloud: (
    <>
      <path d="M7.2 18.5h9.6a4 4 0 0 0 .7-7.94 5.6 5.6 0 0 0-10.78-1.3A4.4 4.4 0 0 0 7.2 18.5Z" />
      <path d="M12 16v-4.6" />
      <path d="m9.8 13.4 2.2-2.2 2.2 2.2" />
    </>
  ),
  design: (
    <>
      <path d="M12 2.8 20 7.3v9.4L12 21.2 4 16.7V7.3L12 2.8Z" />
      <path d="M4 7.3 12 11.8l8-4.5" />
      <path d="M12 11.8v9.4" />
    </>
  ),
  custom: (
    <>
      <path d="M4 7h9" />
      <path d="M17 7h3" />
      <circle cx="15" cy="7" r="2" />
      <path d="M4 12h3" />
      <path d="M11 12h9" />
      <circle cx="9" cy="12" r="2" />
      <path d="M4 17h11" />
      <path d="M19 17h1" />
      <circle cx="17" cy="17" r="2" />
    </>
  ),
  arrowRight: (
    <>
      <path d="M4 12h15" />
      <path d="m13 6 6 6-6 6" />
    </>
  ),
  arrowUpRight: (
    <>
      <path d="M7 17 17 7" />
      <path d="M8 7h9v9" />
    </>
  ),
  arrowUp: (
    <>
      <path d="M12 19V5" />
      <path d="m6 11 6-6 6 6" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m3.8 7 8.2 6 8.2-6" />
    </>
  ),
  phone: (
    <>
      <path d="M6.6 3.5h2.8l1.4 4-2 1.4a12.4 12.4 0 0 0 6.3 6.3l1.4-2 4 1.4v2.8a2.2 2.2 0 0 1-2.4 2.2A16.6 16.6 0 0 1 4.4 5.9a2.2 2.2 0 0 1 2.2-2.4Z" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s7-5.6 7-11.2A7 7 0 0 0 5 9.8C5 15.4 12 21 12 21Z" />
      <circle cx="12" cy="9.8" r="2.4" />
    </>
  ),
  check: (
    <>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </>
  ),
  quote: (
    <>
      <path d="M9.6 6.5C6.4 7.7 4.5 10.2 4.5 13.7c0 2.5 1.5 4 3.5 4s3.4-1.3 3.4-3.4c0-2-1.4-3.3-3.2-3.3h-.5c.3-1.3 1.3-2.4 2.7-3l-.8-1.5Z" />
      <path d="M18.1 6.5c-3.2 1.2-5.1 3.7-5.1 7.2 0 2.5 1.5 4 3.5 4s3.4-1.3 3.4-3.4c0-2-1.4-3.3-3.2-3.3h-.5c.3-1.3 1.3-2.4 2.7-3l-.8-1.5Z" />
    </>
  ),
  github: (
    <>
      <path d="M9 19.5c-4.5 1.4-4.5-2.3-6.2-2.8M15 21v-3.2c0-.9-.1-1.3-.5-1.8 2.6-.3 5.3-1.3 5.3-5.8a4.5 4.5 0 0 0-1.2-3.1 4.2 4.2 0 0 0-.1-3.2s-1-.3-3.4 1.2a11.6 11.6 0 0 0-6.2 0C6.5 3.6 5.5 3.9 5.5 3.9a4.2 4.2 0 0 0-.1 3.2A4.5 4.5 0 0 0 4.2 10c0 4.5 2.7 5.5 5.3 5.8-.4.4-.5.9-.5 1.8V21" />
    </>
  ),
  linkedin: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2.5" />
      <path d="M7.5 10.5V17" />
      <circle cx="7.5" cy="7.4" r="0.6" fill="currentColor" />
      <path d="M11.5 17v-6.5" />
      <path d="M11.5 13.4c0-1.7 1.1-2.9 2.6-2.9 1.6 0 2.4 1.1 2.4 3V17" />
    </>
  ),
  x: (
    <>
      <path d="M4 4l16 16" />
      <path d="M20 4 4 20" />
    </>
  ),
};

export default function Icon({ name, size = 24, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {shapes[name]}
    </svg>
  );
}
