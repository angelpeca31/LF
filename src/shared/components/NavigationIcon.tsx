export function NavigationIcon({ path }: { path: string }) {
  const shapes: Record<string, React.ReactNode> = {
    "/finanzas": (
      <>
        <ellipse cx="12" cy="5" rx="8" ry="3" />
        <path d="M4 5v5c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 10v5c0 1.7 3.6 3 8 3s8-1.3 8-3v-5M4 15v4c0 1.7 3.6 3 8 3s8-1.3 8-3v-4" />
      </>
    ),
    "/salud": (
      <>
        <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
        <path d="M3 12h5l2-4 4 8 2-4h5" />
      </>
    ),
    "/alimentacion": (
      <>
        <path d="M12 7c-4-4-9-1-9 4 0 5 3 10 6 10 1 0 2-1 3-1s2 1 3 1c3 0 6-5 6-10 0-5-5-8-9-4Z" />
        <path d="M12 7c0-3 2-5 5-5M12 6c0-2-1-3-3-4" />
      </>
    ),
    "/agenda": (
      <>
        <rect x="3" y="5" width="18" height="16" rx="3" />
        <path d="M7 3v4m10-4v4M3 10h18m-13 5h8m-4-3v6" />
      </>
    ),
    "/comunidad": (
      <>
        <circle cx="12" cy="7" r="3" />
        <path d="M6 21v-3a6 6 0 0 1 12 0v3M4 5a3 3 0 0 0 0 6m16-6a3 3 0 0 1 0 6M2 20v-3a4 4 0 0 1 3-4m17 7v-3a4 4 0 0 0-3-4" />
      </>
    ),
  };
  return (
    <svg
      aria-hidden="true"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {shapes[path]}
    </svg>
  );
}
