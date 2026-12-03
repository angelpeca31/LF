import type { ReactNode } from "react";
export type IconName =
  | "home"
  | "health"
  | "money"
  | "fitness"
  | "food"
  | "calendar"
  | "people"
  | "lock"
  | "moon"
  | "arrow"
  | "plus"
  | "check"
  | "clock"
  | "spark"
  | "settings"
  | "file"
  | "bag"
  | "drop"
  | "height"
  | "bell";
const paths: Record<IconName, ReactNode> = {
  home: (
    <>
      <path d="m3 10 9-7 9 7M5 9v12h5v-7h4v7h5V9" />
    </>
  ),
  health: (
    <>
      <path d="M20 5a5 5 0 0 0-8 1 5 5 0 0 0-8 6l8 9 8-9a5 5 0 0 0 0-7Z" />
      <path d="M2 12h6l2-4 4 8 2-4h6" />
    </>
  ),
  money: (
    <>
      <ellipse cx="12" cy="5" rx="8" ry="3" />
      <path d="M4 5v5c0 4 16 4 16 0V5M4 10v5c0 4 16 4 16 0v-5M4 15v4c0 4 16 4 16 0v-4" />
    </>
  ),
  fitness: (
    <>
      <path d="M7 5v14m10-14v14M3 8v8m18-8v8M7 12h10" />
    </>
  ),
  food: (
    <>
      <path d="M12 7c-4-4-9-1-9 4 0 5 3 10 6 10 1 0 2-1 3-1s2 1 3 1c3 0 6-5 6-10 0-5-5-8-9-4ZM12 7c0-3 2-5 5-5M12 6c0-2-1-3-3-4" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M7 3v4m10-4v4M3 10h18m-13 5h8m-4-3v6" />
    </>
  ),
  people: (
    <>
      <circle cx="12" cy="7" r="3" />
      <path d="M6 21v-3a6 6 0 0 1 12 0v3M4 5a3 3 0 0 0 0 6m16-6a3 3 0 0 1 0 6M2 20v-3a4 4 0 0 1 3-4m17 7v-3a4 4 0 0 0-3-4" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10" width="14" height="12" rx="3" />
      <path d="M8 10V6a4 4 0 0 1 8 0v4m-4 5v3" />
    </>
  ),
  moon: <path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z" />,
  arrow: <path d="m9 5 7 7-7 7" />,
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="m5 12 4 4L19 6" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  spark: (
    <>
      <path d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" />
    </>
  ),
  settings: (
    <>
      <path d="M3 6h18M3 12h18M3 18h18" />
      <circle cx="8" cy="6" r="2" />
      <circle cx="16" cy="12" r="2" />
      <circle cx="9" cy="18" r="2" />
    </>
  ),
  file: (
    <>
      <path d="M14 2H5v20h14V7ZM14 2v6h5M8 12h8m-8 4h6" />
    </>
  ),
  bag: (
    <>
      <path d="M4 7h16l-1 14H5ZM8 8V6a4 4 0 0 1 8 0v2" />
    </>
  ),
  drop: <path d="M12 2C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-13Z" />,
  height: (
    <>
      <path d="M8 3h8M8 21h8M12 3v18m-3-6 3 3 3-3M9 9l3-3 3 3" />
    </>
  ),
  bell: (
    <>
      <path d="M4 17h16l-2-3V9a6 6 0 0 0-12 0v5ZM9 21h6" />
    </>
  ),
};
export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}
