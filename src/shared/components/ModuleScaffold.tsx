export function ModuleScaffold({
  title,
  description,
  areas,
}: {
  title: string;
  description: string;
  areas: string[];
}) {
  return (
    <section aria-labelledby="module-title">
      <header className="mb-8">
        <p className="eyebrow">LIFEOS · FASE 1</p>
        <h1 id="module-title">{title}</h1>
        <p className="text-secondary mt-2">{description}</p>
      </header>
      <div className="notice mb-6">
        Estructura inicial · Sin datos personales ni servicios conectados.
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {areas.map((area) => (
          <article className="card" key={area}>
            <span className="status">Planificado</span>
            <h2 className="mt-4 text-lg font-medium">{area}</h2>
            <p className="text-secondary mt-2 text-sm">
              Disponible en una fase posterior del desarrollo.
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
