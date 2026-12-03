export const navigation = [
  { path: "/", label: "Inicio", symbol: "⌂" },
  { path: "/salud", label: "Salud", symbol: "♡" },
  { path: "/finanzas", label: "Finanzas", symbol: "◎" },
  { path: "/fitness", label: "Fitness", symbol: "↗" },
  { path: "/alimentacion", label: "Alimentación", symbol: "♧" },
  { path: "/agenda", label: "Agenda", symbol: "▦" },
  { path: "/comunidad", label: "Comunidad", symbol: "♧" },
  { path: "/confidencial", label: "Confidencial", symbol: "◇" },
] as const;

export const topNavigation = (
  ["/alimentacion", "/finanzas", "/salud"] as const
).map((path) => navigation.find((item) => item.path === path)!);
export const sideNavigation = navigation.filter(
  (item) => !topNavigation.some((top) => top.path === item.path),
);
