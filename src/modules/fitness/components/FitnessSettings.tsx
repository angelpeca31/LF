import { useState } from "react";
import { Link } from "react-router";
import { useFitness } from "../data/FitnessProvider";
import { decryptState, vaultPrefix } from "../data/vault";
export function FitnessSettings() {
  const { state, update, vault } = useFitness();
  const [error, setError] = useState("");
  const [profile, setProfile] = useState(vault.profiles[0] ?? "");
  const [backup, setBackup] = useState("");
  const [importPass, setImportPass] = useState("");
  const w = state.workspace!;
  return (
    <section className="settings-grid">
      <div className="card">
        <h2>Guardado y privacidad</h2>
        <p>
          El modo temporal no escribe tus respuestas en disco. Un perfil cifrado
          permite recuperar borradores, planes y entrenamientos en este
          navegador.
        </p>
        <p className="notice" role="status">
          {vault.status}
        </p>
        {vault.active ? (
          <>
            <p className="fine-print">
              Perfil local {vault.active.slice(0, 8)}. No es una cuenta remota.
              No existe recuperación de la frase.
            </p>
            <div className="fitness-actions">
              <button
                className="primary-button"
                disabled={vault.busy}
                onClick={() =>
                  vault.lock().catch((reason) => setError(reason.message))
                }
              >
                Bloquear perfil
              </button>
              <button
                className="secondary-button"
                onClick={async () => {
                  try {
                    await vault.exportFile();
                  } catch (reason) {
                    setError((reason as Error).message);
                  }
                }}
              >
                Exportar copia cifrada
              </button>
            </div>
          </>
        ) : (
          <>
            <form
              onSubmit={async (event) => {
                event.preventDefault();
                const form = event.currentTarget;
                const pass = String(new FormData(form).get("pass"));
                try {
                  await vault.create(pass);
                  form.reset();
                  setError("");
                } catch (reason) {
                  setError((reason as Error).message);
                }
              }}
            >
              <label>
                Frase para cifrar (mínimo 12 caracteres)
                <input
                  name="pass"
                  type="password"
                  minLength={12}
                  required
                  autoComplete="new-password"
                />
              </label>
              <p className="fine-print">
                Se conservarán datos sensibles cifrados con AES-GCM en este
                equipo. La clave no se guarda; perder la frase impide recuperar
                los datos. Usa un dispositivo de confianza y exporta un
                respaldo. La protección no sustituye la seguridad del navegador
                o del sistema.
              </p>
              <button
                type="submit"
                className="primary-button"
                disabled={vault.busy}
              >
                Habilitar guardado cifrado
              </button>
            </form>
            {vault.profiles.length > 0 && (
              <form
                onSubmit={async (event) => {
                  event.preventDefault();
                  const form = event.currentTarget;
                  try {
                    await vault.unlock(
                      profile || vault.profiles[0],
                      String(new FormData(form).get("pass")),
                    );
                    form.reset();
                    setError("");
                  } catch (reason) {
                    setError((reason as Error).message);
                  }
                }}
              >
                <label>
                  Perfil guardado
                  <select
                    value={profile || vault.profiles[0] || ""}
                    onChange={(event) => setProfile(event.target.value)}
                  >
                    {vault.profiles.map((id) => (
                      <option value={id} key={id}>
                        Perfil {id.slice(0, 8)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Frase de acceso
                  <input
                    name="pass"
                    type="password"
                    minLength={12}
                    required
                    autoComplete="off"
                  />
                </label>
                <button
                  type="submit"
                  className="secondary-button"
                  disabled={vault.busy}
                >
                  Abrir perfil
                </button>
              </form>
            )}
          </>
        )}
      </div>
      <div className="card">
        <h2>Presentación e integraciones</h2>
        <label className="check-row">
          <input
            type="checkbox"
            checked={w.theme === "dark"}
            onChange={(event) =>
              update((previous) => ({
                ...previous,
                workspace: {
                  ...previous.workspace!,
                  theme: event.target.checked ? "dark" : "light",
                },
              }))
            }
          />
          Modo oscuro en Fitness
        </label>
        <label className="check-row">
          <input
            type="checkbox"
            checked={w.shareActivity}
            onChange={(event) =>
              update((previous) => ({
                ...previous,
                workspace: {
                  ...previous.workspace!,
                  shareActivity: event.target.checked,
                },
              }))
            }
          />
          Compartir solo objetivo, frecuencia y duración con Alimentación
        </label>
        <p className="fine-print">
          Lesiones, composición corporal y respuestas de salud no se comparten.
          Salud y Sueño siguen conteniendo ejemplos, por lo que no se importan
          como registros personales ni se transfieren a un proveedor.
        </p>
        <div className="connector-list">
          {["IA", "Garmin", "Apple Health", "Health Connect", "Comunidad"].map(
            (name) => (
              <p key={name}>
                <strong>{name}</strong>
                <span>No conectado</span>
              </p>
            ),
          )}
        </div>
        <Link className="text-link" to="/fitness?view=rutinas">
          Abrir editor y registro de rutinas existentes →
        </Link>
        <h3>Restaurar respaldo cifrado</h3>
        <label>
          Archivo de respaldo
          <input
            type="file"
            accept="application/json,.json"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (file && file.size < 10000000) setBackup(await file.text());
              else setError("Elige un archivo JSON menor de 10 MB.");
            }}
          />
        </label>
        <label>
          Frase del respaldo
          <input
            type="password"
            autoComplete="off"
            value={importPass}
            onChange={(event) => setImportPass(event.target.value)}
          />
        </label>
        <button
          className="secondary-button"
          disabled={!backup || !importPass || !!vault.active}
          onClick={async () => {
            try {
              const envelope = JSON.parse(backup);
              await decryptState(envelope, importPass);
              if (localStorage.getItem(vaultPrefix + envelope.ownerId))
                throw new Error(
                  "Ya existe este perfil: ábrelo sin sobrescribir su historial.",
                );
              localStorage.setItem(vaultPrefix + envelope.ownerId, backup);
              setImportPass("");
              setBackup("");
              setError(
                "Respaldo validado y agregado. Recarga para seleccionarlo en Perfiles guardados.",
              );
            } catch (reason) {
              setError((reason as Error).message);
            }
          }}
        >
          Validar e importar sin sobrescribir
        </button>
      </div>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </section>
  );
}
