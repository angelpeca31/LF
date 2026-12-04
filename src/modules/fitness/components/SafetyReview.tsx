import type { AssessmentDraft } from "../domain/workspace";
import { InjuryFollowup } from "./InjuryFollowup";
import { evaluateSafety, healthLabels } from "../engine/TrainingSafetyEngine";
import {
  observationTarget,
  type ObservationTarget,
} from "../domain/observationTarget";
export function SafetyReview({
  draft,
  onChange,
  onNavigate,
}: {
  draft: AssessmentDraft;
  onChange: (patch: Partial<AssessmentDraft>) => void;
  onNavigate?: (target: ObservationTarget) => void;
}) {
  const safety = evaluateSafety(draft);
  const triggered = Object.keys(healthLabels).filter((id) =>
    [
      "Sí",
      "Sí, anteriormente",
      "No sé",
      "Antecedente resuelto, sin molestias actuales",
    ].includes(String(draft.answers[id])),
  );
  const context = draft.healthContext ?? {
    timing: {},
    professionalReview: "no" as const,
    reviewDate: "",
    instructions: "",
    changedSinceReview: "no-se" as const,
  };
  const change = (patch: Partial<typeof context>) =>
    onChange({ healthContext: { ...context, ...patch } });
  return (
    <div className="safety-review">
      {(triggered.length > 0 || draft.healthContext) && (
        <details
          className="health-followup"
          id="health-context"
          tabIndex={-1}
          open
        >
          <summary>
            Contexto adicional · solo para las respuestas que lo necesitan
          </summary>
          <p className="fine-print">
            Permite distinguir antecedentes, situación actual e indicaciones
            recibidas. No necesitas indicar diagnósticos, nombres de médicos ni
            documentos.
          </p>
          {triggered.map((id) => (
            <label key={id}>
              {id} · {healthLabels[id]}
              <select
                value={context.timing[id] ?? ""}
                onChange={(event) =>
                  change({
                    timing: {
                      ...context.timing,
                      [id]: event.target.value as
                        "actual" | "antecedente" | "no-se",
                    },
                  })
                }
              >
                <option value="">Sin precisar (opcional)</option>
                <option value="actual">Situación actual o recurrente</option>
                <option value="antecedente">Antecedente, no actual</option>
                <option value="no-se">No estoy seguro</option>
              </select>
            </label>
          ))}
          <label>
            ¿Se ha revisado esta situación con un profesional?
            <select
              value={context.professionalReview}
              onChange={(event) =>
                change({
                  professionalReview: event.target
                    .value as typeof context.professionalReview,
                })
              }
            >
              <option value="no">No / no lo declaro</option>
              <option value="pendiente">Pendiente de valoración</option>
              <option value="realizada">Valoración realizada</option>
            </select>
          </label>
          {context.professionalReview === "realizada" && (
            <>
              <label>
                Fecha de la valoración
                <input
                  id="health-review-date"
                  type="date"
                  value={context.reviewDate}
                  onChange={(event) =>
                    change({ reviewDate: event.target.value })
                  }
                />
              </label>
              <label>
                Indicaciones y restricciones para el ejercicio
                <textarea
                  id="health-review-instructions"
                  rows={3}
                  maxLength={500}
                  value={context.instructions}
                  onChange={(event) =>
                    change({ instructions: event.target.value })
                  }
                  placeholder="Solo lo necesario para el entrenamiento; sin datos identificativos"
                />
              </label>
            </>
          )}
          <label>
            {context.professionalReview === "realizada"
              ? "¿Ha cambiado algo desde esa valoración?"
              : "¿Hay cambios de salud que aún debas aclarar en tus respuestas?"}
            <select
              value={context.changedSinceReview}
              onChange={(event) =>
                change({
                  changedSinceReview: event.target
                    .value as typeof context.changedSinceReview,
                })
              }
            >
              <option value="no-se">No estoy seguro</option>
              <option value="no">Sin cambios declarados</option>
              <option value="si">
                Sí, hay síntomas o restricciones nuevos
              </option>
            </select>
          </label>
          <p className="fine-print">
            Una valoración declarada no equivale a una autorización verificada.
            No desbloquea por sí sola el generador.
          </p>
        </details>
      )}
      <InjuryFollowup draft={draft} onChange={onChange} />
      <div className={`safety-result safety-${safety.status}`} role="status">
        <strong>
          {
            {
              standard: "Información disponible para una propuesta",
              conditioned: "Revisión condicionada",
              missing: "Información por completar o aclarar",
              professional: "Se necesita revisión antes de generar",
              suspended: "Generación suspendida",
            }[safety.status]
          }
        </strong>
        <ul>
          {safety.reasons.map((reason) => (
            <li key={reason}>
              {reason}
              {onNavigate && observationTarget(reason, draft.advanced) && (
                <>
                  {" "}
                  <button
                    type="button"
                    aria-label={`Ir al campo: ${reason}`}
                    className="text-link observation-link"
                    onClick={() =>
                      onNavigate(observationTarget(reason, draft.advanced)!)
                    }
                  >
                    Ir al campo →
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
        <p>{safety.nextAction}</p>
      </div>
      <details className="health-followup">
        <summary>Cómo se utiliza tu información</summary>
        <ul>
          <li>
            Edad y respuestas de salud: disponibilidad del generador; no se usan
            para diagnosticar.
          </li>
          <li>
            Objetivo, actividad, experiencia y capacidad: selección y dosis
            inicial conservadora.
          </li>
          <li>
            Días, hora, minutos, equipo y compromisos: compatibilidad y
            calendario.
          </li>
          <li>
            Contexto e indicaciones profesionales: se conservan en la
            evaluación; no se traducen a una prescripción clínica automática.
          </li>
          <li>
            Cambiar respuestas requiere revisar la propuesta. Navegar entre
            pasos no cambia el contenido evaluado.
          </li>
          <li>
            El modo temporal no guarda en disco. El perfil cifrado es opcional y
            no envía las respuestas a terceros.
          </li>
        </ul>
      </details>
    </div>
  );
}
