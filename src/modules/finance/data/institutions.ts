export interface Institution {
  id: string;
  name: string;
  color: string;
  accent: string;
  monogram: string;
  logo: string | null;
}
// Sin logotipos oficiales licenciados en el repositorio: se usan iniciales, no imitaciones.
export const institutions: Institution[] = [
  ["bbva", "BBVA", "#004481", "#E7F1FA", "BB"],
  ["santander", "Santander", "#EC0000", "#FCEBEC", "SA"],
  ["banamex", "Banamex", "#00529B", "#E7EFF8", "BX"],
  ["nu", "Nu", "#820AD1", "#F1E7FA", "NU"],
  ["banorte", "Banorte", "#D8182A", "#FBEAED", "BN"],
  ["hsbc", "HSBC", "#DB0011", "#FAECEE", "HS"],
  ["scotiabank", "Scotiabank", "#CE1633", "#FBE9EE", "SC"],
  ["azteca", "Banco Azteca", "#157A43", "#EAF4EC", "AZ"],
  ["bancoppel", "BanCoppel", "#1258A5", "#E9F0FA", "BC"],
  ["mercado-pago", "Mercado Pago", "#008ABF", "#E6F5FB", "MP"],
].map(([id, name, color, accent, monogram]) => ({
  id,
  name,
  color,
  accent,
  monogram,
  logo: null,
}));
export function institutionFor(bank: {
  name: string;
  institutionId?: string;
  color?: string;
}) {
  return (
    institutions.find((i) => i.id === bank.institutionId) ?? {
      id: "custom",
      name: bank.name,
      color: bank.color ?? "#8170A1",
      accent: "#F1EDF7",
      monogram: bank.name.trim().slice(0, 2).toUpperCase(),
      logo: null,
    }
  );
}
