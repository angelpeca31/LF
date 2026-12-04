import { Dumbbell } from "./Equipment";
export type EquipmentAssetId =
  | "dumbbell"
  | "barbell"
  | "plates"
  | "bench"
  | "pulley"
  | "machine"
  | "band"
  | "mat"
  | "support";
// Piezas locales independientes; ninguna implica por sí sola un ejercicio.
export function EquipmentAsset({ id }: { id: EquipmentAssetId }) {
  switch (id) {
    case "dumbbell":
      return <Dumbbell />;
    case "plates":
      return (
        <g data-equipment="plates">
          <ellipse rx="8" ry="22" fill="#60667c" />
          <ellipse rx="3" ry="7" fill="#c5c4d3" />
        </g>
      );
    case "barbell":
      return (
        <g data-equipment="barbell">
          <path d="M-50 0H50" stroke="#a2a5b7" strokeWidth="5" />
          <g transform="translate(-35 0)">
            <EquipmentAsset id="plates" />
          </g>
          <g transform="translate(35 0)">
            <EquipmentAsset id="plates" />
          </g>
        </g>
      );
    case "bench":
      return (
        <g data-equipment="bench">
          <rect x="95" y="288" width="160" height="12" rx="5" fill="#ae96c9" />
          <path
            d="M110 300v50m126-50v50m-134 0h20m105 0h20"
            stroke="#81879a"
            strokeWidth="6"
          />
        </g>
      );
    case "support":
      return (
        <g data-equipment="support">
          <rect x="267" y="241" width="65" height="10" rx="4" fill="#ac9abd" />
          <path d="M278 251v102m43-102v102" stroke="#8c92a8" strokeWidth="6" />
        </g>
      );
    case "pulley":
      return (
        <g data-equipment="pulley">
          <path
            d="M20 350V90h75v260M25 350h80"
            stroke="#9198ab"
            strokeWidth="7"
            fill="none"
          />
          <circle cx="90" cy="95" r="9" fill="#b5a1cf" />
          <path d="M90 95v90m-15 0h30" stroke="#686e86" strokeWidth="3" />
        </g>
      );
    case "machine":
      return (
        <g data-equipment="machine">
          <path
            d="M50 350V150h80v200M35 350h120"
            stroke="#8a91a5"
            strokeWidth="8"
            fill="none"
          />
          <rect x="55" y="195" width="30" height="100" rx="4" fill="#b6a3cc" />
          <path d="M60 220h20m-20 15h20m-20 15h20" stroke="#8b739e" />
        </g>
      );
    case "band":
      return (
        <path
          data-equipment="band"
          d="M35 215Q90 150 145 215T255 215"
          stroke="#b192d4"
          strokeWidth="7"
          fill="none"
        />
      );
    case "mat":
      return (
        <path data-equipment="mat" d="M30 365H330l16 8H15Z" fill="#d4c3e7" />
      );
  }
}
export function CatalogEquipment({ id }: { id: string }) {
  if (["row", "triceps-kickback"].includes(id))
    return <EquipmentAsset id="support" />;
  if (id === "calf")
    return (
      <g data-equipment="support">
        <path
          d="M245 170v190m-12 0h24"
          stroke="#a79ab6"
          strokeWidth="5"
          fill="none"
        />
      </g>
    );
  if (id === "press") return <EquipmentAsset id="bench" />;
  if (id === "overhead-press")
    return (
      <g data-equipment="bench">
        <rect x="150" y="290" width="65" height="10" rx="4" fill="#ac9abd" />
        <path d="M158 300v54m48-54v54" stroke="#8c92a8" strokeWidth="5" />
      </g>
    );
  if (id === "plank-forearms") return <EquipmentAsset id="mat" />;
  return null;
}
