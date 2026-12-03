import { ModuleScaffold } from "../../shared/components/ModuleScaffold";
export function CommunityPage() {
  return (
    <ModuleScaffold
      title="Comunidad"
      description="Módulo futuro, sujeto a controles de privacidad."
      areas={["Perfiles y grupos", "Solicitudes y actividades compartidas"]}
    />
  );
}
