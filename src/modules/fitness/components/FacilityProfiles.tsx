import { useState } from "react";
import { useFitness } from "../data/FitnessProvider";
export function FacilityProfiles() {
  const { state, update } = useFitness();
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const w = state.workspace!;
  const selected = Array.isArray(w.draft.answers.P40)
    ? w.draft.answers.P40
    : [];
  return (
    <div className="card">
      <h3>Perfiles de instalaciones</h3>
      <p className="fine-print">
        Guarda combinaciones de lugar y equipo y asígnalas a los días
        disponibles. No se asume que un gimnasio tiene todo el equipo.
      </p>
      <label>
        Nombre del perfil
        <input
          value={name}
          maxLength={40}
          onInput={(event) => setName(event.currentTarget.value)}
          placeholder="Ej. Casa / gimnasio"
        />
      </label>
      <button
        className="secondary-button"
        onClick={() => {
          if (!name.trim() || !selected.length) {
            setMessage("Define un nombre y selecciona el equipamiento en P40.");
            return;
          }
          update((previous) => ({
            ...previous,
            workspace: {
              ...previous.workspace!,
              facilities: [
                ...(previous.workspace!.facilities ?? []),
                {
                  id: crypto.randomUUID(),
                  name: name.trim(),
                  location: String(
                    previous.workspace!.draft.answers.P39 ?? "Casa",
                  ),
                  equipment: selected,
                },
              ],
            },
          }));
          setName("");
          setMessage(
            "Perfil guardado. Puedes asignarlo a cada día habilitado.",
          );
        }}
      >
        Guardar lugar y equipamiento seleccionados
      </button>
      {(w.facilities ?? []).map((profile) => (
        <fieldset key={profile.id}>
          <legend>
            {profile.name} · {profile.location}
          </legend>
          <p className="fine-print">{profile.equipment.join(", ")}</p>
          <div className="assessment-choices">
            {w.draft.availability
              .filter((day) => day.enabled)
              .map((day) => (
                <button
                  key={day.day}
                  onClick={() =>
                    update((previous) => ({
                      ...previous,
                      workspace: {
                        ...previous.workspace!,
                        draft: {
                          ...previous.workspace!.draft,
                          availability:
                            previous.workspace!.draft.availability.map(
                              (item) =>
                                item.day === day.day
                                  ? {
                                      ...item,
                                      location: profile.location,
                                      equipment: profile.equipment,
                                    }
                                  : item,
                            ),
                          updatedAt: new Date().toISOString(),
                        },
                      },
                    }))
                  }
                >
                  Aplicar al día {day.day}
                </button>
              ))}
          </div>
        </fieldset>
      ))}
      {message && (
        <p className="fine-print" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
