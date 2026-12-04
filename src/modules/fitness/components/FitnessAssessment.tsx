import { useState, useRef, useEffect } from "react";
import { useFitness } from "../data/FitnessProvider";
import {
  questions,
  stageNames,
  questionError,
  equipment,
  assessmentPath,
  assessmentQuestions,
  quickSteps,
  assessmentErrors,
} from "../domain/questions";
import { Progress } from "../../../shared/components/Dashboard";
import type { Answer, AssessmentDraft } from "../domain/workspace";
import { BodySelector } from "./BodySelector";
import { evaluateSafety } from "../engine/TrainingSafetyEngine";
import { FacilityProfiles } from "./FacilityProfiles";
import { GoalCards } from "./GoalCards";
import { SafetyReview } from "./SafetyReview";
import { recordAssessment } from "../engine/FitnessAssessmentService";
import {
  observationTarget,
  type ObservationTarget,
} from "../domain/observationTarget";
const days = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
];
export function FitnessAssessment({ onComplete }: { onComplete: () => void }) {
  const { state, update } = useFitness();
  const storedDraft = state.workspace!.draft;
  const path = assessmentPath(storedDraft.advanced);
  const draft = path.includes(storedDraft.step)
    ? storedDraft
    : { ...storedDraft, step: 0 };
  const position = path.indexOf(draft.step);
  const quickStep = quickSteps.find((step) => step.stage === draft.step);
  const heading = useRef<HTMLHeadingElement>(null);
  const [focusTarget, setFocusTarget] = useState<ObservationTarget | null>(
    null,
  );
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start" });
  }, [draft.step]);
  useEffect(() => {
    if (!focusTarget) return;
    const element = document.getElementById(focusTarget.anchor);
    if (!element) return;
    const disclosure = element.closest("details");
    if (disclosure) disclosure.open = true;
    element.scrollIntoView({ block: "center" });
    const control = element.matches("input,select,textarea,button")
      ? element
      : (element.querySelector<HTMLElement>("input,select,textarea,button") ??
        element);
    (control as HTMLElement).focus({ preventScroll: true });
    setFocusTarget(null);
  }, [focusTarget, draft.step, draft.advanced]);
  function navigateTo(target: ObservationTarget) {
    setFocusTarget({ ...target });
    change({ step: target.stage, advanced: target.advanced });
  }
  const [errors, setErrors] = useState<string[]>([]);
  const [savedMessage, setSavedMessage] = useState("");
  function saveOnly() {
    const issues = assessmentErrors(draft);
    if (issues.length) {
      setErrors(issues);
      const target = observationTarget(issues[0], draft.advanced);
      if (target) navigateTo(target);
      return;
    }
    try {
      const saved = recordAssessment(state);
      update(() => saved.state);
      setErrors([]);
      setSavedMessage(
        "Evaluación confirmada sin generar un plan. Si usas modo temporal, habilita un perfil cifrado para conservarla al cerrar.",
      );
    } catch (error) {
      setErrors([
        error instanceof Error
          ? error.message
          : "No se pudo confirmar la evaluación.",
      ]);
    }
  }
  function change(patch: Partial<AssessmentDraft>) {
    setSavedMessage("");
    if (patch.availability) {
      const enabled = patch.availability.filter((day) => day.enabled);
      patch = {
        ...patch,
        answers: {
          ...draft.answers,
          ...patch.answers,
          P33: enabled.length,
          P34: enabled.map((day) => days[day.day - 1]),
          P35: enabled.length
            ? Math.min(...enabled.map((day) => day.minutes))
            : 30,
          P36: enabled[0]?.time ?? "18:00",
        },
      };
    }
    update((previous) => ({
      ...previous,
      workspace: {
        ...previous.workspace!,
        draft: {
          ...previous.workspace!.draft,
          ...patch,
          updatedAt: new Date().toISOString(),
        },
      },
    }));
  }
  function answer(id: string, value: Answer) {
    change({
      answers: { ...draft.answers, [id]: value },
      ...(!draft.advanced && (id === "P39" || id === "P40")
        ? {
            availability: draft.availability.map((day) => ({
              ...day,
              ...(id === "P39"
                ? { location: String(value) }
                : { equipment: Array.isArray(value) ? value : [] }),
            })),
          }
        : {}),
    });
  }
  const visible = assessmentQuestions(draft);
  const selectedModes = Array.isArray(draft.answers.P15)
    ? draft.answers.P15.filter((mode) => mode !== "Ninguna actividad")
    : [];
  const safety = evaluateSafety(draft);
  const selectedDays = draft.availability.filter((day) => day.enabled);
  function next() {
    const issues = visible.flatMap((question) => {
      const error = questionError(question, draft.answers[question.id]);
      return error ? [`${question.id}: ${error}`] : [];
    });
    if (draft.step === 2)
      selectedModes
        .filter((mode) => !draft.levels[mode])
        .forEach((mode) =>
          issues.push(`Nivel en ${mode}: selecciona tu experiencia.`),
        );
    if (draft.step === 5 && !selectedDays.length)
      issues.push("Activa al menos un día en el calendario.");
    if (issues.length) {
      setErrors(issues);
      const target = observationTarget(issues[0], draft.advanced);
      if (target) navigateTo(target);
      return;
    }
    setErrors([]);
    change({ step: path[position + 1] ?? 10 });
  }
  return (
    <section className="assessment assessment-quick">
      <header>
        <p className="fine-print">
          Las preferencias de adaptación se guardan. En esta versión, todos los
          cambios de plan requieren aprobación; no se activan aumentos
          automáticos de carga.
        </p>
        <span className="status">
          {draft.advanced
            ? "Evaluación ampliada"
            : "Evaluación breve · 5 pasos"}
        </span>
        <h2 ref={heading} tabIndex={-1} style={{ scrollMarginTop: 100 }}>
          {draft.step < 10
            ? `${position + 1}. ${draft.advanced ? stageNames[draft.step] : quickStep?.title}`
            : "Resumen de tu evaluación"}
        </h2>
        <p>
          Cuestionario propio de LifeOS; no validado clínicamente. El borrador
          se conserva al navegar; para recuperarlo al cerrar el navegador
          habilita el guardado cifrado en Configuración.
        </p>
        <Progress
          value={position}
          max={path.length - 1}
          label="Progreso de la evaluación"
        />
      </header>
      {!draft.advanced && (
        <nav className="assessment-stepper" aria-label="Pasos de evaluación">
          {quickSteps.map((step, index) => (
            <button
              type="button"
              key={step.stage}
              aria-current={draft.step === step.stage ? "step" : undefined}
              onClick={() => {
                setErrors([]);
                change({ step: step.stage });
              }}
            >
              <span>{index + 1}</span>
              {step.title}
            </button>
          ))}
        </nav>
      )}
      {!draft.advanced && draft.step !== 10 && (
        <p className="assessment-intro">{quickStep?.description}</p>
      )}
      <label className="check-row">
        <input
          type="checkbox"
          checked={draft.advanced}
          onChange={(event) =>
            change({ advanced: event.target.checked, step: 0 })
          }
        />
        Personalización adicional (opcional; conserva tus respuestas)
      </label>
      {draft.step < 10 ? (
        <>
          {visible.map((question) => (
            <div
              className="assessment-question"
              key={question.id}
              id={`question-${question.id}`}
              tabIndex={-1}
            >
              <label htmlFor={question.id}>
                <small>
                  {question.id} ·{" "}
                  {question.sensitivity === "health"
                    ? "Dato sensible"
                    : "Perfil deportivo"}
                  {question.required ? " · necesario" : " · opcional"}
                </small>
                {question.text}
                {question.unit && ` (${question.unit})`}
              </label>
              {question.type === "multi" ? (
                <div
                  className="assessment-choices"
                  role="group"
                  aria-label={question.text}
                >
                  {question.options.map((option) => (
                    <button
                      type="button"
                      key={option}
                      aria-pressed={
                        Array.isArray(draft.answers[question.id]) &&
                        (draft.answers[question.id] as string[]).includes(
                          option,
                        )
                      }
                      className={
                        Array.isArray(draft.answers[question.id]) &&
                        (draft.answers[question.id] as string[]).includes(
                          option,
                        )
                          ? "selected"
                          : ""
                      }
                      onClick={() => {
                        const current = Array.isArray(
                          draft.answers[question.id],
                        )
                          ? (draft.answers[question.id] as string[])
                          : [];
                        const values = current.includes(option)
                          ? current.filter((item) => item !== option)
                          : question.id === "P15" &&
                              option === "Ninguna actividad"
                            ? [option]
                            : [
                                ...current.filter(
                                  (item) => item !== "Ninguna actividad",
                                ),
                                option,
                              ];
                        answer(question.id, values);
                      }}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              ) : ["P07", "P08"].includes(question.id) ? (
                <GoalCards
                  options={question.options}
                  value={String(draft.answers[question.id] ?? "")}
                  onChange={(value) => answer(question.id, value)}
                />
              ) : question.type === "select" && !draft.advanced ? (
                <div
                  className="assessment-choices assessment-answer-cards"
                  role="group"
                  aria-label={question.text}
                >
                  {question.options.map((option) => (
                    <button
                      type="button"
                      key={option}
                      aria-pressed={draft.answers[question.id] === option}
                      className={
                        draft.answers[question.id] === option ? "selected" : ""
                      }
                      onClick={() => answer(question.id, option)}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              ) : question.type === "select" ? (
                <select
                  id={question.id}
                  value={String(draft.answers[question.id] ?? "")}
                  onChange={(event) => answer(question.id, event.target.value)}
                >
                  <option value="">Selecciona…</option>
                  {question.options.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              ) : question.type === "number" ? (
                <input
                  id={question.id}
                  type="number"
                  min={question.min}
                  max={question.max}
                  step={
                    ["P01", "P14", "P33", "P35"].includes(question.id)
                      ? "1"
                      : "0.1"
                  }
                  value={
                    draft.answers[question.id] === undefined
                      ? ""
                      : String(draft.answers[question.id])
                  }
                  onChange={(event) =>
                    answer(
                      question.id,
                      event.target.value === ""
                        ? ""
                        : Number(event.target.value),
                    )
                  }
                />
              ) : (
                <input
                  id={question.id}
                  type={question.id === "P36" ? "time" : "text"}
                  maxLength={500}
                  value={String(draft.answers[question.id] ?? "")}
                  onInput={(event) =>
                    answer(question.id, event.currentTarget.value)
                  }
                  placeholder={
                    question.id === "P10"
                      ? "Ej. completar una distancia o mejorar una capacidad; no exige pruebas máximas"
                      : ""
                  }
                />
              )}
            </div>
          ))}
          {draft.step === 1 && (
            <div className="assessment-question">
              <h3>Meta medible (opcional)</h3>
              {[
                ["goalMetric", "Indicador (distancia, carga, movilidad…)"],
                ["goalTarget", "Valor objetivo y unidad"],
                ["goalDate", "Fecha de evaluación"],
              ].map(([id, label]) => (
                <label key={id}>
                  {label}
                  <input
                    type={id === "goalDate" ? "date" : "text"}
                    maxLength={100}
                    value={draft.metrics[id] ?? ""}
                    onInput={(event) =>
                      change({
                        metrics: {
                          ...draft.metrics,
                          [id]: event.currentTarget.value,
                        },
                      })
                    }
                  />
                </label>
              ))}
            </div>
          )}
          {draft.step === 2 &&
            selectedModes.map((mode) => (
              <label
                className="assessment-question"
                key={mode}
                id={mode === selectedModes[0] ? "assessment-levels" : undefined}
              >
                Nivel en {mode}
                <select
                  id={`level-${encodeURIComponent(mode)}`}
                  value={draft.levels[mode] ?? ""}
                  onChange={(event) =>
                    change({
                      levels: { ...draft.levels, [mode]: event.target.value },
                    })
                  }
                >
                  <option value="">Sin evaluar</option>
                  {["Inicial", "Familiarizado", "Avanzado"].map((level) => (
                    <option key={level}>{level}</option>
                  ))}
                </select>
                <p className="fine-print">
                  No se transfiere el nivel de otra disciplina.
                </p>
              </label>
            ))}
          {draft.advanced &&
            draft.step === 3 &&
            selectedModes.map((mode) => (
              <fieldset key={mode}>
                <legend>Referencias de {mode} (opcionales)</legend>
                {(mode === "Running"
                  ? [
                      "Distancia semanal (km)",
                      "Ritmo habitual (min/km)",
                      "Distancia máxima reciente (km)",
                      "Frecuencia semanal",
                    ]
                  : mode === "Ciclismo"
                    ? [
                        "Distancia (km)",
                        "Velocidad (km/h)",
                        "Duración (min)",
                        "Potencia (W)",
                      ]
                    : mode === "Natación"
                      ? ["Distancia (m)", "Duración (min)", "Estilo"]
                      : mode === "Calistenia"
                        ? ["Flexiones", "Dominadas", "Progresión actual"]
                        : [
                            "Ejercicio / posición",
                            "Carga (kg) / capacidad",
                            "Series y repeticiones / carga semanal",
                          ]
                ).map((label) => (
                  <label key={label}>
                    {label}
                    <input
                      value={draft.metrics[`${mode}.${label}`] ?? ""}
                      maxLength={100}
                      onInput={(event) =>
                        change({
                          metrics: {
                            ...draft.metrics,
                            [`${mode}.${label}`]: event.currentTarget.value,
                          },
                        })
                      }
                    />
                  </label>
                ))}
              </fieldset>
            ))}
          {draft.step === 4 && (
            <>
              <a
                className="text-link"
                href="https://eparmedx.com/"
                target="_blank"
                rel="noreferrer"
              >
                Consultar el proceso oficial PAR-Q+ ↗
              </a>
              {draft.advanced &&
                ["P25", "P26", "P30"].some(
                  (id) => draft.answers[id] === "Sí",
                ) && (
                  <>
                    <BodySelector
                      selected={draft.areas}
                      onChange={(areas) => change({ areas })}
                    />
                    {[
                      "Lateralidad",
                      "Movimiento afectado",
                      "Restricción profesional relevante",
                      "Evolución",
                    ].map((label) => (
                      <label key={label}>
                        {label}
                        <input
                          maxLength={200}
                          value={draft.metrics[label] ?? ""}
                          onInput={(event) =>
                            change({
                              metrics: {
                                ...draft.metrics,
                                [label]: event.currentTarget.value,
                              },
                            })
                          }
                        />
                      </label>
                    ))}
                  </>
                )}
              <SafetyReview
                draft={draft}
                onChange={change}
                onNavigate={navigateTo}
              />
            </>
          )}
          {draft.step === 5 && (
            <div
              className="availability-editor"
              id="assessment-calendar"
              tabIndex={-1}
            >
              <h3>Disponibilidad por día</h3>
              {draft.availability.map((day, index) => (
                <fieldset
                  key={day.day}
                  id={`availability-${day.day}`}
                  tabIndex={-1}
                >
                  <legend>
                    <label className="check-row">
                      <input
                        type="checkbox"
                        checked={day.enabled}
                        onChange={(event) => {
                          const availability = draft.availability.map(
                            (item, i) =>
                              i === index
                                ? { ...item, enabled: event.target.checked }
                                : item,
                          );
                          const enabled = availability.filter(
                            (item) => item.enabled,
                          );
                          change({
                            availability,
                            answers: {
                              ...draft.answers,
                              P33: enabled.length,
                              P34: enabled.map((item) => days[item.day - 1]),
                              P35: enabled.length
                                ? Math.min(
                                    ...enabled.map((item) => item.minutes),
                                  )
                                : 30,
                              P36: enabled[0]?.time ?? "18:00",
                            },
                          });
                        }}
                      />
                      {days[index]}
                    </label>
                  </legend>
                  {day.enabled && (
                    <>
                      <div className="form-columns">
                        {[
                          ["time", "Hora de inicio", "time"],
                          ["minutes", "Duración máxima (min)", "number"],
                          ["location", "Lugar", "text"],
                          ["extraMinutes", "Otra actividad (min)", "number"],
                          ["extraActivity", "Otra actividad deportiva", "text"],
                        ]
                          .filter(
                            ([key]) =>
                              draft.advanced ||
                              ["time", "minutes"].includes(key),
                          )
                          .map(([key, label, type]) => (
                            <label key={key}>
                              {label}
                              <input
                                type={type}
                                min={key === "minutes" ? 10 : 0}
                                max={key === "minutes" ? 180 : 300}
                                maxLength={100}
                                value={
                                  day[key as keyof typeof day] as
                                    string | number
                                }
                                onInput={(event) =>
                                  change({
                                    availability: draft.availability.map(
                                      (item, i) =>
                                        i === index
                                          ? {
                                              ...item,
                                              [key]:
                                                type === "number"
                                                  ? Number(
                                                      event.currentTarget.value,
                                                    )
                                                  : event.currentTarget.value,
                                            }
                                          : item,
                                    ),
                                  })
                                }
                              />
                            </label>
                          ))}
                      </div>
                      {draft.advanced && (
                        <label>
                          Equipamiento del día
                          <select
                            multiple
                            value={day.equipment}
                            onChange={(event) =>
                              change({
                                availability: draft.availability.map(
                                  (item, i) =>
                                    i === index
                                      ? {
                                          ...item,
                                          equipment: Array.from(
                                            event.target.selectedOptions,
                                          ).map((option) => option.value),
                                        }
                                      : item,
                                ),
                              })
                            }
                          >
                            {equipment.map((value) => (
                              <option key={value}>{value}</option>
                            ))}
                          </select>
                        </label>
                      )}
                      <p className="fine-print">
                        Las otras actividades se descuentan de tu tiempo máximo,
                        para evitar sumar planes independientes.
                      </p>
                    </>
                  )}
                </fieldset>
              ))}
              <p className="notice">
                Tiempo semanal disponible:{" "}
                {selectedDays.reduce((sum, day) => sum + day.minutes, 0)} min.
                Otras actividades:{" "}
                {selectedDays.reduce((sum, day) => sum + day.extraMinutes, 0)}{" "}
                min.
              </p>
            </div>
          )}
          {!draft.advanced && draft.step === 6 && (
            <p className="fine-print">
              Este lugar y equipo se aplican a tu semana. En personalización
              adicional puedes configurar lugares distintos por día.
            </p>
          )}
          {draft.advanced && draft.step === 6 && <FacilityProfiles />}
          {draft.step === 7 && (
            <BodySelector
              muscles
              selected={draft.muscles}
              onChange={(muscles) => {
                change({
                  muscles,
                  answers: { ...draft.answers, P47: muscles.join(", ") },
                });
              }}
            />
          )}
          {draft.step === 8 && (
            <p className="notice">
              Sueño contiene datos ilustrativos, no registros verificables. No
              se importan ni se calcula una puntuación de recuperación.
            </p>
          )}
        </>
      ) : (
        <>
          <SafetyReview
            draft={draft}
            onChange={change}
            onNavigate={navigateTo}
          />
          <div>
            {!safety.allowed && (
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  setErrors([]);
                  change({ step: draft.answers.P01 === undefined ? 0 : 4 });
                }}
              >
                Revisar respuestas de{" "}
                {draft.answers.P01 === undefined ? "perfil físico" : "salud"}
              </button>
            )}
          </div>
          <dl className="assessment-summary">
            {!draft.advanced &&
              quickSteps.map((step) => (
                <div key={step.stage}>
                  <dt>{step.title}</dt>
                  <dd>
                    <button
                      type="button"
                      className="text-link"
                      onClick={() => change({ step: step.stage })}
                    >
                      Editar {step.title.toLowerCase()}
                    </button>
                  </dd>
                </div>
              ))}
            {questions
              .filter(
                (question) =>
                  (draft.advanced || question.required) &&
                  draft.answers[question.id] !== undefined &&
                  draft.answers[question.id] !== "",
              )
              .map((question) => (
                <div key={question.id}>
                  <dt>
                    {question.id} · {question.text}
                  </dt>
                  <dd>
                    {Array.isArray(draft.answers[question.id])
                      ? (draft.answers[question.id] as string[]).join(", ")
                      : String(draft.answers[question.id])}
                  </dd>
                </div>
              ))}
          </dl>
          <p className="fine-print">
            Confirma tus respuestas para preparar una propuesta local. Antes de
            programarla se pedirá otra aprobación. Tu plan actual no se
            sustituye al preparar la propuesta.
          </p>
          <button className="secondary-button" onClick={saveOnly}>
            Guardar evaluación sin generar
          </button>{" "}
          <button
            className="primary-button"
            disabled={!safety.allowed}
            onClick={onComplete}
          >
            Confirmar respuestas y preparar propuesta
          </button>
          {savedMessage && (
            <p role="status" className="notice">
              {savedMessage}
            </p>
          )}
        </>
      )}
      {errors.length > 0 && (
        <div role="alert" className="form-error">
          {errors.map((error) => (
            <p key={error}>
              {error}
              {observationTarget(error, draft.advanced) && (
                <>
                  {" "}
                  <button
                    type="button"
                    aria-label={`Ir al campo: ${error}`}
                    className="text-link observation-link"
                    onClick={() =>
                      navigateTo(observationTarget(error, draft.advanced)!)
                    }
                  >
                    Ir al campo →
                  </button>
                </>
              )}
            </p>
          ))}
        </div>
      )}
      <footer className="assessment-navigation">
        <button
          className="secondary-button"
          disabled={draft.step === 0}
          onClick={() => {
            setErrors([]);
            change({ step: path[Math.max(0, position - 1)] });
          }}
        >
          Anterior
        </button>
        {draft.step < 10 && (
          <button className="primary-button" onClick={next}>
            {position === path.length - 2
              ? "Revisar evaluación →"
              : "Continuar →"}
          </button>
        )}
        <span className="fine-print" role="status">
          Borrador actualizado ·{" "}
          {new Date(draft.updatedAt).toLocaleTimeString("es-MX", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </span>
      </footer>
    </section>
  );
}
