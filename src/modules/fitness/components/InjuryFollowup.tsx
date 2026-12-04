import type { AssessmentDraft } from "../domain/workspace";
import {
  blankInjury,
  injuryOptions,
  injuryScenarios,
  needsInjuryFollowup,
  type InjuryContext,
} from "../domain/injuryScenarios";
export function InjuryFollowup({
  draft,
  onChange,
}: {
  draft: AssessmentDraft;
  onChange: (patch: Partial<AssessmentDraft>) => void;
}) {
  if (!needsInjuryFollowup(draft)) return null;
  const value = draft.injuryContext ?? blankInjury();
  const update = (patch: Partial<InjuryContext>) =>
    onChange({ injuryContext: { ...value, ...patch } });
  const labels: Record<keyof InjuryContext, string> = {
    regions: "Zona afectada (puedes marcar varias)",
    side: "Lado afectado",
    reportedType: "Tipo indicado por un profesional, si lo conoces",
    course: "Cómo ha evolucionado",
    painWhen: "Cuándo aparecen molestias",
    function: "Uso o apoyo de la zona",
    signs: "Signos actuales que has observado",
    surgeryStage: "Situación quirúrgica",
    restrictions: "Restricciones indicadas o por aclarar",
  };
  return (
    <details
      className="health-followup injury-followup"
      id="injury-context"
      tabIndex={-1}
      open
    >
      <summary>Opciones para lesión, dolor, cirugía y restricciones</summary>
      <p>
        Contesta solo lo que conozcas. Las categorías no diagnostican; los
        campos son opcionales y no reemplazan la valoración. No selecciones un
        tipo de lesión basándote solo en el dolor.
      </p>
      {Object.entries(injuryOptions)
        .filter(
          ([key]) =>
            key !== "surgeryStage" ||
            draft.answers.P27 === "Sí" ||
            Boolean(value.surgeryStage),
        )
        .map(([key, options]) => {
          const k = key as keyof InjuryContext;
          const current = value[k];
          return (
            <div className="injury-field" key={key}>
              <strong>{labels[k]}</strong>
              {Array.isArray(current) ? (
                <div
                  className="assessment-choices"
                  role="group"
                  aria-label={labels[k]}
                >
                  {options.map((option) => (
                    <button
                      type="button"
                      key={option}
                      aria-pressed={current.includes(option)}
                      className={current.includes(option) ? "selected" : ""}
                      onClick={() => {
                        const next = current.includes(option)
                          ? current.filter((item) => item !== option)
                          : key === "restrictions" &&
                              option === "Ninguna declarada"
                            ? [option]
                            : [
                                ...current.filter(
                                  (item) =>
                                    key !== "restrictions" ||
                                    item !== "Ninguna declarada",
                                ),
                                option,
                              ];
                        update({ [key]: next });
                      }}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              ) : (
                <label>
                  <span className="sr-only">{labels[k]}</span>
                  <select
                    value={current}
                    onChange={(event) => update({ [key]: event.target.value })}
                  >
                    <option value="">Sin precisar (opcional)</option>
                    {options.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          );
        })}
      <div className="injury-scenarios">
        <h3>Escenarios e información para revisar</h3>
        {injuryScenarios(draft).map((item) => (
          <article key={item.title}>
            <h4>{item.title}</h4>
            <p>{item.detail}</p>
            <ul>
              {item.questions.map((question) => (
                <li key={question}>{question}</li>
              ))}
            </ul>
            <a href={item.source} target="_blank" rel="noreferrer">
              Referencia de orientación ↗
            </a>
          </article>
        ))}
      </div>
      <p className="fine-print">
        Estas opciones organizan lo que debe revisarse. No asignan plazos de
        recuperación, ejercicios terapéuticos ni permisos para levantar peso. La
        generación sigue sujeta a las comprobaciones de seguridad.
      </p>
    </details>
  );
}
