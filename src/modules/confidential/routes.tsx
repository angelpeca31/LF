import { ModuleScaffold } from "../../shared/components/ModuleScaffold";
export function ConfidentialPage() {
  return (
    <ModuleScaffold
      title="Confidencial"
      description="Módulo reservado hasta validar una arquitectura de seguridad. No introducir contraseñas ni datos sensibles."
      areas={["Arquitectura de seguridad pendiente"]}
    />
  );
}
